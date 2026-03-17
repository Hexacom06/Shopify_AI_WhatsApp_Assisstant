import { Router } from 'express';
import resolveShop from '../../middlewares/resolveShop.js';
import { prisma } from '../../db/prisma.js';

const router = Router();

/** GET /api/messages */
router.get('/messages', resolveShop, async (req, res) => {
  const { q, type, status, sentiment, dateFrom, dateTo, page = 1, pageSize = 25 } = req.query;
  const where = { shopId: req.shop.id };
  // TODO: add filters for q/type/status/sentiment/dateFrom/dateTo
  const take = Math.min(200, Number(pageSize) || 25);
  const skip = (Math.max(1, Number(page) || 1) - 1) * take;

  const [list, total] = await Promise.all([
    prisma.message.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      take, skip,
      select: {
        id: true, to: true, type: true, status: true, createdAt: true,
        payload: true,
      },
    }),
    prisma.message.count({ where }),
  ]);

  res.set({
    'X-Total-Count': String(total),
    'X-Page': String(page),
    'X-Page-Size': String(take),
    'X-Total-Pages': String(Math.ceil(total / take) || 1),
  });

  res.json({
    list: list.map(m => ({
      id: m.id,
      customer: { name: null, phone: m.to || '' },
      lastMessage: m.payload?.text || null,
      type: m.type,
      sentiment: m.payload?.sentiment || null,
      slaMins: m.payload?.slaMins || null,
      status: m.status,
      updatedAt: m.createdAt,
    })),
    total,
  });
});

/** POST /api/messages/batch-reply */
router.post('/messages/batch-reply', resolveShop, async (req, res) => {
  const { ids = [], reply = '' } = req.body || {};
  // TODO: enqueue replies via your worker/twilio provider
  // For now, just log an event per ID:
  await Promise.all(ids.map(id =>
    prisma.kpiEvent.create({
      data: { shopId: req.shop.id, type: 'MANUAL_BATCH_REPLY', payload: { id, reply } },
    })
  ));
  res.json({ ok: true, count: ids.length });
});

export default router;
