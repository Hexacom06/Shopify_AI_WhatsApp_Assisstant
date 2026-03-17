// src/routes/privacyRoutes.js
import express from 'express';
import crypto from 'node:crypto';
import { prisma } from '../db/prisma.js';

// raw-body parser just for these endpoints
const router = express.Router();
router.use(
  express.raw({ type: '*/*' }) // do NOT use express.json() here
);

function verifyHmac(req) {
  const secret = process.env.SHOPIFY_API_SECRET || '';
  const hmacHeader = req.get('X-Shopify-Hmac-Sha256') || '';
  const digest = crypto
    .createHmac('sha256', secret)
    .update(req.body, 'utf8')
    .digest('base64');
  return crypto.timingSafeEqual(Buffer.from(digest), Buffer.from(hmacHeader));
}

async function redactCustomerEverywhere(shopDomain, customer) {
  // Remove/minimize customer PII in our DB
  // Examples across known tables
  const phone = customer?.phone;
  const email = customer?.email;
  const customerId = String(customer?.id || '');

  // Loose matching because payloads vary by privacy topic
  const whereMessage = {
    OR: [
      email ? { payload: { path: ['email'], equals: email } } : undefined,
      phone ? { to: phone } : undefined,
      customerId ? { payload: { path: ['customerId'], equals: customerId } } : undefined,
    ].filter(Boolean),
  };

  const shop = await prisma.shop.findUnique({ where: { domain: shopDomain } }).catch(() => null);
  const shopId = shop?.id;

  // Best-effort: mask Message.to and payload PII
  if (shopId) {
    const msgs = await prisma.message.findMany({ where: { shopId, ...whereMessage } });
    for (const m of msgs) {
      await prisma.message.update({
        where: { id: m.id },
        data: {
          to: null,
          payload: {},
        },
      });
    }
  }

  // If you store customers in a table, mask them here similarly
}

async function redactShopEverywhere(shopDomain) {
  const shop = await prisma.shop.findUnique({ where: { domain: shopDomain } }).catch(() => null);
  if (!shop) return;

  // Delete rows tied to the shop (that aren’t legally required to retain)
  await prisma.message.deleteMany({ where: { shopId: shop.id } });
  await prisma.waButtonSettings.deleteMany({ where: { shopId: shop.id } }).catch(() => {});
  // … add other tables you own (ContextStore, KpiEvent, etc.)
}

router.post('/webhooks/privacy/customers/data_request', async (req, res) => {
  try {
    if (!verifyHmac(req)) return res.status(401).send('invalid hmac');

    const payload = JSON.parse(req.body.toString('utf8') || '{}');
    // Spec: { shop_id, shop_domain, customer: { id, email, phone }, orders_requested: [...]? }
    // Usually you need to report back what data you hold; for most apps logging is sufficient
    console.log('[privacy] customers/data_request', payload.shop_domain, payload.customer);
    // No mutation required; respond 200
    res.status(200).send('ok');
  } catch (e) {
    console.error('[privacy:data_request] error', e);
    res.status(200).send('ok'); // still 200 per Shopify guidance
  }
});

router.post('/webhooks/privacy/customers/redact', async (req, res) => {
  try {
    if (!verifyHmac(req)) return res.status(401).send('invalid hmac');

    const payload = JSON.parse(req.body.toString('utf8') || '{}');
    await redactCustomerEverywhere(payload.shop_domain, payload.customer);
    res.status(200).send('ok');
  } catch (e) {
    console.error('[privacy:customers/redact] error', e);
    res.status(200).send('ok');
  }
});

router.post('/webhooks/privacy/shop/redact', async (req, res) => {
  try {
    if (!verifyHmac(req)) return res.status(401).send('invalid hmac');

    const payload = JSON.parse(req.body.toString('utf8') || '{}');
    await redactShopEverywhere(payload.shop_domain);
    res.status(200).send('ok');
  } catch (e) {
    console.error('[privacy:shop/redact] error', e);
    res.status(200).send('ok');
  }
});

export default router;
