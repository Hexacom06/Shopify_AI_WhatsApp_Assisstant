// src/webhooks/handlers/checkoutsUpdate.js
import { prisma } from '../../db/prisma.js';
import { scheduleAcr, cancelAcr } from '../../queues/index.js';
import {
  upsertCustomerContext,
  applyOrderEvent,
  normalizePhone,
} from '../../services/contextStore.js';

// Helper: minutes → ms with env fallback (ACR_DELAY_MINUTES or ACR_DELAY_MS)
function getFirstTouchDelayMs() {
  const m = Number(process.env.ACR_DELAY_MINUTES);
  if (Number.isFinite(m) && m > 0) return m * 60 * 1000;
  const ms = Number(process.env.ACR_DELAY_MS);
  if (Number.isFinite(ms) && ms > 0) return ms;
  return 30 * 60 * 1000; // default 30 min
}

// Matches Shopify SDK signature: (_topic, shop, body, webhookId)
export async function onCheckoutsUpdate(_topic, shop, body, webhookId) {
  const checkout = JSON.parse(body);
  const token = checkout?.token || checkout?.id;
  const email = checkout?.email || null;
  const rawPhone = checkout?.phone || null;
  const phone = rawPhone ? normalizePhone(rawPhone) : null;
  const name = checkout?.name || null;
  const webUrl = checkout?.abandoned_checkout_url || null;

  const shopRow = await prisma.shop.findFirst({ where: { domain: shop } });
  if (!shopRow) {
    console.warn(`[ACR] webhook for ${shop} but no Shop row yet`);
    return;
  }
  const shopId = shopRow.id;
  if (!shopId) return;

  console.log(`[ACR] ${shop} (${webhookId}) token=${token} name=${name} phone=${phone}`);

  const converted = !!(
    checkout?.order_id ||
    checkout?.completed_at ||
    checkout?.status === 'completed'
  );

  // Context enrichment (best-effort)
  try {
    if (phone) {
      await upsertCustomerContext({
        shopId,
        customerPhone: phone,
        patch: {
          shopifyCustomerId: checkout?.customer_id
            ? String(checkout.customer_id)
            : undefined,
          lastOrderStatus: converted ? 'paid' : 'checkout_open',
        },
      });
    }
    if (converted && phone) {
      await applyOrderEvent({
        shopId,
        customerPhone: phone,
        event: 'ORDER_CREATED',
        payload: {
          amount: checkout?.total_price ?? 0,
          isCOD: false,
          status: 'paid',
        },
      });
    }
  } catch (e) {
    console.warn('[ContextStore] CHECKOUTS_UPDATE context patch failed:', e?.message);
  }

  // Conversion: mark ACR resolved/delete + cancel any queued job
  const deleteOnConvert = (process.env.ACR_DELETE_ON_CONVERT ?? 'false') === 'true';
  if (converted) {
    try {
      if (deleteOnConvert) {
        await prisma.abandonedCheckout.deleteMany({
          where: { shopId, checkoutId: token, status: 'PENDING' },
        });
      } else {
        await prisma.abandonedCheckout.updateMany({
          where: { shopId, checkoutId: token, status: 'PENDING' },
          data: { status: 'RECOVERED' },
        });
      }
    } catch (e) {
      console.warn('[ACR] resolve/delete on convert failed:', e?.message);
    }
    try {
      await cancelAcr({ shopId, checkoutToken: token });
    } catch (e) {
      console.warn('[ACR] cancelAcr failed:', e?.message);
    }
    return;
  }

  // Schedule only when we can message
  if (!phone || !token) return;

  await scheduleAcr({
    shopId,
    to: phone,
    checkoutToken: token,
    checkoutUrl: webUrl,
    attempt: 1,
    delayMs: getFirstTouchDelayMs(),
  });
}
