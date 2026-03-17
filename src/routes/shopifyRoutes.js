// src/routes/shopifyRoutes.js
import express from 'express';
import { beginAuth, authCallback } from '../controllers/authController.js';
import { rawWebhookMiddleware, handleWebhook } from '../controllers/webhookController.js';
import { cleanupUninstallByDomain, removeAllJobsForShop } from '../services/shopCleanup.js';

const router = express.Router();

// Optional: export uninstall helper for other modules that need it
export async function handleAppUninstalled(shopDomain /* , rawBody */) {
  try {
    const result = await cleanupUninstallByDomain(shopDomain);
    return result;
  } catch (err) {
    console.error('[APP_UNINSTALLED] cleanup error:', err?.message || err);
    return { ok: true, note: 'cleanup attempted with errors' };
  }
}

// Auth
router.get('/auth/shopify', beginAuth);
router.get('/auth/callback', authCallback);

// Webhook receiver BEFORE any express.json()
router.post('/webhook/shopify', rawWebhookMiddleware, handleWebhook);

export default router;
