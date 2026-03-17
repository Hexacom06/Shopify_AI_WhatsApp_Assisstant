// src/webhooks/provider/inbound.js
import { getProvider } from '../../providers/index.js';
import { prisma } from '../../db/prisma.js';
// IMPORTANT: your utils export `shopify` as a NAMED export
import { shopify } from '../../utils/shopify.js';
import {
  recordInteraction,
  normalizePhone,
  addTags,
} from '../../services/contextStore.js';
import { cancelCodConfirm } from '../../queues/index.js';
import { emitKpi } from '../../services/kpi.js';
import { sendUsingProvider } from '../../providers/index.js';

const VERIFY_TWILIO =
  String(process.env.TWILIO_VERIFY_SIGNATURE || 'false') === 'true';
const allowInsecure = process.env.ALLOW_INSECURE_WEBHOOKS === 'true';

// Helper: add JSON content-type only if available on your SDK
function jsonTypeOpt() {
  const t = shopify?.clients?.Rest?.DataType?.JSON;
  return t ? { type: t } : {};
}

/**
 * POST /webhook/provider/inbound  (x-www-form-urlencoded)
 */
export const providerInbound = async (req, res) => {
  try {
    const p = await getProvider();

    // 1) Verify signature unless explicitly disabled in dev
    if (!allowInsecure && VERIFY_TWILIO) {
      const ok = await p.verifyInbound(req);
      if (!ok) return res.status(401).send('bad signature');
    }

    // 2) Normalize inbound
    const evt = await p.parseInbound(req); // {from,to,body,providerId,kind,meta}
    const text = String(evt.body || '').trim();
    const upper = text.toUpperCase();
    const from = normalizePhone(evt.from);
    const to = normalizePhone(evt.to);

    // Resolve shop
    const ctx = await prisma.contextStore.findFirst({
      where: { customerPhone: from },
      select: { shopId: true },
    });
    const fallbackShop = await prisma.shop.findFirst();
    const shopId = ctx?.shopId || fallbackShop?.id || null;

    // 3) Persist inbound message
    await prisma.message
      .create({
        data: {
          shopId,
          type: 'INBOUND',
          to: from || '',
          template: null,
          payload: { from: evt.from, body: text, meta: evt.meta },
          status: 'received',
          providerId: evt.providerId || null,
        },
      })
      .catch(() => {});

    if (shopId) {
      await recordInteraction({
        shopId,
        customerPhone: from,
        type: 'INBOUND',
        direction: 'IN',
        outcome: 'REPLIED',
      }).catch(() => {});
    } else {
      console.warn('[Inbound] Could not resolve shopId for phone:', from);
    }

    // 4) Opt-out
    if (shopId && ['STOP', 'UNSUBSCRIBE', 'CANCEL', 'DND'].includes(upper)) {
      await addTags({ shopId, customerPhone: from, tags: ['OPT_OUT'] }).catch(
        () => {}
      );
      return res.send('OK');
    }

    // 5) COD YES/NO
    if (upper.startsWith('YES') || upper.startsWith('NO')) {
      const isYes = upper.startsWith('YES');

      // Optional explicit order number: "YES #1040"
      let orderName = null;
      const m = upper.match(/^(YES|NO)\s+#?([A-Z0-9\-]+)/);
      if (m) orderName = m[2];

      // Find pending COD row
      let cod = null;
      try {
        if (orderName && fallbackShop?.domain && fallbackShop?.accessToken) {
          const session = {
            shop: fallbackShop.domain,
            accessToken: fallbackShop.accessToken,
          };
          const client = new shopify.clients.Rest({ session });
          const resp = await client.get({
            path: 'orders',
            query: { name: orderName },
          });
          const order = resp?.body?.orders?.[0];
          if (order) {
            cod = await prisma.codConfirm.findFirst({
              where: { shopId, orderId: String(order.id), status: 'PENDING' },
            });
          }
        }
      } catch {}

      if (!cod) {
        cod = await prisma.codConfirm
          .findFirst({
            where: { shopId, to: from, status: 'PENDING' },
            orderBy: { createdAt: 'desc' },
          })
          .catch(() => null);
      }

      if (!cod) {
        // No pending COD for this number → informative reply (optional)
        try {
          const result = await sendUsingProvider({
            to: from,
            channel: 'text',
            text: "We couldn't locate a pending COD order for this number.",
          });
          await prisma.message
            .create({
              data: {
                shopId,
                type: 'OUTBOUND',
                to: from,
                template: null,
                payload: { kind: 'COD_NOT_FOUND' },
                status: ['sent', 'delivered', 'read'].includes(
                  String(result?.status || '').toLowerCase()
                )
                  ? 'sent'
                  : 'queued',
                sentAt:
                  String(result?.status || '').toLowerCase() === 'sent'
                    ? new Date()
                    : null,
                providerId:
                  result?.providerMessageId ||
                  result?.sid ||
                  result?.id ||
                  null,
                providerStatusInitial: result?.status || null,
              },
            })
            .catch(() => {});
        } catch {}
        return res.send('OK');
      }

      // Admin API client (best-effort)
      const session =
        fallbackShop?.domain && fallbackShop?.accessToken
          ? { shop: fallbackShop.domain, accessToken: fallbackShop.accessToken }
          : null;
      const client = session ? new shopify.clients.Rest({ session }) : null;

      if (isYes) {
        // (optional) tag order
        if (client) {
          client
            .put({
              path: `orders/${cod.orderId}`,
              data: {
                order: { id: Number(cod.orderId), tags: 'COD_CONFIRMED' },
              },
              ...jsonTypeOpt(),
            })
            .catch(() => {});
        }

        // Flip status → CONFIRMED
        try {
          await prisma.codConfirm.update({
            where: { id: cod.id },
            data: { status: 'CONFIRMED', nextTouchAt: null },
          });
          console.log('[COD][INBOUND] CONFIRMED order', cod.orderId);
        } catch (e) {
          console.error(
            '[COD][INBOUND] update to CONFIRMED failed:',
            e?.message
          );
        }

        // stop follow-ups
        await cancelCodConfirm({ shopId, orderId: cod.orderId }).catch(
          () => {}
        );
        await emitKpi(shopId, 'COD', 'CONFIRMED', {
          orderId: cod.orderId,
        }).catch(() => {});

        // ACK message (Message #2)
        // ACK (Message #2) — send via a real template key
        const ackTemplateKey = process.env.COD_ACK_TEMPLATE_KEY || 'COD_ACK_V1'; // <— default
        const ackVars = { orderNumber: String(cod.orderId) };

        let ackRow = null;
        try {
          ackRow = await prisma.message.create({
            data: {
              shopId,
              type: 'COD_ACK',
              to: from,
              template: ackTemplateKey,
              payload: { orderId: cod.orderId, outcome: 'YES' },
              status: 'queued',
              scheduledAt: new Date(),
            },
          });
        } catch {}

        try {
          const result = await sendUsingProvider({
            to: from,
            templateKey: ackTemplateKey,
            variables: ackVars,
            channel: 'template',
          });

          const providerId =
            result?.providerMessageId || result?.sid || result?.id || null;
          const providerStatus = String(
            result?.providerStatus || result?.status || 'queued'
          ).toLowerCase();
          const statusAfterApi = ['sent', 'delivered', 'read'].includes(
            providerStatus
          )
            ? 'sent'
            : 'queued';

          if (ackRow?.id) {
            await prisma.message
              .update({
                where: { id: ackRow.id },
                data: {
                  status: statusAfterApi,
                  sentAt: statusAfterApi === 'sent' ? new Date() : null,
                  providerId,
                  providerStatusInitial: providerStatus,
                },
              })
              .catch(() => {});
          }
        } catch (e) {
          console.error('[COD][ACK] send failed:', e?.message);
          if (ackRow?.id) {
            await prisma.message
              .update({
                where: { id: ackRow.id },
                data: { status: 'failed', failedAt: new Date() },
              })
              .catch(() => {});
          }
        }

        await recordInteraction({
          shopId,
          customerPhone: from,
          type: 'COD_CONFIRM',
          direction: 'IN',
          outcome: 'YES',
        }).catch(() => {});

        return res.send('OK');
      }

      // NO
      if (client) {
        client
          .post({
            path: `orders/${cod.orderId}/cancel`,
            data: { reason: 'customer' },
            ...jsonTypeOpt(),
          })
          .catch(() => {});
      }

      try {
        await prisma.codConfirm.update({
          where: { id: cod.id },
          data: { status: 'REJECTED', nextTouchAt: null },
        });
        console.log('[COD][INBOUND] REJECTED order', cod.orderId);
      } catch (e) {
        console.error('[COD][INBOUND] update to REJECTED failed:', e?.message);
      }

      await cancelCodConfirm({ shopId, orderId: cod.orderId }).catch(() => {});
      await emitKpi(shopId, 'COD', 'REJECTED', { orderId: cod.orderId }).catch(
        () => {}
      );

      // ACK for NO
      let cancelRow = null;
      try {
        cancelRow = await prisma.message.create({
          data: {
            shopId,
            type: 'COD_ACK',
            to: from,
            template: null,
            payload: { orderId: cod.orderId, outcome: 'NO' },
            status: 'queued',
            scheduledAt: new Date(),
          },
        });
      } catch {}

      try {
        const result = await sendUsingProvider({
          to: from,
          channel: 'text',
          text:
            process.env.COD_CANCEL_ACK_TEXT ||
            'Okay, your COD order has been cancelled.',
        });
        const providerId =
          result?.providerMessageId || result?.sid || result?.id || null;
        const providerStatus = String(
          result?.providerStatus || result?.status || 'queued'
        ).toLowerCase();
        const statusAfterApi = ['sent', 'delivered', 'read'].includes(
          providerStatus
        )
          ? 'sent'
          : 'queued';

        if (cancelRow?.id) {
          await prisma.message
            .update({
              where: { id: cancelRow.id },
              data: {
                status: statusAfterApi,
                sentAt: statusAfterApi === 'sent' ? new Date() : null,
                providerId,
                providerStatusInitial: providerStatus,
              },
            })
            .catch(() => {});
        }
      } catch (e) {
        if (cancelRow?.id) {
          await prisma.message
            .update({
              where: { id: cancelRow.id },
              data: { status: 'failed', failedAt: new Date() },
            })
            .catch(() => {});
        }
      }

      await recordInteraction({
        shopId,
        customerPhone: from,
        type: 'COD_CONFIRM',
        direction: 'IN',
        outcome: 'NO',
      }).catch(() => {});

      return res.send('OK');
    }

    // 6) WISMO / TRACK
    const mWIS = upper.match(/^(WISMO|TRACK)\s+#?(\d+)/);
    if (mWIS) {
      const orderName = mWIS[2];
      const shopRow = await prisma.shop.findFirst();
      if (!shopRow?.domain || !shopRow?.accessToken) {
        await sendUsingProvider({
          to: from,
          channel: 'text',
          text: 'Store is not configured yet.',
        }).catch(() => {});
        return res.send('OK');
      }

      const session = {
        shop: shopRow.domain,
        accessToken: shopRow.accessToken,
      };
      const client = new shopify.clients.Rest({ session });

      const resp = await client
        .get({ path: 'orders', query: { name: orderName } })
        .catch(() => null);
      const order = resp?.body?.orders?.[0];

      if (!order) {
        await sendUsingProvider({
          to: from,
          channel: 'text',
          text: `I couldn't find order #${orderName}.`,
        }).catch(() => {});
        return res.send('OK');
      }

      const f = (order.fulfillments || [])[0];
      const status =
        f?.shipment_status || order.fulfillment_status || 'unfulfilled';
      const trackingUrl =
        f?.tracking_url || f?.tracking_urls?.[0] || order.order_status_url;
      const reply = `#${order.name} — Status: ${status}${trackingUrl ? `\nTrack: ${trackingUrl}` : ''}`;

      let outbound = null;
      try {
        outbound = await prisma.message.create({
          data: {
            shopId: shopRow.id,
            type: 'OUTBOUND',
            to: from,
            template: null,
            payload: {
              kind: 'WISMO_REPLY',
              orderName: order.name,
              status,
              trackingUrl,
            },
            status: 'queued',
            scheduledAt: new Date(),
          },
        });
      } catch {}

      try {
        const result = await sendUsingProvider({
          to: from,
          channel: 'text',
          text: reply,
        });
        const providerId =
          result?.providerMessageId || result?.sid || result?.id || null;
        const providerStatus = String(
          result?.providerStatus || result?.status || 'queued'
        ).toLowerCase();
        const statusAfterApi = ['sent', 'delivered', 'read'].includes(
          providerStatus
        )
          ? 'sent'
          : 'queued';

        if (outbound?.id) {
          await prisma.message
            .update({
              where: { id: outbound.id },
              data: {
                status: statusAfterApi,
                sentAt: statusAfterApi === 'sent' ? new Date() : null,
                providerId,
                providerStatusInitial: providerStatus,
              },
            })
            .catch(() => {});
        }
      } catch (e) {
        if (outbound?.id) {
          await prisma.message
            .update({
              where: { id: outbound.id },
              data: { status: 'failed', failedAt: new Date() },
            })
            .catch(() => {});
        }
      }

      return res.send('OK');
    }

    // 7) default
    return res.send('OK');
  } catch (e) {
    console.error('providerInbound error:', e);
    return res.send('OK');
  }
};
