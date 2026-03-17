# DOCS.md

## 1) Repo Map

- Root
  - `index.js` — Server bootstrap: readiness checks, creates app, starts workers, listens.
  - `shopify.app.toml` — Shopify app config (keys, scopes).
  - `docker-compose.yml` — Infra services (DB/Redis) for local dev.
  - `prisma/` — Database schema and migrations.
  - `extensions/wa-chat-button/` — Storefront app extension (embed block + assets).

- src
  - server
    - `createApp.js` — Express app factory: middleware order, validator, routers, static/proxy, error handler.
    - `openapi.yaml` — Minimal OpenAPI 3.1 spec used by express-openapi-validator.
  - routes
    - `root.js` — App root and OAuth exit-iframe helper.
    - `shopifyRoutes.js` — OAuth begin/callback, webhooks receiver, uninstall cleanup.
    - `templatesRoutes.js` — GET/PUT `/api/templates/:type` (order|acr) with JSON coercion and short-type validation.
    - `manualRoutes.js` — Manual messaging lists: `/api/manual/orders`, `/api/manual/abandoned`.
    - `waButtonRoutes.js` — Admin WA button settings: `/api/wa-button/settings` GET/POST.
    - `waSettings.js` — Admin storefront WA settings: `/api/wa/settings` GET/PUT.
    - `gupshupRoutes.js` — Partner onboarding + send endpoints under `/api/gupshup`.
    - `gupshupCallback.js`, `gupshupWebhook.js` — Callback + webhook plumbing.
    - `settingsRoutes.js` — Normalized shop settings under `/api/settings`.
    - `adminApi.js` — Misc admin endpoints (stats, messages, ACR config, test-message, etc.).
    - `api/index.js` — Legacy/aux API mount (`/api/settings`, `/api/metrics`).
    - `privacyRoutes.js` — GDPR privacy webhooks (raw-body HMAC verified).
    - `waProxy.js` — Storefront app proxy under `/apps/wa-config`.
    - `providerRoutes.js` — Provider webhooks (`/webhook/provider/*` form-urlencoded).
  - controllers
    - `templateController.js` — Maps short type (order|acr) to DB name (ORDER_DEFAULT|ACR_DEFAULT), upsert and get template with defaults and placeholder normalization.
    - `manualController.js` — Lists orders/abandoned checkouts using Shopify data service with filters; shapes totals into minor units + currency.
  - middlewares
    - `requireSessionToken.js` — Verifies Shopify App Bridge session token (HS256, SHOPIFY_API_SECRET), sets `req.shop` and session fields.
    - `resolveShop.js` — Resolves `req.session.shopId`/domain from token, query, or header; sets session/shop context.
    - `billingGuard.js`, `auth.js` — Additional guards (not central to manual/templates flows).
  - services
    - `shopifyData.js` — REST client and mappers: fetch last 60 days orders/abandoned; emits `amountMinor`, `currency`, placeholders.
    - `templating.js`, `policy*.js`, `whatsapp.js` — Ancillary services.
  - utils
    - `shopify.js` — Shopify SDK and webhook registration helpers.
    - `ApiResponse.js` — Consistent API response wrapper (some routes use raw JSON).
  - providers
    - `gupshup.js` — Onboarding helpers and senders; returns normalized responses.
  - webhooks
    - `handlers/*.js`, `provider/*.js` — Shopify+provider webhook logic.
  - queues
    - `connection.js`, `workers/*.js` — BullMQ queues for ACR/COD jobs.
  - db
    - `prisma.js` — Prisma client.

