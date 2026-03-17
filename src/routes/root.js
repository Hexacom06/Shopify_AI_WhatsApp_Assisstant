// src/routes/root.js
import { Router } from 'express';
import shopify from '../utils/shopify.js';

const router = Router();

function hostToShop(hostParam) {
  if (!hostParam) return null;
  try {
    const raw = Buffer.from(hostParam, 'base64').toString('utf8'); // shop.myshopify.com/admin
    return raw.split('/')[0] || null;
  } catch {
    return null;
  }
}

// App root → ensure session or start OAuth
router.get('/', async (req, res) => {
  const shop = hostToShop(req.query.host);
  if (!shop) return res.status(400).send('Missing host');

  const hasSession = await shopify.sessionStorage
    ?.findSessionsByShop?.(shop)
    .then((s) => (s || []).length > 0)
    .catch(() => false);

  if (!hasSession) {
    return res.redirect(`/auth/exit-iframe?shop=${encodeURIComponent(shop)}`);
  }
  return res.redirect(`/admin?host=${encodeURIComponent(req.query.host)}`);
});

// Exit-iframe helper
router.get('/auth/shopify/exit-iframe', (req, res) => {
  let shop = '';
  try {
    const ref = new URL(req.headers.referer || '');
    shop = ref.searchParams.get('shop') || '';
  } catch {}
  const host = process.env.HOST || '';
  res.type('html').send(`
    <script>
      window.top.location.href = '${host}/auth/shopify?shop=${encodeURIComponent(shop)}';
    </script>
  `);
});

export default router;
