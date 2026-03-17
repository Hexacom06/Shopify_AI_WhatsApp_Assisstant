// src/routes/contract/waButtonRoutesV1.js
import express, { Router } from 'express';
import requireSessionToken from '../../middlewares/requireSessionToken.js';
import resolveShop from '../../middlewares/resolveShop.js';
import { prisma } from '../../db/prisma.js';
import { loadShopByReq, getAppEmbedStatus } from '../../services/shopifyData.js';


const router = Router();
router.use(express.json()); // for parsing application/json

// Rescue middleware: turn string / char-indexed bodies back into JSON
router.use((req, _res, next) => {
  // Only try to rescue when the client intended JSON
  if (!req.is('application/json')) return next();

  try {
    // Case A: body is a Buffer or string => parse
    if (Buffer.isBuffer(req.body)) {
      req.body = JSON.parse(req.body.toString('utf8'));
      return next();
    }
    if (typeof req.body === 'string') {
      req.body = JSON.parse(req.body);
      return next();
    }

    // Case B: body looks like { "0": "{", "1": "\"", ... } => rebuild string then parse
    if (
      req.body &&
      typeof req.body === 'object' &&
      Object.keys(req.body).length &&
      Object.keys(req.body).every((k) => /^\d+$/.test(k)) &&
      Object.values(req.body).every(
        (v) => typeof v === 'string' && v.length === 1
      )
    ) {
      const raw = Object.keys(req.body)
        .sort((a, b) => Number(a) - Number(b))
        .map((k) => req.body[k])
        .join('');
      req.body = JSON.parse(raw);
    }
  } catch {
    // leave req.body as-is; handler will validate and reply 400 if needed
  }
  next();
});

// Helpers
const pickDefined = (obj) =>
  Object.fromEntries(Object.entries(obj).filter(([, v]) => v !== undefined));

const isNonEmptyString = (v) => typeof v === 'string' && v.trim().length > 0;

// GET /api/wa-button  -> load current settings
router.get('/wa-button', requireSessionToken, resolveShop, async (req, res) => {
  try {
    const s = await prisma.waButtonSettings.findUnique({
      where: { shopId: req.shop.id },
    });
    console.log(s);
    // server-side defaults (safe)
    // const data = {
    //   phone: s?.phone || '',
    //   label: s?.label || 'Chat with us',
    //   size: s?.size || 'md',
    //   position: s?.position || 'right',
    //   accentColor: s?.accentColor || '#25D366',
    //   theme: s?.theme || 'light',
    //   prefill: s?.prefill ?? '',
    //   includeUrl: !!s?.includeUrl,
    //   chatWindow: !!s?.chatWindow,
    //   zIndex: Number.isFinite(s?.zIndex) ? s.zIndex : 9300,
    // };

    return res.json({ ok: true, s });
  } catch (e) {
    console.error('[wa-button:GET]', e);
    return res
      .status(500)
      .json({ ok: false, error: 'Failed to load settings' });
  }
});
/**
 * POST /api/wa-button/settings
 * Upsert & echo back the saved row.
 */
router.put('/wa-button/settings', requireSessionToken, resolveShop, async (req, res) => {
  try {
    const shop = req.shop;
    if (!shop?.id) return res.status(400).json({ error: 'shop not found' });

    const body = req.body || {};

    const saved = await prisma.waButtonSettings.upsert({
      where: { shopId: shop.id },
      update: {
        phone:       (body.phone || '').trim(),
        label:       body.label || 'Chat with us',
        size:        body.size || 'md',
        position:    body.position || 'right',
        accentColor: body.accentColor || '#25D366',
        theme:       body.theme || 'light',
        prefill:     body.prefill ?? '',
        includeUrl:  !!body.includeUrl,
        chatWindow:  body.chatWindow !== false,
        zIndex:      Number.isFinite(body.zIndex) ? Number(body.zIndex) : 9300,
        desktopType: body.desktopType || 'wa',
        device:      body.device || 'both',
        // NEW 👇
        isEnabled:   body.isEnabled !== false,
        iconId:      body.iconId || null,
      },
      create: {
        shopId:      shop.id,
        phone:       (body.phone || '').trim(),
        label:       body.label || 'Chat with us',
        size:        body.size || 'md',
        position:    body.position || 'right',
        accentColor: body.accentColor || '#25D366',
        theme:       body.theme || 'light',
        prefill:     body.prefill ?? '',
        includeUrl:  !!body.includeUrl,
        chatWindow:  body.chatWindow !== false,
        zIndex:      Number.isFinite(body.zIndex) ? Number(body.zIndex) : 9300,
        desktopType: body.desktopType || 'wa',
        device:      body.device || 'both',
        // NEW 👇
        isEnabled:   body.isEnabled !== false,
        iconId:      body.iconId || null,
      },
    });

    return res.json({ settings: saved });
  } catch (e) {
    console.error('[wa-button:PUT]', e);
    return res.status(500).json({ error: 'failed' });
  }
});

