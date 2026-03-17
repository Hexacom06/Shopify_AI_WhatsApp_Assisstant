// src/queues/workers/codWorker.js
import { prisma } from '../../db/prisma.js';
// IMPORTANT: use the wrapper so you get any provider shims (consistent with ACR worker)
import { sendUsingProvider } from '../../providers/index.js';
import { emitKpi } from '../../services/kpi.js';
import { codPreflight } from '../../services/policy.js';
import { shopify } from '../../utils/shopify.js';
import { queues } from '../connection.js';

async function getAdminClientForShop(shopId) {
  const shop = await prisma.shop.findUnique({ where: { id: shopId } });
  if (!shop?.domain || !shop?.accessToken) throw new Error('shop_missing');
  const session = {
    id: `offline_${shop.domain}`,
    shop: shop.domain,
    state: 'offline',
    isOnline: false,
    accessToken: shop.accessToken,
  };
  return new shopify.clients.Rest({ session });
}

export async function codProcessor(job) {
  const { shopId, orderId, to, attempt = 1 } = job.data;
  console.log(`[COD][job] shopId=${shopId} orderId=${orderId} attempt=${attempt}`);

  // Preflight guards (consent / quiet hours / rechecks)
  const pf = await codPreflight({
    shopId,
    orderId,
    to,
    getAdminClient: () => getAdminClientForShop(shopId),
  });

  if (!pf.ok) {
    if (pf.deferUntil) {
      const delayMs = Math.max(0, pf.deferUntil.getTime() - Date.now());
      await scheduleCodConfirm({ shopId, orderId, to, attempt, delayMs });
      console.log(`[COD][defer] ${pf.reason} → ${pf.deferUntil.toISOString()}`);
      await emitKpi(shopId, 'COD', 'DEFER', { reason: pf.reason });
      return { deferred: true, reason: pf.reason };
    }
    console.log(`[COD][skip] ${pf.reason}`);
    await emitKpi(shopId, 'COD', 'SKIP', { reason: pf.reason });
    return { skipped: true, reason: pf.reason };
  }

  // 1) Create Message as QUEUED (truthful initial state)
  let msgId = null;
  const templateKey = process.env.COD_CONFIRM_TEMPLATE_KEY || 'COD_CONFIRM_V1';
  try {
    const m = await prisma.message.create({
      data: {
        shopId,
        type: 'COD_CONFIRM',
        to,
        template: templateKey,
        payload: { orderId, attempt },
        status: 'queued',
        scheduledAt: new Date(),
      },
    });
    msgId = m.id;
  } catch {}

  // 2) Send via provider
  let result;
  try {
    result = await sendUsingProvider({
      to,
      templateKey,
      variables: {
        orderNumber: String(orderId),
        yesKeyword: 'YES',
        noKeyword: 'NO',
      },
      channel: 'template',
    });

    // Normalize the initial provider response
    const providerId =
      result?.providerMessageId || result?.sid || result?.id || null;
    const providerStatus = String(result?.providerStatus || result?.status || 'queued').toLowerCase();

    // Only mark "sent" if provider already claims "sent" (rare). Otherwise keep "queued".
    const statusAfterApi = ['sent', 'delivered', 'read'].includes(providerStatus) ? 'sent' : 'queued';

    if (msgId) {
      await prisma.message.update({
        where: { id: msgId },
        data: {
          status: statusAfterApi,
          sentAt: statusAfterApi === 'sent' ? new Date() : null,
          providerId,
          providerStatusInitial: providerStatus,
        },
      }).catch(() => {});
    }

    // KPIs: queued by default, sent if the provider already claims it
    await emitKpi(shopId, 'COD', statusAfterApi === 'sent' ? 'SENT' : 'QUEUED', { attempt });

    // Bump COD confirm schedule bookkeeping
    await prisma.codConfirm.update({
      where: { shopId_orderId: { shopId, orderId: String(orderId) } },
      data: { attempt: 1, nextTouchAt: new Date(Date.now() + 6 * 60 * 60 * 1000) },
    }).catch(() => {});
  } catch (e) {
    // Synchronous API error → mark failed and throw to trigger BullMQ retry/backoff
    if (msgId) {
      await prisma.message.update({
        where: { id: msgId },
        data: { status: 'failed', failedAt: new Date() },
      }).catch(() => {});
    }
    throw e;
  }

  // 3) Schedule T2 if needed
  if (attempt === 1) {
    await scheduleCodConfirm({
      shopId,
      orderId,
      to,
      attempt: 2,
      delayMs: 6 * 60 * 60 * 1000,
    });
    await emitKpi(shopId, 'COD', 'SCHEDULE_T2', {});
  }

  return result;
}

// public helpers
export async function scheduleCodConfirm({ shopId, orderId, to, attempt = 1, delayMs = 0 }) {
  const jobId = `cod:${shopId}:${orderId}`;
  await queues.acr.add(
    'cod:send',
    { type: 'COD_CONFIRM', shopId, orderId, to, attempt },
    {
      jobId,
      delay: Math.max(0, delayMs),
      attempts: 3,
      backoff: { type: 'exponential', delay: 30_000 },
      removeOnComplete: 1000,
      removeOnFail: 1000,
    }
  );

  try {
    await prisma.codConfirm.updateMany({
      where: { shopId, orderId, status: 'PENDING' },
      data: {
        attempt: Math.max(0, attempt - 1),
        nextTouchAt: new Date(Date.now() + Math.max(0, delayMs)),
      },
    });
  } catch {}
}

export async function cancelCodConfirm({ shopId, orderId }) {
  try {
    await queues.acr.remove(`cod:${shopId}:${orderId}`);
  } catch {}
}
