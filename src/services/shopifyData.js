// src/services/shopifyData.js
import shopify from '../utils/shopify.js';
import { prisma } from '../db/prisma.js';

/**
 * Resolve the shop for this request, ALWAYS returning { id, domain, accessToken }.
 * We do NOT trust transient req.shop objects; we re-read the DB to ensure token exists.
 */

function shopDomainForStatus(o) {
  // If you already pass `shop.domain` into the mapper, just return it.
  // Otherwise, derive the domain from the order payload if available.
  return typeof o?.order_status_url === 'string' &&
    o.order_status_url.includes('://')
    ? o.order_status_url.split('/')[2] // reuse domain if present
    : process.env.SHOP_PRIMARY_DOMAIN || 'your-shop.myshopify.com';
}

export async function loadShopByReq(req) {
  const domain =
    req.shop?.domain ||
    req.session?.shopDomain ||
    req.query?.shop ||
    req.headers['x-shopify-shop-domain'];

  if (!domain) return null;

  const s = await prisma.shop.findUnique({ where: { domain } });

  console.log('[loadShopByReq]', {
    resolvedDomain: domain,
    haveDbShop: !!s,
    haveAccessToken: !!s?.accessToken,
  });

  if (!s?.accessToken) return null;
  return { id: s.id, domain: s.domain, accessToken: s.accessToken };
}

function makeRestClient(shopDomain, accessToken) {
  if (!shopDomain || !accessToken) {
    throw new Error(
      `Missing shopDomain/accessToken for REST client (${shopDomain}, token? ${!!accessToken})`
    );
  }
  return new shopify.clients.Rest({
    session: { shop: shopDomain, accessToken },
  });
}

function mapOrder(o) {
  const phone =
    o?.customer?.phone ||
    o?.shipping_address?.phone ||
    o?.billing_address?.phone ||
    '';

  const customerName = [
    o?.customer?.first_name || '',
    o?.customer?.last_name || '',
  ]
    .join(' ')
    .trim();

  // items preview for template placeholders
  const items = Array.isArray(o?.line_items)
    ? o.line_items.map((li) => ({
        title: li?.title || '',
        quantity: li?.quantity || 1,
      }))
    : [];

  // shipping address fields
  const sa = o?.shipping_address || {};
  const shippingAddress = [
    sa?.address1,
    sa?.address2,
    sa?.city,
    sa?.province,
    sa?.zip,
    sa?.country,
  ]
    .filter(Boolean)
    .join(', ');

  return {
    id: String(o.id),
    orderId: String(o.id), // numeric fallback
    orderName: o?.name || null, // <-- human-friendly (“#WAT1001”)
    type: 'order',
    createdAt: o?.created_at,
    phone,
    name: customerName || o?.customer?.email || '',
    customerName: customerName || null, // <-- explicit field
    acceptedMarketing: o?.buyer_accepts_marketing ? 'Yes' : 'No',
    amountMinor: Math.round(Number(o.total_price || 0) * 100),
    totalPrice: o?.total_price,
    currency: o.currency || 'INR',
    note: `Order ${o?.name || o?.id}`,
    orderStatusUrl: `https://${shopDomainForStatus(o)}/account/orders/${o.id}`,
    items,
    shippingAddress,
    shippingCity: sa?.city || '',
  };
}

function mapCheckout(c) {
  const phone =
    c?.phone ||
    c?.shipping_address?.phone ||
    c?.billing_address?.phone ||
    c?.customer?.phone ||
    '';

  const customerName = [
    c?.customer?.first_name || '',
    c?.customer?.last_name || '',
  ]
    .join(' ')
    .trim();

  // items preview
  const items = Array.isArray(c?.line_items)
    ? c.line_items.map((li) => ({
        title: li?.title || '',
        quantity: li?.quantity || 1,
      }))
    : [];

  const sa = c?.shipping_address || {};
  const shippingAddress = [
    sa?.address1,
    sa?.address2,
    sa?.city,
    sa?.province,
    sa?.zip,
    sa?.country,
  ]
    .filter(Boolean)
    .join(', ');

  const total =
    (c.total_price ?? c.subtotal_price ?? c.total_line_items_price) || '0';

  return {
    id: String(c.id),
    type: 'abandoned',
    createdAt: c?.created_at,
    phone,
    name: customerName || c?.email || '',
    customerName: customerName || null, // <-- explicit field
    acceptedMarketing: c?.buyer_accepts_marketing ? 'Yes' : 'No',
    amountMinor: Math.round(Number(total) * 100),
    totalPrice: total,
    currency: c.currency || 'INR',
    abandoned_checkout_url: c?.abandoned_checkout_url || c?.url || null, // <-- for template link
    note: 'Abandoned checkout',
    items,
    shippingAddress,
    shippingCity: sa?.city || '',
  };
}