// GET /wa-embed/status  -> { enabled: boolean, themeId: number }
// CHANGE THESE two to match your extension
// GET /api/wa-button/embed-status  -> { enabled: boolean, themeId: number|null }
router.get('/wa-button/embed-status', async (req, res) => {
  try {
    const shop = await loadShopByReq(req); // pulls domain + accessToken from DB
    if (!shop) return res.json({ enabled: false, themeId: null });

    const out = await getAppEmbedStatus(shop);
    console.log('Embed status for', shop.domain, out);
    return res.json(out);
  } catch (e) {
    console.error('[wa-embed:status]', e);
    return res.json({ enabled: false, themeId: null });
  }
});


// Note: PUT is more correct than POST here, but keeping POST for backward compatibility
// PUT /api/wa-button  -> save settings
// router.put('/wa-button', requireSessionToken, resolveShop, async (req, res) => {
//   try {
//     const shopId = req.shop.id;

//     // Body is guaranteed parsed by the rescue middleware above
//     const {
//       phone,
//       label,
//       size,
//       position,
//       accentColor,
//       theme,
//       prefill,
//       includeUrl,
//       chatWindow,
//       zIndex,
//     } = req.body || {};

//     // Look up existing record
//     const existing = await prisma.waButtonSettings.findUnique({
//       where: { shopId: req.shop.id },
//     });

//     // Only require phone on first create
//     const isNonEmptyString = (v) =>
//       typeof v === 'string' && v.trim().length > 0;
//     if (!existing && !isNonEmptyString(phone)) {
//       return res.status(400).json({ ok: false, error: 'Phone is required' });
//     }

//     // Normalize defined fields only
//     const norm = {
//       phone: phone === undefined ? undefined : String(phone).trim(),
//       label: label === undefined ? undefined : String(label),
//       size: size === undefined ? undefined : String(size),
//       position: position === undefined ? undefined : String(position),
//       accentColor: accentColor === undefined ? undefined : String(accentColor),
//       theme: theme === undefined ? undefined : String(theme),
//       prefill: prefill === undefined ? undefined : String(prefill),
//       includeUrl: includeUrl === undefined ? undefined : !!includeUrl,
//       chatWindow: chatWindow === undefined ? undefined : !!chatWindow,
//       zIndex:
//         zIndex === undefined
//           ? undefined
//           : Number.isFinite(Number(zIndex))
//             ? Number(zIndex)
//             : undefined,
//     };

//     const updateData = Object.fromEntries(
//       Object.entries(norm).filter(([, v]) => v !== undefined)
//     );

//     // IMPORTANT: on CREATE, Prisma requires non-nullable booleans.
//     // Provide safe defaults for missing booleans and other fields.
//     const createData = {
//       shopId: req.shop.id,
//       phone: String(phone || ''), // required on first create
//       label: norm.label ?? 'Chat with us',
//       size: norm.size ?? 'md',
//       position: norm.position ?? 'right',
//       accentColor: norm.accentColor ?? '#25D366',
//       theme: norm.theme ?? 'light',
//       prefill: norm.prefill ?? '',
//       includeUrl: norm.includeUrl ?? false, // <- provide default
//       chatWindow: norm.chatWindow ?? true, // <- provide default (if model non-null)
//       zIndex: norm.zIndex ?? 9300,
//     };

//     const saved = await prisma.waButtonSettings.upsert({
//       where: { shopId: req.shop.id },
//       update: updateData,
//       create: createData,
//     });

//     // Return unified shape the admin expects
//     const data = {
//       phone: saved.phone,
//       label: saved.label || 'Chat with us',
//       size: saved.size || 'md',
//       position: saved.position || 'right',
//       accentColor: saved.accentColor || '#25D366',
//       theme: saved.theme || 'light',
//       prefill: saved.prefill ?? '',
//       includeUrl: !!saved.includeUrl,
//       chatWindow: !!saved.chatWindow,
//       zIndex: Number.isFinite(saved.zIndex) ? saved.zIndex : 9300,
//     };

//     return res.json({ ok: true, data });
//   } catch (e) {
//     console.error('[wa-button:PUT]', e);
//     return res
//       .status(500)
//       .json({ ok: false, error: 'Failed to save settings' });
//   }
// });

// Optional: preview endpoint (if your UI uses it)
router.post(
  '/wa-button/preview',
  requireSessionToken,
  resolveShop,
  async (req, res) => {
    try {
      const { phone, prefill } = req.body || {};
      if (!isNonEmptyString(phone))
        return res.status(400).json({ ok: false, error: 'Phone is required' });
      const text = String(prefill || '').slice(0, 1024);
      const url = `https://wa.me/${encodeURIComponent(phone)}?text=${encodeURIComponent(text)}`;
      return res.json({ ok: true, data: { url } });
    } catch (e) {
      console.error('[wa-button:PREVIEW]', e);
      return res
        .status(500)
        .json({ ok: false, error: 'Failed to build preview' });
    }
  }
);

export default router;
