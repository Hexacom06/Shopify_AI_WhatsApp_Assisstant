// src/controllers/authController.js
import { prisma } from '../db/prisma.js';
import shopify from '../utils/shopify.js';
import { PrismaSessionStorage } from '@shopify/shopify-app-session-storage-prisma';

export async function beginAuth(req, res) {
  const shop = String(req.query.shop || '');
  if (!shop) return res.status(400).send('Missing shop');
  await shopify.auth.begin({
    shop,
    callbackPath: '/auth/callback',
    isOnline: false,
    rawRequest: req,
    rawResponse: res,
  });
}

export async function authCallback(req, res) {
  try {
    const { session } = await shopify.auth.callback({
      rawRequest: req,
      rawResponse: res,
    });

    const grantedScopes = session.scope || '';

    // ensure session is stored (Prisma-backed)
    const storage = new PrismaSessionStorage(prisma, { tableName: 'Session' });
    await storage.storeSession(session);

    // upsert Shop with scopes + token
    await prisma.shop.upsert({
      where: { domain: session.shop },
      create: {
        domain: session.shop,
        accessToken: session.accessToken,
        scopes: grantedScopes,
        installedAt: new Date(),
        uninstalledAt: null,
      },
      update: {
        accessToken: session.accessToken,
        scopes: grantedScopes,
        uninstalledAt: null,
      },
    });

    // register webhooks + log current subs (optional but helpful)
    const registration = await shopify.webhooks.register({ session });
    console.log('Webhook registration:', JSON.stringify(registration, null, 2));

    const client = new shopify.clients.Rest({ session });
    const list = await client.get({ path: 'webhooks' });
    console.log(
      'Current webhooks:',
      list?.body?.webhooks?.map((w) => ({
        id: w?.id || 'id',
        topic: w?.topic || 'topic',
        address: w?.address || 'address',
      }))
    );

    return res.redirect(
      `/admin?host=${encodeURIComponent(req.query.host || '')}`
    );
  } catch (e) {
    console.error('Auth callback failed:', e);
    res.status(500).send('Auth callback failed');
  }
}
