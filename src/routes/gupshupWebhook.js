// src/routes/gupshupWebhook.js
import express from 'express';
import { prisma } from '../db/prisma.js';

const router = express.Router();
router.use(express.json());

// POST /webhooks/gupshup
router.post('/webhooks/gupshup', async (req, res) => {
  // Events: message, delivery, read, sent, failed  :contentReference[oaicite:5]{index=5}
  const ev = req.body || {};
  /*
   ev example (varies by event type):
   {
     appId, wabaId, shopDomain?,
     event: "message"|"delivery"|"read"|"sent"|"failed",
     payload: { ... },
     to, from, messageId, timestamp
   }
  */

  // Resolve shop by appId or explicit shopDomain if you send it in callback config
  let shop = null;
  if (ev.appId) {
    const acc = await prisma.gupshupAccount.findFirst({ where: { appId: ev.appId } });
    if (acc) shop = await prisma.shop.findUnique({ where: { id: acc.shopId } });
  }
  if (!shop && ev.shopDomain) {
    shop = await prisma.shop.findUnique({ where: { domain: ev.shopDomain } });
  }

  if (shop) {
    // Persist minimal telemetry
    await prisma.message.create({
      data: {
        shopId: shop.id,
        type: ev.event,
        status: ev.event === 'failed' ? 'error' : 'ok',
        to: ev.to || null,
        payload: ev,
      }
    }).catch(() => {});
  }

  res.status(200).send('ok');
});

export default router;
