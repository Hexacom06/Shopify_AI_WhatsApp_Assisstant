// src/webhooks/handlers/ordersCreate.js
import { prisma } from '../../db/prisma.js';
import { cancelAcr, scheduleCodConfirm } from '../../queues/index.js';
import {
  applyOrderEvent,
  normalizePhone,
} from '../../services/contextStore.js';
import { sendWhatsAppMessage } from './orderConfirm.js';

// Local helper: detect COD reliably
function isCodOrder(order) {
  const gw = order?.payment_gateway_names || [];
  const flag1 = gw.some((g) => /cod|cash/i.test(String(g)));
  const flag2 = /cod|cash/.test(String(order?.gateway || ''));
  const terms =
    (order?.payment_terms &&
      (order.payment_terms.payment_terms_name || order.payment_terms.name)) ||
    '';
  const flag3 = /cod/i.test(terms);
  return flag1 || flag2 || flag3;
}

// Matches Shopify SDK signature: (_topic, shop, body, webhookId)
export async function onOrdersCreate(_topic, shop, body /* , webhookId */) {
  const order = JSON.parse(body);

  console.log(
    `[COD][ORDERS_CREATE] shop=${shop} id=${order?.id} name=${order?.name} financial=${order?.financial_status} gateways=${order?.payment_gateway_names}`
  );

  // sendWhatsAppMessage(order.name).then((res) => {
  //   console.log('WhatsApp message response:', res);
  // });
  // return; // --- TEMP DISABLE COD FLOW ---

  const shopRow = await prisma.shop.findFirst({ where: { domain: shop } });
  if (!shopRow) {
    console.warn('[COD] webhook for shop with no Shop row:', shop);
    return;
  }
  const shopId = shopRow.id;

  // Extract phone
  const phone = normalizePhone(
    order?.shipping_address?.phone ||
      order?.billing_address?.phone ||
      order?.phone
  );
  if (!phone) {
    console.warn('[COD] no phone on order → skip');
    return;
  }

  // Context: record order create (COD/prepaid)
  try {
    await applyOrderEvent({
      shopId,
      customerPhone: phone,
      event: 'ORDER_CREATED',
      payload: {
        amount: Number(order?.total_price) || 0,
        isCOD: isCodOrder(order),
        status:
          order?.financial_status === 'paid'
            ? 'paid'
            : order?.financial_status || 'created',
      },
    });
  } catch (e) {
    console.warn('[ContextStore] ORDER_CREATED patch failed:', e?.message);
  }

  // Resolve pending ACR rows (last 48h) for this phone and cancel queues
  try {
    const pending = await prisma.abandonedCheckout.findMany({
      where: {
        shopId,
        customerPhone: phone,
        status: 'PENDING',
        createdAt: { gte: new Date(Date.now() - 48 * 3600 * 1000) },
      },
      select: { checkoutId: true },
    });

    if (pending.length) {
      for (const row of pending) {
        await prisma.abandonedCheckout.updateMany({
          where: { shopId, checkoutId: row.checkoutId, status: 'PENDING' },
          data: { status: 'RECOVERED' },
        });
        try {
          await cancelAcr({ shopId, checkoutToken: row.checkoutId });
        } catch (e) {
          console.warn('[ACR] cancelAcr failed:', e?.message);
        }
      }
      console.log(
        `[ACR][ORDERS_CREATE] resolved ${pending.length} pending ACR row(s) for phone ${phone}`
      );
    }
  } catch (e) {
    console.warn('[ACR] resolve-on-order failed:', e?.message);
  }

  // COD-only confirmation flow
  if (!isCodOrder(order)) {
    console.log('[COD][ORDERS_CREATE] Not a COD order');
    return;
  }

  // Upsert COD confirmation state
  try {
    await prisma.codConfirm.upsert({
      where: { shopId_orderId: { shopId, orderId: String(order.id) } },
      create: {
        shopId,
        orderId: String(order.id),
        to: phone,
        status: 'PENDING',
        attempt: 0,
      },
      update: { to: phone, status: 'PENDING' },
    });
  } catch (e) {
    console.error('[COD] CodConfirm upsert error:', e?.message);
    // continue to scheduling
  }

  // Schedule T1 immediately (worker will handle quiet hours)
  try {
    await scheduleCodConfirm({
      shopId,
      orderId: String(order.id),
      to: phone,
      delayMs: 0,
    });
    console.log(`[COD] scheduled T1 for order ${String(order.id)} → ${phone}`);
  } catch (e) {
    console.error('[COD] scheduleCodConfirm failed:', e?.message);
  }
}
