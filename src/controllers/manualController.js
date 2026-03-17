// manualController.js
import prisma from '../db/prisma.js';
import { fetchOrdersLast60d, fetchAbandonedCheckoutsLast60d, loadShopByReq } from '../services/shopifyData.js';

// Helpers
function parseMoneyMajorToMinor(v) {
  if (!v && v !== 0) return null;
  const n = Number(String(v).replace(/[^\d.]/g, ''));
  if (Number.isNaN(n)) return null;
  return Math.round(n * 100); // major → minor units
}

function withinDateRange(d, startIso, endIso) {
  if (!d) return true;
  const t = new Date(d).getTime();
  if (startIso && t < new Date(startIso).getTime()) return false;
  if (endIso && t > new Date(endIso).getTime()) return false;
  return true;
}

function applyCommonFilters(rows, {
  total_min, marketing, date_start, date_end,
}) {
  const minMinor = parseMoneyMajorToMinor(total_min);

  return rows.filter(row => {
    // total price floor
    if (minMinor != null && typeof row.amountMinor === 'number' && row.amountMinor < minMinor) {
      return false;
    }

    // accepted marketing
    if (marketing === 'Subscribed' && String(row.acceptedMarketing || row.customerAcceptsMarketing || '').toLowerCase() !== 'yes') {
      return false;
    }
    if (marketing === 'Unsubscribed' && String(row.acceptedMarketing || row.customerAcceptsMarketing || '').toLowerCase() !== 'no') {
      return false;
    }

    // created at range
    if (!withinDateRange(row.createdAt, date_start, date_end)) {
      return false;
    }

    return true;
  });
}

export async function listOrders(req, res) {
  try {
    const shop = await loadShopByReq(req);
    if (!shop) return res.status(401).json({ statusCode: 401, message: 'Shop not resolved' });

    const {
      limit = '100',
      total_min,
      marketing,          // 'Subscribed' | 'Unsubscribed'
      date_start,
      date_end,
    } = req.query || {};

    const data = await fetchOrdersLast60d(shop);

    let rows = (data.items || []).map(o => ({
      ...o, // expects amountMinor, currency, createdAt, phone, customerName, orderId/orderName
      type: 'order',
      note: `Order #${o.orderName || o.orderId || ''}`.trim(),
    }));

    rows = applyCommonFilters(rows, { total_min, marketing, date_start, date_end });

    res.json({
      items: rows.slice(0, Number(limit) || 100),
      nextCursor: null,
    });
  } catch (err) {
    console.error('[manual.orders]', err);
    res.status(500).json({ statusCode: 500, message: 'Failed to list orders' });
  }
}

export async function listAbandoned(req, res) {
  try {
    const shop = await loadShopByReq(req);
    if (!shop) return res.status(401).json({ statusCode: 401, message: 'Shop not resolved' });

    const {
      limit = '100',
      total_min,
      marketing,           // 'Subscribed' | 'Unsubscribed'
      recovery,            // 'Recovered' | 'Unrecovered'
      date_start,
      date_end,
    } = req.query || {};

    const data = await fetchAbandonedCheckoutsLast60d(shop);

    let rows = (data.items || []).map(a => ({
      ...a, // expects amountMinor, currency, createdAt, phone, customerName, status, abandonedCheckoutUrl
      type: 'abandoned',
      note: 'Abandoned checkout',
    }));

    // ACR-specific: recovered vs unrecovered
    if (recovery === 'Recovered')   rows = rows.filter(r => String(r.status || '').toLowerCase() === 'recovered');
    if (recovery === 'Unrecovered') rows = rows.filter(r => String(r.status || '').toLowerCase() !== 'recovered');

    rows = applyCommonFilters(rows, { total_min, marketing, date_start, date_end });

    res.json({
      items: rows.slice(0, Number(limit) || 100),
      nextCursor: null,
    });
  } catch (err) {
    console.error('[manual.abandoned]', err);
    res.status(500).json({ statusCode: 500, message: 'Failed to list abandoned checkouts' });
  }
}
