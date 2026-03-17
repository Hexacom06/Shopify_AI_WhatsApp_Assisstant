// src/services/llmProviders/geminiProvider.js
import { GoogleGenerativeAI } from '@google/generative-ai';
import { LlmProvider } from './base.js';

const ALLOWED_TEMPLATES = new Set([
  process.env.ACR_TEMPLATE_STD || 'ACR_V1',
  process.env.ACR_TEMPLATE_VIP || 'ACR_V1',
  process.env.ACR_TEMPLATE_T2 || 'ACR_V1',
]);

function coercePick({ raw, mustTemplate }) {
  try {
    let text = typeof raw === 'string' ? raw : JSON.stringify(raw ?? {});
    text = text
      .trim()
      .replace(/^```json/i, '')
      .replace(/```$/i, '')
      .trim();
    const pick = JSON.parse(text);

    if (!pick || typeof pick !== 'object') return null;

    // Force channel rules
    if (mustTemplate) pick.channel = 'template';
    if (pick.channel !== 'template' && pick.channel !== 'freeform') {
      pick.channel = 'template';
    }

    // Template whitelist
    if (!ALLOWED_TEMPLATES.has(pick.templateKey)) {
      pick.templateKey = process.env.ACR_TEMPLATE_STD || 'ACR_V1';
    }

    if (!pick.variables || typeof pick.variables !== 'object')
      pick.variables = {};

    return pick;
  } catch {
    return null;
  }
}

export class GeminiProvider extends LlmProvider {
  constructor(apiKey) {
    super();
    this.client = new GoogleGenerativeAI(apiKey);
  }

  async pickTemplate({ ctx, within24h, attempt }) {
    const mustTemplate = !within24h;
    const prompt = `
Return ONLY strict JSON: {"channel": "...", "templateKey":"...", "variables":{...}}
Constraints:
- templateKey MUST be one of: ${[...ALLOWED_TEMPLATES].join(', ')}
- channel MUST be "template"${
      mustTemplate ? ' (required)' : ' or "freeform" if within 24h'
    }
- Keep variables minimal.

Context:
- orderCount: ${ctx?.orderCount ?? 0}
- averageOrderValue: ${ctx?.averageOrderValue ?? 0}
- tags: ${(Array.isArray(ctx?.tags) ? ctx.tags : []).join(', ') || 'none'}
- attempt: ${attempt}
- within24h: ${within24h}
`;

    try {
      const model = this.client.getGenerativeModel({
        model: process.env.GEMINI_MODEL || 'gemini-1.5-flash',
      });

      const timeoutMs = Number(process.env.LLM_TIMEOUT_MS) || 1500;
      const ctrl = new AbortController();
      const id = setTimeout(() => ctrl.abort(), timeoutMs);

      const res = await model.generateContent(
        { contents: [{ role: 'user', parts: [{ text: prompt }] }] },
        { signal: ctrl.signal }
      );

      clearTimeout(id);

      const text = res?.response?.text();
      return coercePick({ raw: text, mustTemplate });
    } catch (e) {
      console.warn('[ACR][GeminiProvider] failed:', e?.message);
      return null;
    }
  }
}
