// src/services/templating.js
import { prisma } from '../db/prisma.js';
import { getLlmProvider } from './llmProviders/factory.js';

function rulesPick({ ctx, within24h, attempt }) {
  const tags = Array.isArray(ctx?.tags) ? ctx.tags : [];
  const vip = tags.includes('VIP') || (ctx?.averageOrderValue ?? 0) > 3000;

  // attempt-aware key selection
  if (attempt === 2) {
    return {
      channel: 'template',
      templateKey: process.env.ACR_TEMPLATE_T2 || 'ACR_T2_V1',
      variables: {},
    };
  }

  return {
    channel: 'template',
    templateKey: vip
      ? process.env.ACR_TEMPLATE_VIP || 'ACR_V1'
      : process.env.ACR_TEMPLATE_STD || 'ACR_V1',
    variables: {},
  };
}
/**
 * Public API used by worker.
 * within24h: boolean (computed in worker)
 * attempt: 1 or 2 (optional; helps the LLM swap copy)
 */
export async function selectAcrTemplate({
  shopId,
  phone,
  within24h,
  attempt = 1,
}) {
  const ctx = await prisma.contextStore.findUnique({
    where: { shopId_customerPhone: { shopId, customerPhone: phone } },
    select: { orderCount: true, averageOrderValue: true, tags: true },
  });

  const provider = getLlmProvider();
  if (provider && (process.env.ACR_LLM_ENABLED ?? '0') === '1') {
    try {
      const pick = await provider.pickTemplate({ ctx, within24h, attempt });
      if (pick) return pick;
    } catch (e) {
      console.warn('[LLM] provider failed:', e.message);
    }
  }

  // fallback rules (attempt-aware)
  return rulesPick({ ctx, within24h, attempt });
}
