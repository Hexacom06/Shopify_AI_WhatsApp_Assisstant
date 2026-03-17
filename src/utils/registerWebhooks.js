// src/utils/registerWebhooks.js
import shopify from './shopify.js';

const CALLBACK_PATH = '/webhook/shopify';

// Gate PCD topics via env (default off)
const ALLOW_PCD = String(process.env.ALLOW_PCD_WEBHOOKS || 'false') === 'true';

const TOPICS = [
  'CHECKOUTS_UPDATE',
  // 'ORDERS_CREATE' is PCD-gated; enable only if approved:
  ...(ALLOW_PCD ? ['ORDERS_CREATE'] : []),
  'APP_UNINSTALLED',
];

export async function ensureRestWebhooks(shopDomain) {
  try {
    const sessions = await shopify.config.sessionStorage.findSessionsByShop?.(shopDomain);
    const offline =
      Array.isArray(sessions) ? sessions.find((s) => !s.isOnline) || sessions[0] : null;

    if (!offline?.shop || !offline?.accessToken) {
      return { ok: false, error: 'no offline session found' };
    }

    const client = new shopify.clients.Rest({ session: offline });

    // Ensure each webhook exists (REST)
    const results = {};
    for (const topic of TOPICS) {
      results[topic] = await client
        .post({
          path: 'webhooks',
          data: {
            webhook: {
              topic,
              address: new URL(CALLBACK_PATH, process.env.HOST).toString(),
              format: 'json',
            },
          },
          type: 'json',
        })
        .then((r) => ({ created: !!r?.body?.webhook?.id, id: r?.body?.webhook?.id }))
        .catch((e) => ({ error: e?.message || String(e) }));
    }
    console.log('[webhooks] ensure results:', results);
    return { ok: true, results };
  } catch (err) {
    console.warn('[webhooks] ensure error:', err?.message || err);
    return { ok: false, error: err?.message || String(err) };
  }
}
