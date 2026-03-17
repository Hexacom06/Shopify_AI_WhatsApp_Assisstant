// src/services/policy.js
import { prisma } from '../db/prisma.js';
import { isQuietHour, hasOptedOut, nextOpenAt } from './policyHelpers.js';

/**
 * Pre-flight conditions before any ACR send.
 * Returns { ok: boolean, reason?: string, deferUntil?: Date }
 */
export async function acrPreflight({ shop, shopId, phone, checkoutId }) {
  // 1) opt-out
  if (await hasOptedOut({ shopId, customerPhone: phone })) {
    console.log(
      `[Policy] acrPreflight: shopId=${shopId}, phone=${phone} → opt_out`
    );
    return { ok: false, reason: 'opt_out' };
  }

  // 2) quiet hours → defer to next open window
  if (
    isQuietHour(new Date(), {
      tz: shop?.timezone || 'Asia/Kolkata',
      start: 22,
      end: 8,
    })
  ) {
    // nextOpenAt is already tz-aware for hour calculation; we only use it for a
    // human-friendly target time (08:05) and treat it as “best effort”
    const defer = nextOpenAt(shop?.timezone || 'Asia/Kolkata');
    console.log(
      `[Policy][ACR] quiet hours in ${tz} → deferring until ~${deferUntil.toISOString()}`
    );
    return { ok: false, reason: 'quiet_hours', deferUntil: defer };
  }

  // 3) Recent inbound in 15m? (no direction column → use type=INBOUND; we store customer’s phone in Message.to)
  try {
    const lastInbound = await prisma.message.findFirst({
      where: { shopId, to: phone, type: 'INBOUND' },
      orderBy: { createdAt: 'desc' },
      select: { createdAt: true },
    });
    if (lastInbound) {
      const mins = (Date.now() - lastInbound.createdAt.getTime()) / 60000;
      if (mins < 15) {
        const until = new Date(Date.now() + (15 - mins) * 60000);
        console.log(
          `[ACR][preflight] defer: recent_inbound ${mins.toFixed(1)}m ago → ${until.toISOString()}`
        );
        return { ok: false, reason: 'recent_inbound', deferUntil: until };
      }
    }
  } catch (e) {
    console.log('[ACR][preflight] inbound lookup error (ignored):', e?.message);
  }

  // 4) checkout still pending? (best-effort: rely on your AbandonedCheckout row being PENDING)
  try {
    const ac = await prisma.abandonedCheckout.findUnique({
      where: { shopId_checkoutId: { shopId, checkoutId } },
      select: { status: true },
    });
    if (ac && ac.status !== 'PENDING') {
      console.log(`[ACR][preflight] block: status=${ac.status}`);
      return { ok: false, reason: 'not_pending' };
    }
  } catch (e) {
    console.log('[ACR][preflight] AC lookup error (ignored):', e?.message);
  }

  console.log('[ACR][preflight] OK');
  return { ok: true };
}

/**
 * COD preflight
 * - NEVER reference `shopify` here; rely on getAdminClient() provided by the worker.
 * - getAdminClient() must return a Shopify Admin REST client with `.get({ path })`.
 */
export async function codPreflight({ shopId, orderId, to, getAdminClient }) {
  // quiet hours check you already have...

  const shop = await prisma.shop.findUnique({
    where: { id: shopId },
    select: { timezone: true },
  });
  const tz = shop?.timezone || 'Asia/Kolkata';
  const bypass = (process.env.ACR_BYPASS_QUIET ?? '0') === '1';
  const quiet = isQuietHour(new Date(), {
    tz,
    start: 22,
    end: 8,
  });
  console.log(
    `[Policy] isQuietHour? ts=${new Date().toISOString()} tz=${tz} window=22-8 bypass=${bypass}`
  );
  if (!bypass && quiet) {
    // compute 08:00 local next day (or same day if before 08:00)
    const defer = nextOpenAt(shop?.timezone || 'Asia/Kolkata');
    return { ok: false, deferUntil: defer, reason: 'quiet_hours' };
  }

  // 1) Ensure we have a tracking row (optional but nice)
  const cc = await prisma.codConfirm.findUnique({
    where: { shopId_orderId: { shopId, orderId: String(orderId) } },
  });
  if (!cc) {
    console.warn('[COD][preflight] Tracking row missing → creating');
    await prisma.codConfirm.create({
      data: {
        shopId,
        orderId: String(orderId),
        to,
        status: 'PENDING',
        attempt: 0,
      },
    });
  }

  // 2) Live order check (the thing you’re currently missing)
  try {
    const client = await getAdminClient();
    const resp = await client.get({ path: `orders/${orderId}.json` });
    const order = resp?.body?.order || resp?.body;

    if (!order) {
      console.log('[COD][preflight] fetch_failed: order not found in Admin response');
      return { ok: false, reason: 'order_not_found' };
    }

    // cancel if no longer COD / no longer pending
    const financialStatus = order.financial_status; // 'pending' for COD before fulfillment
    const gateway = Array.isArray(order.payment_gateway_names)
      ? order.payment_gateway_names.join(', ')
      : String(order.payment_gateway_names ?? '');

    if (!/cash on delivery/i.test(gateway)) {
      console.log('[COD][preflight] not COD anymore');
      return { ok: false, reason: 'not_cod' };
    }
    if (financialStatus && !/^pending$/i.test(financialStatus)) {
      console.log('[COD][preflight] financial_status is not pending →', financialStatus);
      return { ok: false, reason: 'no_longer_pending' };
    }
  } catch (e) {
    console.warn('[COD][preflight] fetch_failed:', e?.message);
    // don’t fail hard; retry later
    return { ok: false, reason: 'shopify_fetch_failed_retry' };
  }

  // 3) Opt-out check (if you tag OPT_OUT in ContextStore)
  const ctx = await prisma.contextStore.findUnique({
    where: { shopId_customerPhone: { shopId, customerPhone: to } },
    select: { tags: true },
  });
  if (Array.isArray(ctx?.tags) && ctx.tags.includes('OPT_OUT')) {
    return { ok: false, reason: 'opt_out' };
  }

  // 4) Recent inbound (avoid stepping on a live chat) – optional
  // You can check Message table for recent INBOUND from this number…

  return { ok: true };
}
