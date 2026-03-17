// src/routes/api/metrics.js
import { Router } from 'express';
import { prisma } from '../../db/prisma.js';

const router = Router();

router.get('/', async (_req, res) => {
  const since = new Date(Date.now() - 24 * 3600 * 1000);

  const [sentCount, acrQueued, acrSent] = await Promise.all([
    prisma.message.count({ where: { status: 'sent', createdAt: { gte: since } } }),
    prisma.message.count({ where: { type: 'ACR', createdAt: { gte: since } } }),
    prisma.message.count({ where: { type: 'ACR', status: 'sent', createdAt: { gte: since } } }),
  ]);

  const orders = await prisma.message.findMany({
    where: { type: 'orders/create', createdAt: { gte: since } },
    select: { to: true, payload: true, createdAt: true },
  });

  let recovered = 0;
  for (const o of orders) {
    const phone = o.to || '';
    if (!phone) continue;
    const wasAcr = await prisma.message.findFirst({
      where: {
        type: 'ACR',
        to: phone,
        createdAt: { gte: new Date(o.createdAt.getTime() - 24 * 3600 * 1000), lte: o.createdAt },
      },
      select: { id: true },
    });
    if (wasAcr) {
      const total = Number(o.payload?.total_price || o.payload?.subtotal_price || 0);
      recovered += Number.isFinite(total) ? total : 0;
    }
  }

  res.json({
    windowHours: 24,
    messagesSent: sentCount,
    acrQueued,
    acrSent,
    revenueRecovered: recovered,
  });
});

export default router;
