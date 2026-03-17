// src/queues/workers/acrWorker.js
import { prisma } from '../../db/prisma.js';
// IMPORTANT: import from providers/index to benefit from any shims/wrappers
import { sendUsingProvider } from '../../providers/index.js';
import {
  recordInteraction,
  normalizePhone,
} from '../../services/contextStore.js';
import { acrPreflight } from '../../services/policy.js';
import { selectAcrTemplate } from '../../services/templating.js';
import { queues, redisConnection } from '../connection.js';

export async function acrProcessor(job) {
  const { shopId, to, checkoutToken } = job.data;
  const attempt = Number(job.data?.attempt || 1);
  const phone = normalizePhone(to);

  console.log(
    `[ACR][job] name=${job.name} type=${job.data?.type} shopId=${shopId} token=${checkoutToken} attempt=${attempt}`
  );

  // Cancel guard (set by cancelAcr)
  const cancelKey = `acr:cancelled:${shopId}:${checkoutToken}`;
  if (await redisConnection.get(cancelKey))
    return { skipped: true, reason: 'order_placed' };

  // Preflight policies (consent, quiet hours deferral, frequency caps, etc.)
  const pf = await acrPreflight({ shopId, phone, checkoutId: checkoutToken });
  console.log('[ACR][preflight] result=', pf);

  if (!pf.ok) {
    if (pf.reason === 'quiet_hours' && pf.deferUntil) {
      const delayMs = Math.max(0, pf.deferUntil.getTime() - Date.now());
      await scheduleAcr({ shopId, to: phone, checkoutToken, attempt, delayMs });
      return {
        deferred: true,
        until: pf.deferUntil.toISOString(),
        reason: 'quiet_hours',
      };
    }
    return { skipped: true, reason: pf.reason || 'preflight_blocked' };
  }

  // Context helpers: last activity + recover link
  let within24h = true;
  let checkoutUrl = '';
  try {
    const ac = await prisma.abandonedCheckout.findUnique({
      where: { shopId_checkoutId: { shopId, checkoutId: checkoutToken } },
      select: { lastActivityAt: true, checkoutUrl: true },
    });
    if (ac?.lastActivityAt) {
      within24h =
        Date.now() - new Date(ac.lastActivityAt).getTime() <
        24 * 60 * 60 * 1000;
    }
    checkoutUrl = ac?.checkoutUrl || '';
  } catch {}

  // Pick template (AI or static)
  let channel = 'template';
  let templateKey =
    attempt === 2
      ? process.env.ACR_TEMPLATE_T2 || 'ACR_T2_V1'
      : process.env.ACR_TEMPLATE_STD || 'ACR_V1';
  let variables = {};
  try {
    const pick = await selectAcrTemplate({ shopId, phone, within24h, attempt });
    if (pick && typeof pick === 'object') {
      channel = pick.channel || channel;
      templateKey = pick.templateKey || templateKey;
      variables = pick.variables || variables;
    }
  } catch (e) {
    console.warn('[ACR][templating] fallback:', e?.message);
  }

  // 1) Create message row as QUEUED (truthful initial state)
  let message = null;
  try {
    message = await prisma.message.create({
      data: {
        shopId,
        type: 'ACR',
        to: phone,
        template: templateKey,
        payload: { checkoutToken, checkoutUrl },
        status: 'queued',
        scheduledAt: new Date(),
      },
    });
  } catch {}

  // 2) Send via provider
  let result;
  try {
    const sendVars = { checkoutToken, checkoutUrl, ...variables };
    result = await sendUsingProvider({
      to: phone,
      templateKey,
      variables: sendVars,
      channel,
    });
    console.log(`[ACR][send] result=`, result);

    // Normalize provider response
    const providerId =
      result?.providerMessageId || result?.sid || result?.id || null;
    const providerStatus = String(
      result?.providerStatus || result?.status || 'queued'
    ).toLowerCase();

    // Only mark "sent" if provider already claims "sent". Otherwise keep "queued".
    const statusAfterApi = ['sent', 'delivered', 'read'].includes(
      providerStatus
    )
      ? 'sent'
      : 'queued';

    if (message?.id) {
      await prisma.message
        .update({
          where: { id: message.id },
          data: {
            status: statusAfterApi,
            // For sent-at, only set if truly 'sent' (rare at create time)
            sentAt: statusAfterApi === 'sent' ? new Date() : null,
            providerId,
            // Optionally persist initial providerStatus to inspect later
            providerStatusInitial: providerStatus,
          },
        })
        .catch(() => {});
    }
    console.log('[ACR][send] result=', { providerMessageId: providerId, status: providerStatus });

    // Record KPI as QUEUED (or SENT if we actually marked sent)
    await recordInteraction({
      shopId,
      customerPhone: phone,
      type: 'ACR',
      direction: 'OUT',
      outcome: statusAfterApi.toUpperCase(), // 'QUEUED' or 'SENT'
    }).catch(() => {});
  } catch (e) {
    // Synchronous API error → mark failed and throw so BullMQ retry/backoff kicks in
    if (message?.id) {
      await prisma.message
        .update({
          where: { id: message.id },
          data: { status: 'failed', failedAt: new Date() },
        })
        .catch(() => {});
    }
    throw e;
  }

  // 3) Phase handling (T1→T2; T2→expire)
  if (attempt === 1) {
    await prisma.abandonedCheckout
      .updateMany({
        where: { shopId, checkoutId: checkoutToken, status: 'PENDING' },
        data: {
          attempt: 1,
          nextTouchAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
        },
      })
      .catch(() => {});
    await scheduleAcr({
      shopId,
      to: phone,
      checkoutToken,
      checkoutUrl,
      attempt: 2,
      delayMs: 24 * 60 * 60 * 1000,
    });
  } else {
    await prisma.abandonedCheckout
      .updateMany({
        where: { shopId, checkoutId: checkoutToken, status: 'PENDING' },
        data: { status: 'EXPIRED', attempt: 2, nextTouchAt: null },
      })
      .catch(() => {});
  }

  // Return provider's normalized response (optional)
  return result;
}

