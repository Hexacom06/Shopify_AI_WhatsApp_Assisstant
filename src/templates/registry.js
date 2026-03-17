// src/templates/registry.js
// Unified template registry that preserves your existing env-driven Twilio mapping
// and also exposes getTemplateByKey / listTemplates / templateRegistry for callers.

// --- Your original definitions (kept, with tiny guardrails) ---

export const TEMPLATES = {
  ac_recovery_v1: {
    envKey: process.env.TWILIO_CONTENT_SID_ACR_T1,
    toContentVars: (v = {}) => ({ 1: v.checkoutToken }),
    textFallback: (_v = {}) =>
      'You left items in your cart. Complete your order here: https://example.com/checkout',
  },
  ac_recovery_v2: {
    envKey: process.env.TWILIO_CONTENT_SID_ACR_T2,
    toContentVars: (v = {}) => ({ 1: v.discountCode, 2: v.checkoutToken }),
    textFallback: (_v = {}) =>
      "Still deciding? Here's a special link to finish your order.",
  },
  cod_confirm_v1: {
    envKey: process.env.TWILIO_CONTENT_SID_COD_CONFIRM,
    toContentVars: (v = {}) => ({
      1: String(v.orderId || ''),
      2: v.yesKeyword || 'YES',
      3: v.noKeyword || 'NO',
    }),
    textFallback: (_v = {}) =>
      'COD verification: Reply YES to confirm your order, or NO to cancel.',
  },
  wismo_status_v1: {
    envKey: process.env.TWILIO_CONTENT_SID_WISMO,
    toContentVars: (v = {}) => ({
      1: v.orderName || '',
      2: v.status || '',
      3: v.trackingUrl || '',
    }),
    textFallback: (_v = {}) =>
      'Reply with: WISMO <order#> to get your delivery status and tracking link.',
  },
};

// --- Normalized helpers your controllers/services can rely on ---

/**
 * normalizeTemplate
 * Returns a normalized object the rest of the app can use consistently.
 * - approved: true if an env Content SID exists (Twilio approved/ready)
 * - providerTemplateId: the Content SID (e.g., HXxxxxxxxx)
 * - providerName: 'twilio' (for now)
 */
function normalizeTemplate(key, def) {
  const providerTemplateId = def?.envKey || null;
  return {
    key,
    name: key, // you can map to a nicer label later if you want
    category: 'utility', // default; not used by Twilio but handy in UI
    language: 'en',
    status: providerTemplateId ? 'approved' : 'draft', // if no SID yet, treat as draft
    approved: Boolean(providerTemplateId),
    providerName: 'twilio',
    providerTemplateId, // Content SID
    toContentVars: typeof def?.toContentVars === 'function'
      ? def.toContentVars
      : () => ({}),
    textFallback: typeof def?.textFallback === 'function'
      ? def.textFallback
      : () => '',
  };
}

/**
 * getTemplateByKey
 * Public API expected by callers like controllers.
 */
export function getTemplateByKey(key) {
  const def = TEMPLATES[key];
  if (!def) return null;
  return normalizeTemplate(key, def);
}

/**
 * listTemplates
 * Optional UI caller: filter by status/category/language later if needed.
 */
export function listTemplates(filters = {}) {
  const { status, category, language } = filters;
  const all = Object.entries(TEMPLATES).map(([key, def]) => normalizeTemplate(key, def));
  return all.filter((t) => {
    if (status && t.status !== status) return false;
    if (category && t.category !== category) return false;
    if (language && t.language !== language) return false;
    return true;
  });
}

/**
 * templateRegistry
 * Simple facade for future Prisma-backed registry without changing callers.
 */
export const templateRegistry = {
  get: getTemplateByKey,
  list: listTemplates,
  // Allow runtime registration if you need (e.g., tests or dynamic templates)
  register(key, def) {
    if (!key || typeof key !== 'string') throw new Error('Template key required');
    TEMPLATES[key] = def || {};
    return getTemplateByKey(key);
  },
};
