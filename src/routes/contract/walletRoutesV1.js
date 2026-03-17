import { Router } from 'express';
import resolveShop from '../../middlewares/resolveShop.js';

const router = Router();

/** GET /api/wallet */
router.get('/wallet', resolveShop, async (req, res) => {
  res.json({ balance: { amount: 0, currency: 'INR' }, dailyLimit: 10000, todayUsed: 42 });
});

/** GET /api/wallet/transactions */
router.get('/wallet/transactions', resolveShop, async (req, res) => {
  res.json({
    list: [
      { id: 'tx1', type: 'debit', amount: { amount: 120, currency: 'INR' }, reason: 'Campaign send', at: new Date().toISOString() },
    ],
    total: 1,
  });
});

export default router;
