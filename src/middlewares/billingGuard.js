// src/middleware/billingGuard.js
import { prisma } from '../db/prisma.js';

export async function requireActivePlan(planNames = []) {
  return async function (req, res, next) {
    try {
      const shopDomain = req.query.shop || req.headers['x-shopify-shop-domain'];
      if (!shopDomain) return res.status(400).send('shop required');

      const shop = await prisma.shop.findUnique({ where: { domain: shopDomain } });
      if (!shop) return res.status(404).send('shop not found');

      if (planNames.length === 0) return next(); // any plan ok
      if (shop.plan && planNames.includes(shop.plan)) return next();

      // Soft wall: let through during dev, but tell client to show "Upgrade"
      return res.status(402).json({ ok: false, error: 'upgrade_required', currentPlan: shop.plan, required: planNames });
    } catch (e) {
      return res.status(500).send('billing guard error');
    }
  };
}