/** Orders (last 60 days) */
export async function fetchOrdersLast60d(shop, { q } = {}) {
  console.log('[fetchOrdersLast60d]', shop?.domain, !!shop?.accessToken);
  const rest = makeRestClient(shop.domain, shop.accessToken);

  const since = new Date(Date.now() - 60 * 24 * 60 * 60 * 1000).toISOString();

  try {
    const resp = await rest.get({
      path: 'orders',
      query: {
        status: 'any',
        limit: 100,
        created_at_min: since,
        fields:
          'id,name,created_at,total_price,currency,buyer_accepts_marketing,customer,shipping_address,billing_address,line_items',
        order: 'created_at desc',
      },
    });
    let items = Array.isArray(resp?.body?.orders)
      ? resp.body.orders.map(mapOrder)
      : [];

    if (q) {
      const qlc = String(q).toLowerCase();
      items = items.filter(
        (r) =>
          r.phone.includes(q) ||
          r.orderId?.toLowerCase().includes(qlc) ||
          r.name?.toLowerCase().includes(qlc)
      );
    }

    return { items, nextCursor: null };
  } catch (e) {
    const code = e?.response?.code || e?.status || 500;
    const body = e?.response?.body || e?.message || String(e);
    console.error('[orders] Shopify error', code, body);

    if (code === 403 && /\bread_orders\b/i.test(body)) {
      const err = new Error(
        'Missing read_orders scope. Please reinstall the app to grant read_orders.'
      );
      // propagate with status so controller can format response
      // @ts-ignore
      err.status = 403;
      throw err;
    }
    throw e;
  }
}

/** Abandoned checkouts (last 60 days) — requires read_checkouts */
export async function fetchAbandonedCheckoutsLast60d(shop, { q } = {}) {
  console.log(
    '[fetchAbandonedCheckoutsLast60d]',
    shop?.domain,
    !!shop?.accessToken
  );
  const rest = makeRestClient(shop.domain, shop.accessToken);

  const since = new Date(Date.now() - 60 * 24 * 60 * 60 * 1000).toISOString();

  try {
    const resp = await rest.get({
      path: 'checkouts',
      query: {
        limit: 100,
        created_at_min: since,
        fields:
          'id,created_at,phone,email,abandoned_checkout_url,url,total_price,subtotal_price,total_line_items_price,currency,buyer_accepts_marketing,customer,shipping_address,billing_address,line_items',
        order: 'created_at desc',
      },
    });
    let items = Array.isArray(resp?.body?.checkouts)
      ? resp.body.checkouts.map(mapCheckout)
      : [];

    if (q) {
      const qlc = String(q).toLowerCase();
      items = items.filter(
        (r) => r.phone.includes(q) || r.name?.toLowerCase().includes(qlc)
      );
    }

    return { items, nextCursor: null };
  } catch (error) {
    console.error(
      '[orders] Shopify error',
      error?.response?.code,
      error?.response?.body || error?.message
    );
    throw error;
  }
}

// --- App Embed status (live theme) ---
export async function getAppEmbedStatus(shop) {
  // shop = { domain, accessToken } from loadShopByReq
  const rest = makeRestClient(shop.domain, shop.accessToken);

  // constants must match your extension
  const APP_KEY = process.env.SHOPIFY_API_KEY; // same as client_id
  const WA_EMBED_HANDLE = 'wa-chat-button'; // blocks/wa-chat-button.liquid

  // 1) live theme
  const themesResp = await rest.get({
    path: 'themes',
    query: { role: 'main' },
  });
  const theme = themesResp?.body?.themes?.[0];
  if (!theme?.id) {
    console.warn('[embedStatus] no main theme for', shop.domain);
    return { enabled: false, themeId: null };
  }

  // 2) settings_data.json
  // 2) settings_data.json
  const assetResp = await rest.get({
    path: `themes/${theme.id}/assets`,
    query: { 'asset[key]': 'config/settings_data.json' },
  });

  const raw = assetResp?.body?.asset?.value || '';
  let enabled = false;
  try {
    const settings = JSON.parse(raw);
    const blocks = settings?.current?.blocks || {};

    // Use your app handle (from TOML). Put it in an env for flexibility.
    const APP_HANDLE = process.env.SHOPIFY_APP_HANDLE || 'app3-wa-final-public';
    const TARGET_BLOCK_PREFIX = `shopify://apps/${APP_HANDLE}/blocks/wa-chat-embed/`;

    for (const b of Object.values(blocks)) {
      // Each `b` is like { type: 'shopify://apps/<handle>/blocks/wa-chat-embed/<uuid>', disabled: true|false, settings: {} }
      const t = b?.type || '';
      if (t.startsWith(TARGET_BLOCK_PREFIX)) {
        // enabled when not explicitly disabled
        enabled = b?.disabled !== true;
        break;
      }
    }
  } catch (e) {
    console.warn('[embedStatus] failed to parse settings_data.json', e);
  }

  return { enabled, themeId: Number(theme.id) };
}