- frontend
  - `src/App.jsx` — Polaris + App Bridge shell; sets token resolver and shop domain for HTTP client.
  - utils
    - `http.ts` — Fetch wrapper; prefixes `/api`, injects App Bridge token, sets shop header.
    - `compileMessage.ts` — Template placeholder replacement + money formatting.
    - `placeholderDocs.ts` — Placeholder catalogue + `PLACEHOLDER_KEYS`.
  - api
    - `client.ts` — Driver switch (`real` or `mock`).
    - `drivers/real.ts` — Calls backend routes for settings, campaigns, flows, manual, templates, etc.
    - `drivers/mock.ts` — LocalStorage-backed mocks; short-type templates driver.
  - hooks
    - `useTemplate.ts` — Short-type (`order|acr`) template fetch/save with placeholder normalization.
    - `useManualMessages.ts` — Lists candidates from `/api/manual/*`, compiles message, builds WA URL, logs send.
    - Additional: `useWhatsAppButton.ts`, `useSettings.ts`, `useCampaigns.ts`, etc.
  - components/manual-messages
    - `TemplateEditorModal.tsx` — Edits templates; saves via short-type PUT, disables while saving, toast on success/failure.
    - `ManualMessages.tsx` (page) — Tabs (ACR/Orders), filters, table, pagination.

## 2) Runtime Overview

- Boot flow
  - `index.js` runs DB/Redis/session storage readiness, then `createApp()`, starts workers, listens on `PORT`.
  - Prisma sanity check (`SELECT 1`) logs DB health.

- Middleware order (high level)
  - trust proxy
  - `cookieParser()`
  - CSP header based on `shop` param/header (allows admin + shop host as frame-ancestors)
  - RAW/webhook zone BEFORE JSON:
    - `shopifyRoutes` (OAuth + webhooks)
    - `providerRoutes` (form-urlencoded webhooks)
    - `app.use('/apps', waProxy)` for storefront app proxy
    - `privacyRoutes` (raw-body HMAC routes)
  - `express.json()` for your APIs
  - Gupshup callback/webhook (no auth)
  - `app.use('/api/gupshup', requireSessionToken, gupshupRoutes)`
  - OpenAPI validator (on/off by `OPENAPI_VALIDATION`) for `/api/*` only
  - `app.use('/api', requireSessionToken)` — global guard for all following `/api` routes
  - Contract/feature routers under `/api`: bootstrap, settings, messages, AI, flows, wa-button v1, wallet
  - App routers under `/api`: `adminApi`, `api/index`, `billingRoutes`, `settingsRoutes`, `templatesRoutes`, `providerRoutes`, `shopifyRoutes`, `manualRoutes`, `waButtonRoutes`, `waSettings`, `miscRoutes`
  - Health endpoints: `/health`, `/ready`, `/healthz`
  - `/debug`, root router, and SPA static/proxy (Vite dev proxy in dev; static in prod)
  - Final error handler returns `ApiResponse`-shaped errors

- App Bridge auth via `requireSessionToken`
  - Frontend `App.jsx` calls `setTokenResolver(() => getSessionToken(app))`.
  - `http.ts` attaches `Authorization: Bearer <token>` for `/api` calls (auto-retries once on 401).
  - `requireSessionToken` verifies JWT with `SHOPIFY_API_SECRET`, extracts shop domain from `dest/iss`, finds shop row, and sets:
    - `req.shop = { id, domain }`, `req.session.shopId`, `req.session.shopDomain`.

## 3) API Contract (backend)

Legend:
- Auth: [Token] means protected by `requireSessionToken` (globally under `/api`).
- Shop: [Shop] means `resolveShop` used or `req.shop/session.shopId` required.

- /apps (storefront)
  - GET `/apps/wa-config`
    - Auth: none; Shop: via `?shop` or header
    - Resp: `{ ok: true, data: { whatsapp_phone, label, size, position, accent_color, theme, message_template, include_url, chat_window, desktop_type, z_index, device } }`

