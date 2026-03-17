// src/routes/providerRoutes.js
import express from 'express';
import { providerInbound } from '../webhooks/providerWebhook.js';
import { providerStatus } from '../webhooks/providerWebhook.js';

const router = express.Router();

// Twilio posts x-www-form-urlencoded
router.post(
  '/webhook/provider',
  express.urlencoded({ extended: false }),
  providerInbound
);

router.post(
  '/webhook/provider/status',
  express.urlencoded({ extended: false }),
  // twilioVerify,
  providerStatus
);
export default router;