// public scheduling helpers live here to keep ACR self-contained
export async function scheduleAcr({
  shopId,
  to,
  checkoutToken,
  checkoutUrl,
  attempt = 1,
  delayMs,
}) {
  const delay = typeof delayMs === 'number' ? delayMs : 30 * 60 * 1000;
  const jobId = `acr:${shopId}:${checkoutToken}`;

  try {
    await prisma.abandonedCheckout.upsert({
      where: { shopId_checkoutId: { shopId, checkoutId: checkoutToken } },
      create: {
        shopId,
        checkoutId: checkoutToken,
        checkoutUrl: checkoutUrl || '',
        customerPhone: to,
        status: 'PENDING',
        lastActivityAt: new Date(),
        attempt: 0,
        nextTouchAt: new Date(Date.now() + delay),
      },
      update: {
        customerPhone: to,
        lastActivityAt: new Date(),
        nextTouchAt: new Date(Date.now() + delay),
      },
    });
  } catch (e) {
    console.warn('[ACR] upsert AbandonedCheckout failed:', e?.message);
  }

  await queues.acr.add(
    'acr:send',
    { type: 'ACR', shopId, to, checkoutToken, checkoutUrl, attempt },
    {
      jobId,
      delay,
      attempts: 3,
      backoff: { type: 'exponential', delay: 60_000 },
      removeOnComplete: 1000,
      removeOnFail: 1000,
    }
  );
}

export async function cancelAcr({ shopId, checkoutToken }) {
  try {
    await queues.acr.remove(`acr:${shopId}:${checkoutToken}`);
  } catch {}
  await redisConnection.set(
    `acr:cancelled:${shopId}:${checkoutToken}`,
    '1',
    'EX',
    48 * 3600
  );
}
