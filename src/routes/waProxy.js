import express from 'express';
import { prisma } from '../db/prisma.js';

const router = express.Router();

/**
 * GET /apps/wa-config
 * Returns storefront-safe WA button settings for the theme script (wa-chat.js).
 * Final path in app: app.use('/apps', router) -> /apps/wa-config
 */
router.get('/wa-config', async (req, res) => {
  try {
    const rawShop =
      (req.query.shop ||
        req.get('X-Shopify-Shop-Domain') ||
        req.get('X-Shopify-Shop-Domain'.toLowerCase()) ||
        '') + '';
    const shopDomain = rawShop.trim().toLowerCase();

    console.log('[wa-proxy] /wa-config', {
      shopParam: req.query.shop,
      headerShop: req.get('X-Shopify-Shop-Domain'),
      ua: req.get('User-Agent'),
      ref: req.get('Referer'),
      resolvedShopDomain: shopDomain,
    });

    if (!shopDomain) {
      return res.status(400).json({ ok: false, error: 'missing shop' });
    }

    // Be tolerant to how the domain is stored
    const candidates = [
      shopDomain,
      shopDomain.replace(/^https?:\/\//, ''),         // strip protocol if any
      shopDomain.endsWith('.myshopify.com')
        ? shopDomain
        : `${shopDomain}.myshopify.com`,             // add suffix if missing
    ];

    const shop = await prisma.shop.findFirst({
      where: { domain: { in: candidates } },
    });

    if (!shop) {
      console.warn('[wa-proxy] shop not found for', candidates);
      // Fail-safe empty config so theme doesn’t break
      return res.json({ ok: true, data: {} });
    }

    const s = await prisma.waButtonSettings.findUnique({
      where: { shopId: shop.id },
    });

    const data = s
      ? {
          whatsapp_phone: s.phone || '',
          label: s.label || 'Chat with us',
          size: s.size || 'md',
          position: s.position || 'right',
          accent_color: s.accentColor || '#25D366',
          theme: s.theme || 'light',
          message_template: s.prefill || '',
          include_url: !!s.includeUrl,
          chat_window: s.chatWindow !== false,
          desktop_type: s.desktopType || 'wa',  // <-- correct field name
          z_index: Number.isFinite(s.zIndex) ? s.zIndex : 9300,
          device: s.device || 'both',
          is_enabled: s.isEnabled !== false,
          icon_id: s.iconId || 'wa-icon-1',
        }
      : {};

    return res.json({ ok: true, data });
  } catch (e) {
    console.error('[wa-proxy] error', e);
    return res.json({ ok: true, data: {} });
  }
});

export default router;
