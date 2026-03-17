// src/controllers/webhookController.js
import express from 'express';
import shopify from '../utils/shopify.js';

export const rawWebhookMiddleware = express.raw({ type: '*/*' });

export async function handleWebhook(req, res) {
  const topic = req.headers['x-shopify-topic'];
  const shop = req.headers['x-shopify-shop-domain'];
  try {
    console.log(
      `[WEBHOOK IN] topic=${topic} shop=${shop} bytes=${req.body?.length || 0}`
    );

    await shopify.webhooks.process({
      rawBody: req.body,
      rawRequest: req,
      rawResponse: res,
    });

    if (!res.headersSent) res.status(200).send('OK');
  } catch (e) {
    console.error('[WEBHOOK IN] process error:', e);
    if (!res.headersSent) res.status(200).send('OK'); // tolerate to prevent retry storms
  }
}
