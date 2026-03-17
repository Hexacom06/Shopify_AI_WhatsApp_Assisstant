// src/utils/shopify.js
import {
  shopifyApi,
  LATEST_API_VERSION,
  LogSeverity,
} from '@shopify/shopify-api';
import '@shopify/shopify-api/adapters/node';
import { PrismaSessionStorage } from '@shopify/shopify-app-session-storage-prisma';
import { prisma } from '../db/prisma.js';
import buildShopifyWebhookHandlers from '../webhooks/shopifyHandlers.js';

function parseScopes(s) {
  return String(s || '')
    .split(',')
    .map((x) => x.trim())
    .filter(Boolean);
}

export const shopify = shopifyApi({
  apiKey: process.env.SHOPIFY_API_KEY,
  apiSecretKey: process.env.SHOPIFY_API_SECRET,
  hostName: new URL(process.env.HOST).host, // host only
  apiVersion: LATEST_API_VERSION,
  isEmbeddedApp: true,
  scopes: parseScopes(process.env.SHOPIFY_SCOPES),
  sessionStorage: new PrismaSessionStorage(prisma, { tableName: 'Session' }),
  logger: { level: LogSeverity.Info },
});

// Register all webhook handlers (kept identical to the old behavior)
shopify.webhooks.addHandlers(buildShopifyWebhookHandlers());

export default shopify;