- Manual Messaging
  - GET `/api/manual/abandoned` [Token][Shop]
    - Query: `limit? (default 100)`, `q?`, `total_min?`, `marketing?=Subscribed|Unsubscribed`, `recovery?=Recovered|Unrecovered`, `date_start?`, `date_end?`
    - Resp: `{ items: [...], nextCursor: null }`
  - GET `/api/manual/orders` [Token][Shop]
    - Query: `limit?`, `q?`, `total_min?`, `marketing?`, `date_start?`, `date_end?`
    - Resp: `{ items: [...], nextCursor: null }`
  - Note: Frontend calls POST `/api/manual/log-send` but no route currently exists. See Known Issues.

- Templates
  - Path base: `/api/templates/{type}` where `type ∈ {order, acr}`
  - GET `/api/templates/{type}` [Token][Shop]
    - Resp: `{ statusCode: 200, data: { content: string, placeholders: string[] } }` (defaults when absent)
  - PUT `/api/templates/{type}` [Token][Shop]
    - Body: `{ content: string, placeholders?: string[] }`
    - Upserts by `(shopId, name)` where `name` = `ORDER_DEFAULT` or `ACR_DEFAULT`
    - Resp: `{ statusCode: 200, data: { content, placeholders } }`

- WhatsApp Button (admin)
  - GET `/api/wa-button/settings` [Token][Shop]
    - Resp: saved settings row or `{}`; shape keys: phone, label, size, position, accentColor, theme, prefill, includeUrl, chatWindow, zIndex
  - POST `/api/wa-button/settings` [Token][Shop]
    - Body: fields above; coerces types/defaults; upsert by `shopId`
    - Resp: `{ ok: true, settings }`

- Storefront WA Settings (admin)
  - GET `/api/wa/settings` [Token][Shop]
    - Resp: `{ ok: true, data: storefrontSettingsRow || {} }`
  - PUT `/api/wa/settings` [Token][Shop]
    - Body: `{ whatsapp_phone, label, size, position, accent_color, theme, message_template, include_url, chat_window, desktop_type, z_index, device }`
    - Resp: `{ ok: true, data }`

- Gupshup
  - Mounted under `/api/gupshup` with [Token]
  - GET `/api/gupshup/account` [Token] → `{ status: 'DISCONNECTED'|'PENDING'|'CONNECTED'|... }` (hides secrets)
  - POST `/api/gupshup/psp/initiate` [Token] → `{ onboardingId, popupUrl }`
  - GET `/api/gupshup/psp/status?onboardingId=...` [Token] → `{ state, details }` (CONNECTS and persists creds on completed)
  - DELETE `/api/gupshup/account` [Token] → `{ ok: true }`
  - POST `/api/gupshup/send/template` [Token] → sends template message through provider
  - POST `/api/gupshup/send/session` [Token] → sends session message

- App Settings (normalized)
  - GET `/api/settings` [Token][Shop] → `{ shopId, domain, settings: { tz, plan, acr:{...}, cod:{...}, quietHours:{...}, raw:{} } }`
  - PUT `/api/settings` [Token][Shop] → Partial updates (timezone/acr/cod/quietHours/raw), returns `{ ok: true, shopId }`

- Legacy/auxiliary under `/api` (selected)
  - GET `/api/stats` → `{ revenue, orders, messages, queued }`
  - GET `/api/messages?limit=` → recent message rows
  - GET `/api/acr/config` → `{ enabled, delay }`; POST `/api/acr/config` saves
  - GET `/api/settings/acr` → alias of ACR config; POST saves
  - POST `/api/test-message` → sends a test message via provider
  - [Bug] GET `/api/context/by-phone/:phone` is declared as `'/api/context/...` inside `adminApi.js` and the router is mounted at `/api`, resulting in an effective path `/api/api/context/...` (see Known Issues).

- Health and misc
  - GET `/health`, `/ready`, `/healthz` → `{ ok: true }`
  - Webhooks: `/webhook/shopify` (raw), `/webhook/provider`, `/webhook/provider/status`

## 4) Frontend Data Flow

