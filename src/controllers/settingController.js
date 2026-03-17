// src/controllers/settingsController.js
import { prisma } from '../db/prisma.js';

export async function getSettings(req, res) {
  const { shop } = req.query; // domain
  if (!shop) return res.status(400).json({ error: 'shop required' });

  const row = await prisma.shop.findFirst({ where: { domain: shop } });
  if (!row) return res.status(404).json({ error: 'shop not found' });

  const settings = row.settingsJson || {};
  res.json({
    shop,
    timezone: row.timezone || 'Asia/Kolkata',
    quietHours: {
      start: row.quietStart ?? 22,
      end: row.quietEnd ?? 8,
    },
    ...settings,
  });
}

export async function saveSettings(req, res) {
  const { shop, timezone, quietHours, ...rest } = req.body;
  if (!shop) return res.status(400).json({ error: 'shop required' });

  await prisma.shop.updateMany({
    where: { domain: shop },
    data: {
      timezone: timezone || 'Asia/Kolkata',
      quietStart: quietHours?.start ?? 22,
      quietEnd: quietHours?.end ?? 8,
      settingsJson: rest || {},
    },
  });

  res.json({ ok: true });
}
