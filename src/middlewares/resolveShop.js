// src/middlewares/resolveShop.js
import prisma from '../db/prisma.js';

// tiny helper: normalize domains (strip protocol, lower-case)
function normShopDomain(v) {
  if (!v) return null;
  try {
    const s = String(v).trim().toLowerCase();
    if (s.startsWith('https://') || s.startsWith('http://')) {
      const u = new URL(s);
      return u.hostname;
    }
    return s;
  } catch {
    return null;
  }
}

/**
 * Resolve the current Shop and attach to req.shop
 * Priority:
 *   1) x-shopify-shop-domain header (sent by App Bridge HTTP requests)
 *   2) req.query.shop (fallback)
 *   3) req.session.shopDomain / req.session.shopId (legacy/session)
 */
export async function resolveShop(req, res, next) {
  try {
    const fromHeader = normShopDomain(req.headers['x-shopify-shop-domain']);
    const fromQuery = normShopDomain(req.query?.shop);
    const fromSessD = normShopDomain(req.session?.shopDomain);
    const fromSessId = req.session?.shopId || null;

    let shop = null;

    // 1) header
    if (!shop && fromHeader) {
      shop = await prisma.shop.findFirst({ where: { domain: fromHeader } });
    }
    // 2) query
    if (!shop && fromQuery) {
      shop = await prisma.shop.findFirst({ where: { domain: fromQuery } });
    }
    // 3) session by id
    if (!shop && fromSessId) {
      shop = await prisma.shop.findUnique({ where: { id: fromSessId } });
    }
    // 3b) session by domain
    if (!shop && fromSessD) {
      shop = await prisma.shop.findFirst({ where: { domain: fromSessD } });
    }

    if (!shop) {
      console.warn('[resolveShop] could not resolve shop', {
        hdr: fromHeader,
        qry: fromQuery,
        sessD: fromSessD,
        sessId: fromSessId,
      });
      return res
        .status(401)
        .json({ statusCode: 401, message: 'Shop not resolved' });
    }

    if (!shop.accessToken) {
      console.warn('[resolveShop] shop has no accessToken', {
        id: shop.id,
        domain: shop.domain,
      });
      return res
        .status(403)
        .json({ statusCode: 403, message: 'Shop missing access token' });
    }

    // attach and continue
    req.shop = shop;
    req.session = req.session || {};
    req.session.shopId = shop.id;
    req.session.shopDomain = shop.domain;

    if (req.shop) {
      console.log('[resolveShop] using shop', {
        id: req.shop.id,
        domain: req.shop.domain,
        // log what we believe we need vs what we might have stored (if you store it)
        requiredScopes: process.env.SHOPIFY_SCOPES,
        // if you have a 'scopes' column in Shop, log it; if not, omit this
        grantedScopes: req.shop.scopes || '(unknown)',
      });
    }

    return next();
  } catch (err) {
    console.error('[resolveShop] error', err);
    return res
      .status(500)
      .json({ statusCode: 500, message: 'Failed to resolve shop' });
  }
}

export default resolveShop;

// // src/middlewares/resolveShop.js
// // Resolves the calling shop for embedded-admin API requests.
// //
// // Supports both:
// //  - Existing cookie session (req.session.shopId)
// //  - Shopify App Bridge session token (Authorization: Bearer <JWT>)
// //      -> signed with SHOPIFY_API_SECRET using HS256
// //
// // Sets:
// //   req.session.shopId
// //   req.session.shopDomain
// //
// // Sends 401 if unauthenticated.

// import jwt from 'jsonwebtoken';
// import { prisma } from '../db/prisma.js';

// const SECRET = process.env.SHOPIFY_API_SECRET || process.env.SHOPIFY_API_SECRET_KEY || '';

// function extractBearer(req) {
//   const h = req.get('Authorization') || req.get('authorization') || '';
//   const m = h.match(/^Bearer\s+(.+)$/i);
//   return m ? m[1] : null;
// }

// function getDomainFromTokenClaims(claims) {
//   // Session token claims typically include:
//   //  - dest: "https://{shop-domain}/admin"
//   //  - iss:  "https://{shop-domain}/admin"
//   // Prefer 'dest'
//   const url = claims?.dest || claims?.iss || '';
//   try {
//     const u = new URL(url);
//     return u.hostname; // "{shop}.myshopify.com"
//   } catch {
//     return '';
//   }
// }

// export async function resolveShop(req, res, next) {
//   try {
//     // 1) If you already have a session, use it
//     if (req.session?.shopId) {
//       // Optionally hydrate shopDomain for convenience
//       if (!req.session.shopDomain) {
//         const shop = await prisma?.shop?.findUnique({ where: { id: req.session.shopId } });
//         if (shop) req.session.shopDomain = shop.domain;
//       }
//       return next();
//     }

//     // 2) Try to authenticate via Shopify session token (embedded admin)
//     const token = extractBearer(req);
//     if (token && SECRET) {
//       let claims;
//       try {
//         // App Bridge session tokens use HS256 with your app secret
//         claims = jwt.verify(token, SECRET, { algorithms: ['HS256'] });
//       } catch (err) {
//         // Invalid token
//         return res.status(401).json({ error: 'Invalid session token' });
//       }

//       const shopDomain = getDomainFromTokenClaims(claims);
//       if (!shopDomain) {
//         return res.status(401).json({ error: 'Missing shop domain in token' });
//       }

//       const shop = await prisma.shop.findUnique({ where: { domain: shopDomain } });
//       if (!shop) {
//         return res.status(401).json({ error: 'Unknown shop' });
//       }

//       // Stash into session (or req) so downstream handlers can rely on it
//       req.session = req.session || {};
//       req.session.shopId = shop.id;
//       req.session.shopDomain = shop.domain;

//       return next();
//     }

//     // 3) Last-resort: accept explicit query/header (dev only)
//     const hint =
//       req.query.shop ||
//       req.get('x-shopify-shop-domain') ||
//       req.get('X-Shopify-Shop-Domain') ||
//       '';

//     if (hint) {
//       const shop = await prisma.shop.findUnique({ where: { domain: String(hint) } });
//       if (shop) {
//         req.session = req.session || {};
//         req.session.shopId = shop.id;
//         req.session.shopDomain = shop.domain;
//         return next();
//       }
//     }

//     return res.status(401).json({ error: 'Unauthorized' });
//   } catch (e) {
//     console.error('[resolveShop] error', e);
//     return res.status(500).json({ error: 'Internal error resolving shop' });
//   }
// }

// export default resolveShop;
