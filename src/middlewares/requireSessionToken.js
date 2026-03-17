// src/middlewares/requireSessionToken.js
import jwt from 'jsonwebtoken';
import { prisma } from '../db/prisma.js';
import ApiResponse from '../utils/ApiResponse.js';

/**
 * Validates Shopify session token: Authorization: Bearer <JWT>
 * On success, sets req.shop = { id, domain } and req.session.shopId.
 */
export default async function requireSessionToken(req, res, next) {
  try {
    const hdr = req.get('Authorization') || '';
    const m = /^Bearer\s+(.+)$/.exec(hdr);
    if (!m) return res.status(401).json(new ApiResponse(401, null, 'Unauthorized'));

    const token = m[1];
    const secret = process.env.SHOPIFY_API_SECRET;
    const payload = jwt.verify(token, secret, { algorithms: ['HS256'] });

    // Shopify includes dest like "https://{shop}.myshopify.com"
    const dest = payload.dest || payload.iss || '';
    const domain = String(dest).replace(/^https?:\/\//, '').replace(/\/$/, '');

    if (!domain) return res.status(401).json(new ApiResponse(401, null, 'Invalid token'));

    const shop = await prisma.shop.findUnique({ where: { domain } });
    if (!shop) return res.status(401).json(new ApiResponse(401, null, 'Shop not found'));

    req.shop = { id: shop.id, domain: shop.domain };
    req.session = req.session || {};
    req.session.shopId = shop.id;
    req.session.shopDomain = shop.domain;

    return next();
  } catch (e) {
    return res.status(401).json(new ApiResponse(401, null, 'Unauthorized', { reason: e?.message }));
  }
}
