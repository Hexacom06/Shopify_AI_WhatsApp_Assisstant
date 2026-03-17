// src/routes/adminApi.js
import express from 'express';
import { prisma } from '../db/prisma.js';
import { sendUsingProvider } from '../providers/base.js';
import { requireActivePlan } from '../middlewares/billingGuard.js';


const router = express.Router();

// ---------- helpers ----------
const MIN_30D_AGO = () => new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
const safeNum = (v) => {
  if (v == null) return 0;
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
};
const getShopRow = async () => prisma.shop.findFirst();

// ---------- GET /api/stats ----------
router.get('/stats', async (_req, res) => {
  try {
    const since = MIN_30D_AGO();

    // orders (we log Shopify webhooks in Message table)
    const orders = await prisma.message.findMany({
      where: { type: 'orders/create', createdAt: { gte: since } },
      select: { payload: true },
    });
    const revenue = orders.reduce((sum, o) => {
      // Shopify REST webhooks: total_price is a string
      // e.g. "686.65" — sum in store currency
      const total = safeNum(o.payload?.total_price);
      return sum + total;
    }, 0);

    const sent = await prisma.message.count({
      where: {
        createdAt: { gte: since },
        // consider sent/delivered/read as "sent"
        OR: [
          { sentAt: { not: null } },
          { status: { in: ['sent', 'delivered', 'read'] } },
        ],
      },
    });

    const queued = await prisma.message.count({
      where: { status: 'queued' },
    });

    res.json({
      revenue: Number(revenue.toFixed(2)),
      orders: orders.length,
      messages: sent,
      queued,
    });
  } catch (e) {
    console.error('GET /api/stats error', e);
    res.status(500).json({ error: 'stats_failed' });
  }
});

// ---------- GET /api/messages?limit=20 ----------
router.get('/messages', async (req, res) => {
  try {
    const take = Math.min(100, Math.max(1, Number(req.query.limit) || 20));
    const rows = await prisma.message.findMany({
      orderBy: [{ createdAt: 'desc' }],
      take,
      select: {
        id: true,
        type: true,
        to: true,
        status: true,
        createdAt: true,
        sentAt: true,
        payload: true,
      },
    });
    res.json(rows);
  } catch (e) {
    console.error('GET /api/messages error', e);
    res.status(500).json({ error: 'messages_failed' });
  }
});

// ---------- ACR config store/read ----------
// We first try "real" columns (acrEnabled, acrDelayMinutes).

async function readAcrConfig() {
  const shop = await getShopRow();
  let enabled = true;
  let delay = Number(process.env.ACR_DELAY_MIN || 15);

  if (!shop) return { enabled, delay };

  // Try real columns
  if ('acrEnabled' in shop || 'acrDelayMinutes' in shop) {
    enabled = shop.acrEnabled ?? enabled;
    delay = shop.acrDelayMinutes ?? delay;
    return { enabled, delay };
  }

  // Fallback: JSON in timezone column
  try {
    const blob = shop.timezone ? JSON.parse(shop.timezone) : {};
    if (typeof blob.acrEnabled === 'boolean') enabled = blob.acrEnabled;
    if (Number.isFinite(Number(blob.acrDelay))) delay = Number(blob.acrDelay);
  } catch {}
  return { enabled, delay };
}

async function writeAcrConfig({ enabled, delay }) {
  const shop = await getShopRow();
  if (!shop) throw new Error('no_shop');

  // Prefer real columns if present
  const updateData = {};
  if ('acrEnabled' in shop) updateData.acrEnabled = !!enabled;
  if ('acrDelayMinutes' in shop) updateData.acrDelayMinutes = Number(delay);

  if (Object.keys(updateData).length) {
    return prisma.shop.update({ where: { id: shop.id }, data: updateData });
  }

  // Fallback: store JSON in timezone
  let blob = {};
  try {
    blob = shop.timezone ? JSON.parse(shop.timezone) : {};
  } catch {}
  blob.acrEnabled = !!enabled;
  blob.acrDelay = Number(delay);

  return prisma.shop.update({
    where: { id: shop.id },
    data: { timezone: JSON.stringify(blob) },
  });
}

// ---------- GET /api/acr/config ----------
router.get('/acr/config', async (_req, res) => {
  try {
    const cfg = await readAcrConfig();
    res.json({ enabled: cfg.enabled, delay: cfg.delay });
  } catch (e) {
    console.error('GET /api/acr/config error', e);
    res.status(500).json({ error: 'acr_config_failed' });
  }
});

// ---------- POST /api/acr/config ----------
router.post('/acr/config', express.json(), async (req, res) => {
  try {
    const { enabled, delay } = req.body || {};
    if (!Number.isFinite(Number(delay))) {
      return res.status(400).json({ error: 'bad_delay' });
    }
    await writeAcrConfig({ enabled: !!enabled, delay: Number(delay) });
    res.json({ ok: true, delay: d });
  } catch (e) {
    console.error('POST /api/acr/config error', e);
    res.status(500).json({ error: 'acr_config_save_failed' });
  }
});

// ---------- POST /api/test-message ----------
router.post('/test-message', express.json(), async (req, res) => {
  try {
    const { to } = req.body || {};
    if (!to) return res.status(400).json({ error: 'missing_to' });

    // Which template to use for the "Send Test" button
    const templateKey = process.env.TEST_TEMPLATE_KEY || 'ORDER_PLACED_V1';

    const out = await sendUsingProvider({
      shopDomain: (await getShopRow())?.domain,
      to,
      templateKey,
      variables: { orderName: '#TEST' },
    });

    res.json({ ok: true, out });
  } catch (e) {
    console.error('POST /api/test-message error', e);
    res.status(500).json({ error: 'send_failed' });
  }
});

// --- Compatibility aliases for existing frontend ---
// GET /api/settings/acr  -> /api/acr/config
router.get('/settings/acr', async (req, res) => {
  try {
    const cfg = await readAcrConfig();
    res.json({ enabled: cfg.enabled, delay: cfg.delay });
  } catch (e) {
    console.error('GET /api/settings/acr error', e);
    res.status(500).json({ error: 'acr_config_failed' });
  }
});

// POST /api/settings/acr -> /api/acr/config
router.post('/settings/acr', express.json(), async (req, res) => {
  try {
    const { enabled, delay } = req.body || {};
    if (!Number.isFinite(Number(delay))) {
      return res.status(400).json({ error: 'bad_delay' });
    }
    await writeAcrConfig({ enabled: !!enabled, delay: Number(delay) });
    res.json({ ok: true });
  } catch (e) {
    console.error('POST /api/settings/acr error', e);
    res.status(500).json({ error: 'acr_config_save_failed' });
  }
});


// Only Pro+ can use AI template selection (example)
// router.post('/ai-template-select', await requireActivePlan(['pro', 'scale']), handler);

export default router;
