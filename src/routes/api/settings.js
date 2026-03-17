// src/routes/api/settings.js
import { Router } from 'express';
import { prisma } from '../../db/prisma.js';

const router = Router();

// legacy simple settings
router.get('/', async (_req, res) => {
  const shop = await prisma.shop.findFirst();
  if (!shop) return res.json({ acrEnabled: true, acrDelay: 15 });
  let j = {};
  try { j = JSON.parse(shop.timezone || '{}'); } catch {}
  res.json({
    acrEnabled: j.acrEnabled ?? true,
    acrDelay: Number(j.acrDelay ?? 15),
  });
});

router.post('/', async (req, res) => {
  const { acrEnabled, acrDelay } = req.body || {};
  const shop = await prisma.shop.findFirst();
  if (!shop) return res.status(500).send('No shop row');

  const next = JSON.stringify({
    acrEnabled: !!acrEnabled,
    acrDelay: Math.max(1, Number(acrDelay) || 15),
  });

  await prisma.shop.update({ where: { id: shop.id }, data: { timezone: next } });
  res.json({ ok: true });
});

// canonical ACR settings
router.get('/acr', async (_req, res) => {
  const shop = await prisma.shop.findFirst();
  if (!shop) return res.status(500).send('No shop row');
  let enabled = shop.acrEnabled ?? true;
  let delayMinutes = typeof shop.acrDelayMinutes === 'number' ? shop.acrDelayMinutes : 15;

  try {
    const hack = JSON.parse(shop?.timezone || '{}');
    if (typeof hack.acrEnabled === 'boolean') enabled = hack.acrEnabled;
    if (hack.acrDelay) delayMinutes = Number(hack.acrDelay);
  } catch {}

  res.json({
    enabled,
    delayMinutes,
    defaultDelayMs: Number(process.env.ACR_DELAY_MS || 15 * 60 * 1000),
  });
});

router.post('/acr', async (req, res) => {
  const { enabled, delayMinutes } = req.body || {};
  const shop = await prisma.shop.findFirst();
  if (!shop) return res.status(500).send('No shop row');

  const updated = await prisma.shop.update({
    where: { id: shop.id },
    data: {
      acrEnabled: Boolean(enabled),
      acrDelayMinutes: Math.max(0, Number(delayMinutes) || 0),
    },
  });

  res.json({
    ok: true,
    settings: {
      enabled: updated.acrEnabled,
      delayMinutes: updated.acrDelayMinutes,
    },
  });
});

export default router;
