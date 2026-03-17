import { Router } from 'express';
import resolveShop from '../../middlewares/resolveShop.js';

const router = Router();

/** GET /api/ai/overview */
router.get('/ai/overview', resolveShop, async (req, res) => {
  // TODO: compute from analytics tables
  res.json({
    overview: {
      deflectionRate: 0.24,
      unresolved7d: 17,
      avgFirstResponseSec: 9,
      csat: 4.6,
    },
  });
});

/** GET /api/ai/buckets */
router.get('/ai/buckets', resolveShop, async (req, res) => {
  // TODO: compute real buckets; stub
  res.json({
    buckets: [
      { id: 'shipping', title: 'Shipping', example: 'Where is my order?', reason: 'Logistics', conversations: 123, lastSeenMins: 9 },
      { id: 'returns', title: 'Returns', example: 'How to return?', reason: 'Policy', conversations: 52, lastSeenMins: 22 },
    ],
  });
});

export default router;
