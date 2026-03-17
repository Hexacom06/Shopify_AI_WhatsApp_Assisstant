// src/routes/gupshupCallback.js
import express from 'express';
import { prisma } from '../db/prisma.js';

const router = express.Router();
router.use(express.json());

router.post('/gupshup/psp/callback', async (req, res) => {
  // Optional: verify secret
  const hdr = req.get('X-Gupshup-Signature');
  if (process.env.GUPSHUP_WEBHOOK_SECRET && hdr !== process.env.GUPSHUP_WEBHOOK_SECRET) {
    return res.status(401).send('invalid signature');
  }

  // Expected payload includes shopDomain / onboardingId and credentials
  const { onboardingId, shopDomain, appId, apiKey, wabaId, phoneNumber, businessName, partnerAppId, state, error } = req.body || {};

  const shop = await prisma.shop.findUnique({ where: { domain: shopDomain } }).catch(() => null);
  if (!shop) return res.status(200).send('ok'); // acknowledge anyway

  if (state === 'COMPLETED') {
    await prisma.gupshupAccount.upsert({
      where: { shopId: shop.id },
      update: { status: 'CONNECTED', appId, apiKey, wabaId, phoneNumber, businessName, partnerAppId, onboardingId, errorReason: null },
      create: { shopId: shop.id, status: 'CONNECTED', appId, apiKey, wabaId, phoneNumber, businessName, partnerAppId, onboardingId }
    });
  } else if (state === 'ERROR') {
    await prisma.gupshupAccount.upsert({
      where: { shopId: shop.id },
      update: { status: 'ERROR', errorReason: error || 'Unknown', onboardingId },
      create: { shopId: shop.id, status: 'ERROR', errorReason: error || 'Unknown', onboardingId }
    });
  }
  res.status(200).send('ok');
});

export default router;
