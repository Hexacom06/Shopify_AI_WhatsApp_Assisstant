import { Router } from 'express';
import { prisma } from '../../db/prisma.js';
import resolveShop from '../../middlewares/resolveShop.js';

const router = Router();
router.use((req, res, next) => { res.set('Cache-Control', 'no-store'); next(); });

/** GET /api/settings */
router.get('/settings', resolveShop, async (req, res) => {
  const s = await prisma.shop.findUnique({ where: { id: req.shop.id } });
  // merge legacy fields into a single blob; expand later
  res.json({
    plan: s?.plan || 'free',
    acr: { enabled: !!s?.acrEnabled, delayMinutes: s?.acrDelayMinutes ?? 15 },
    quietHours: { start: s?.quietStart ?? null, end: s?.quietEnd ?? null },
  });
});

/** PUT /api/settings */
router.put('/settings', resolveShop, async (req, res) => {
  const { plan, acr, quietHours } = req.body || {};
  await prisma.shop.update({
    where: { id: req.shop.id },
    data: {
      plan: plan ?? undefined,
      acrEnabled: acr?.enabled ?? undefined,
      acrDelayMinutes: Number.isFinite(+acr?.delayMinutes) ? +acr.delayMinutes : undefined,
      quietStart: Number.isFinite(+quietHours?.start) ? +quietHours.start : undefined,
      quietEnd: Number.isFinite(+quietHours?.end) ? +quietHours.end : undefined,
    },
  });
  res.json({ ok: true });
});

export default router;
