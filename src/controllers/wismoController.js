import shopify from '../utils/shopify.js';
import { prisma } from '../db/prisma.js';

export const getWismo = async (req, res) => {
  try {
    const { shop, orderName } = req.query; // orderName like "#1006" or "1006"
    if (!shop || !orderName)
      return res.status(400).json({ error: 'shop and orderName are required' });

    // Load offline token
    const shopRow = await prisma.shop.findUnique({ where: { domain: shop } });
    if (!shopRow?.accessToken)
      return res.status(404).json({ error: 'shop not found' });

    const client = new shopify.clients.Rest({
      session: { shop, accessToken: shopRow.accessToken },
    });

    // Find order by name
    const orders = await client.get({
      path: 'orders',
      query: { name: orderName.toString().replace(/^#/, '') },
    });
    const order = orders?.body?.orders?.[0];
    if (!order) return res.status(404).json({ error: 'order not found' });

    // Build status
    const f = (order.fulfillments || [])[0];
    const tracking =
      f?.tracking_url || f?.tracking_urls?.[0] || order?.order_status_url;
    const carrier = f?.tracking_company;
    const number = f?.tracking_number;
    const status =
      f?.shipment_status || (order.fulfillment_status ?? 'unfulfilled');

    res.json({
      orderName: order.name,
      financialStatus: order.financial_status,
      fulfillmentStatus: order.fulfillment_status,
      shipmentStatus: status,
      trackingUrl: tracking,
      carrier,
      trackingNumber: number,
      lastUpdate: order.updated_at,
    });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
};
