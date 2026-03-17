// src/routes/debug.js
import { Router } from 'express';
import { prisma } from '../db/prisma.js';
import shopify from '../utils/shopify.js';

const router = Router();

// /debug/session
router.get('/session', async (_req, res) => {
  try {
    const rows = await prisma.session.findMany({ take: 5, orderBy: { id: 'asc' } });
    res.json(rows);
  } catch (e) {
    res.status(500).json({ error: String(e?.message || e) });
  }
});

// /debug/messages/view?type=ACR
router.get('/messages/view', async (req, res) => {
  const qType = req.query.type ?? '';
  const where = qType ? { type: qType } : {};
  const rows = await prisma.message.findMany({ where, orderBy: { createdAt: 'desc' }, take: 100 });

  const esc = (s) =>
    String(s ?? '').replace(
      /[&<>"]/g,
      (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]
    );

  res.type('html').send(`
    <html><body style="font-family:system-ui,Segoe UI,Arial">
      <h2>Messages (${rows.length})</h2>
      <form><label>Type:
        <input name="type" value="${esc(qType)}" placeholder="checkouts/update, orders/create, OUTBOUND..." />
      </label><button>Filter</button> <a href="/debug/messages/view">Clear</a></form>
      <hr/>${rows
        .map(
          (r) => `
          <div style="margin:10px 0;padding:10px;border:1px solid #ddd;border-radius:8px">
            <div><b>${esc(r.type)}</b> — ${new Date(r.createdAt).toLocaleString()}</div>
            <div>Status: ${esc(r.status)} | To: ${esc(r.to)}</div>
            <details><summary>payload</summary><pre>${esc(JSON.stringify(r.payload, null, 2))}</pre></details>
          </div>
        `
        )
        .join('')}
    </body></html>`);
});

// /admin/debug (table view)
router.get('/admin', async (_req, res) => {
  const messages = await prisma.message.findMany({
    orderBy: { id: 'desc' },
    take: 50,
    include: { shop: true },
  });

  const rows = messages
    .map(
      (m) => `
    <tr>
      <td>${m.id}</td>
      <td>${m.shop?.domain ?? m.shopId}</td>
      <td>${m.type}</td>
      <td>${m.to ?? ''}</td>
      <td>${m.status}</td>
      <td><pre style="max-width:400px;white-space:pre-wrap;">${String(
        JSON.stringify(m.payload)
      ).substring(0, 200)}...</pre></td>
    </tr>
  `
    )
    .join('');

  res.send(`<!DOCTYPE html><html><head>
    <title>Debug Messages</title>
    <style>body{font-family:Arial;margin:20px}table{border-collapse:collapse;width:100%}
    th,td{border:1px solid #ccc;padding:8px;text-align:left}th{background:#f0f0f0}pre{font-size:12px}</style>
    <script>setTimeout(()=>location.reload(),10000)</script></head><body>
    <h1>Last ${messages.length} Messages</h1><p>Auto-refreshing every 10s…</p>
    <table><tr><th>ID</th><th>Shop</th><th>Type</th><th>To</th><th>Status</th><th>Payload</th></tr>${rows}</table>
  </body></html>`);
});

// /debug/webhooks (REST)
router.get('/webhooks', async (_req, res) => {
  try {
    const shop = await prisma.shop.findFirst();
    if (!shop) return res.status(404).json({ error: 'no shop row' });

    const session = { shop: shop.domain, accessToken: shop.accessToken };
    const client = new shopify.clients.Rest({ session });
    const resp = await client.get({ path: 'webhooks' });
    res.json(resp?.body?.webhooks ?? []);
  } catch (e) {
    console.error('/debug/webhooks error:', e);
    res.status(500).json({ error: String(e) });
  }
});

// /debug/shops
router.get('/shops', async (_req, res) => {
  const shops = await prisma.shop.findMany({ orderBy: { installedAt: 'desc' }, take: 50 });
  res.json(shops);
});

export default router;
