// src/server/createApp.js
import express from 'express';
import path from 'node:path';
import cookieParser from 'cookie-parser';
import { fileURLToPath } from 'node:url';
import { createProxyMiddleware } from 'http-proxy-middleware';

// NEW: import middleware
import * as OpenApiValidator from 'express-openapi-validator';

import shopifyRoutes from '../routes/shopifyRoutes.js';
import providerRoutes from '../routes/providerRoutes.js';
import adminApiRouter from '../routes/adminApi.js';

import apiRouter from '../routes/api/index.js';
import debugRouter from '../routes/debug.js';
import rootRouter from '../routes/root.js';

import billingRoutes from '../routes/billingRoutes.js';
import settingsRoutes from '../routes/settingsRoutes.js';
import templatesRoutes from '../routes/templatesRoutes.js';

import manualRoutes from '../routes/manualRoutes.js';
import waProxy from '../routes/waProxy.js';
import privacyRoutes from '../routes/privacyRoutes.js';

// Contract Routes
import contractBootstrap from '../routes/contract/bootstrapRoutes.js';
import contractSettings from '../routes/contract/settingsRoutesV1.js';
import contractMessages from '../routes/contract/messagesRoutesV1.js';
import contractAi from '../routes/contract/aiRoutesV1.js';
import contractFlows from '../routes/contract/flowsRoutesV1.js';
import waButtonRoutesV1 from '../routes/contract/waButtonRoutesV1.js';
import contractWallet from '../routes/contract/walletRoutesV1.js';
import requireSessionToken from '../middlewares/requireSessionToken.js';
import ApiResponse from '../utils/ApiResponse.js';

export async function createApp() {
  const app = express();
  // Log required scopes once at boot so you can see if .env is loaded
  console.log('[boot] SHOPIFY_SCOPES =', process.env.SHOPIFY_SCOPES);

  // trust proxy for Shopify/ngrok
  app.set('trust proxy', 1);

  // cookies first
  app.use(cookieParser());

  // CSP
  app.use((req, res, next) => {
    const shopParam =
      req.query.shop || req.headers['x-shopify-shop-domain'] || '';
    res.setHeader(
      'Content-Security-Policy',
      `frame-ancestors https://admin.shopify.com ${shopParam ? `https://${shopParam}` : ''};`
    );
    next();
  });

  // --- RAW/WEBHOOK SECTION (no JSON parser before this) ---
  app.use(shopifyRoutes);
  app.use(providerRoutes);
  app.use('/apps', waProxy); // App Proxy for storefront

  app.use(privacyRoutes); // GDPR webhooks
  // --------------------------------------------------------

  // JSON for our own APIs (must be before validator)
  app.use(express.json());

  // OpenAPI validator ONLY for /api/*
  const __filename = fileURLToPath(import.meta.url);
  const __dirname = path.dirname(__filename);
  const apiSpecPath = path.join(__dirname, 'openapi.yaml');
  const OPENAPI_VALIDATION = process.env.OPENAPI_VALIDATION ?? 'on';

  try {
    if (OPENAPI_VALIDATION !== 'off') {
      app.use(
        OpenApiValidator.middleware({
          apiSpec: apiSpecPath,
          validateRequests: true,
          validateResponses: false, // keep responses lenient
        })
      );
      console.log('[openapi] validator enabled');
    } else {
      console.log('[openapi] validator disabled via env');
    }
  } catch (err) {
    console.warn(
      '[openapi] validator disabled due to spec error:',
      err?.message
    );
  }

  // --- Require Shopify session token for ALL /api calls ---
  app.use('/api', requireSessionToken);

  // Contract routers (new) and any other /api routers
  app.use('/api', contractBootstrap);
  app.use('/api', contractSettings);
  app.use('/api', contractMessages);
  app.use('/api', contractAi);
  app.use('/api', contractFlows);
  app.use('/api', waButtonRoutesV1);
  app.use('/api', contractWallet);

  // Our API routers (now validated)
  app.use('/api', adminApiRouter);
  app.use('/api', apiRouter);
  app.use('/api/billing', billingRoutes);
  app.use('/api/settings', settingsRoutes);
  app.use('/api/templates', templatesRoutes);
  app.use('/api/providers', providerRoutes);
  app.use('/api/shopify', shopifyRoutes);
  app.use('/api/manual', manualRoutes);
  // --------------------------------------------------------

  // Health
  app.get('/health', (_req, res) => res.json({ ok: true }));
  app.get('/ready', (_req, res) => res.json({ ok: true }));
  app.get('/healthz', (_req, res) => res.json({ ok: true }));

  // Debug / root
  app.use('/debug', debugRouter);
  app.use(rootRouter);

  // Admin SPA proxy/static …
  const isDev = process.env.NODE_ENV !== 'production';
  const FRONTEND_DEV_PORT = process.env.FRONTEND_PORT || 5173;

  if (!isDev) {
    const distDir = path.join(__dirname, '../frontend/dist');
    const indexHtml = path.join(distDir, 'index.html');
    app.use(
      '/assets',
      express.static(path.join(distDir, 'assets'), {
        immutable: true,
        maxAge: '1y',
      })
    );
    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api') || req.path.startsWith('/webhooks'))
        return next();
      res.sendFile(indexHtml);
    });
  } else {
    const proxy = createProxyMiddleware({
      target: `http://localhost:${FRONTEND_DEV_PORT}`,
      changeOrigin: true,
      ws: true,
      pathFilter: (pathname) =>
        !(pathname.startsWith('/api') || pathname.startsWith('/webhooks')),
    });
    app.use(proxy);
  }

  // --- Global error handler (last) ---
  app.use((err, req, res, _next) => {
    const status = err?.status || 500;
    const message = err?.message || 'Internal Error';
    const details = err?.details || null;
    res.status(status).json(new ApiResponse(status, null, message, details));
  });

  return app;
}
