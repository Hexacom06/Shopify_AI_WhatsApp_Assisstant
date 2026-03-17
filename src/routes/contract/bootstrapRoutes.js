import { Router } from 'express';

const router = Router();

/** GET /api/bootstrap */
router.get('/bootstrap', async (req, res) => {
  // TODO: hydrate from DB; stubbed for now
  res.json({
    shop: {
      id: req.session?.shopId || 'unknown',
      domain: req.session?.shopDomain || 'unknown.myshopify.com',
      plan: 'free',
      timezone: 'Asia/Kolkata',
      currency: 'INR',
    },
    limits: { dailyMsgs: 1000 },
    usage: { today: { msgsSent: 42 } },
    wallet: { balance: { amount: 0, currency: 'INR' }, dailyLimit: 1000, todayUsed: 42 },
  });
});

export default router;