- Hooks → Endpoints
  - `useManualMessages`:
    - Lists via `api.manualMessages.list` → `/api/manual/orders` or `/api/manual/abandoned`
    - Logs send via `api.manualMessages.logSend` → `/api/manual/log-send` (missing on server; see Known Issues)
  - `useTemplate(type: 'order'|'acr')`:
    - GET/PUT via `api.templates.get/put` → `/api/templates/{order|acr}`
    - Normalizes placeholders both ways
  - `useWhatsAppButton`
    - `api.waButton.get/put` → `/api/wa-button/settings`
  - Other hooks (`useSettings`, `useCampaigns`, `useFlows`, `useWallet`, `useAIOverview`, etc.) hit their respective `/api/*` routes defined in `drivers/real.ts`.

- Key Components
  - `frontend/src/new-pages/ManualMessages.tsx`
    - Props: none (page). Internal state: tab (acr|orders), filters, channel; renders `ControlsBar`, `MessagesTable`, and opens `TemplateEditorModal`.
  - `frontend/src/components/manual-messages/TemplateEditorModal.tsx`
    - Props: `{ open, onClose, title, template, onSave, defaultTemplate }`
    - Behavior: On open, loads template via `useTemplate`; Save calls `api.templates.put(apiType, { content, placeholders: PLACEHOLDER_KEYS })`; disables button while saving; shows toast; closes on success.

## 5) Config

- Backend
  - `PORT` — HTTP port (default 3000).
  - `HOST` — Public app host (used to construct OAuth redirects/callbacks).
  - `DATABASE_URL` — Prisma database connection.
  - `REDIS_URL` — BullMQ queues (if applicable in readiness/workers).
  - `SHOPIFY_API_SECRET` — HMAC for session token verification (HS256).
  - `OPENAPI_VALIDATION` — `on|off` (default `on`); turns validator on for `/api`.
  - Optional:
    - `SHOP_PRIMARY_DOMAIN` — Fallback domain used to compose `orderStatusUrl`.
    - `ACR_DELAY_MS` / `ACR_DELAY_MIN` — Defaults for ACR config.
    - Provider creds for Gupshup onboarding if applicable.

- Frontend (Vite)
  - `VITE_SHOPIFY_API_KEY` — App Bridge API key.
  - `VITE_API_DRIVER` — `real|mock` (chooses `frontend/src/api/drivers/*`).

## 6) Known Issues / TODOs

- Manual log endpoint missing
  - Frontend calls `POST /api/manual/log-send`, but `src/routes/manualRoutes.js` does not define it. Add this route to avoid client errors and to capture send analytics.

- Admin API duplicate prefix
  - `adminApi.js` defines `router.get('/api/context/by-phone/:phone', ...)` while mounted at `/api`, producing `/api/api/context/...`. Change to `router.get('/context/by-phone/:phone', ...)`.

- OpenAPI spec drift (now corrected)
  - A previous large spec was inconsistent. Current `src/server/openapi.yaml` is a concise 3.1.0 spec used by the validator and includes only endpoints used by the UI. If you expand routes, update the spec accordingly.

- Token injection in `http.ts`
  - The resolver references appear inconsistent (`tokenResolver` vs `_tokenResolver` in comments). Verify the resolver in `http.ts` actually calls the function set by `setTokenResolver()` to avoid missing Authorization headers.

- Redundant JSON parsing
  - `templatesRoutes.js` adds its own `express.json()` and raw-body coercion; `createApp` also uses `express.json()`. Redundancy is harmless but could be simplified.

- Mixed response shapes
  - Some routes use `{ ok: true }`, others use an `ApiResponse` wrapper, and templates use `{ statusCode, data }`. Consider unifying responses for consistency.

- Double auth/app routing
  - `gupshupRoutes` is mounted as `/api/gupshup` with `requireSessionToken`, but `/api` already enforces `requireSessionToken`. This is redundant but harmless.

---

This map and contract should let you navigate the codebase, understand the runtime wiring, and trace frontend calls to their backend handlers quickly.

