// src/routes/billingRoutes.js
import express from "express";
import { prisma } from "../db/prisma.js";
import { getPlans, getBillingStatus, activatePlan } from '../controllers/billingController.js';


const router = express.Router();

async function resolveShop(req, res, next) {
  try {
    const domain =
      (req.query.shop && String(req.query.shop)) ||
      req.headers["x-shopify-shop-domain"];
    if (!domain) return res.status(400).json({ error: "Missing shop domain" });

    const shop = await prisma.shop.findFirst({ where: { domain } });
    if (!shop) return res.status(404).json({ error: "Shop not installed" });

    req.shop = { id: shop.id, domain: shop.domain };
    next();
  } catch (e) {
    console.error("[billing] resolveShop error:", e);
    res.status(500).json({ error: "Internal error" });
  }
}

/**
 * DEV ONLY:
 * GET /api/billing/start/:plan
 * Accepts "free" | "starter" | "pro"
 * Sets Shop.plan immediately.
 *
 * Later: replace with Shopify Billing (GraphQL appSubscriptionCreate) then redirect to confirmationUrl.
 */
router.get("/start/:plan", resolveShop, async (req, res) => {
  try {
    const plan = String(req.params.plan || "").toLowerCase();
    if (!["free", "starter", "pro"].includes(plan))
      return res.status(400).json({ error: "Invalid plan" });

    await prisma.shop.update({
      where: { id: req.shop.id },
      data: { plan },
    });

    res.json({
      ok: true,
      plan,
      // In real billing you would return confirmationUrl to redirect the merchant.
      message: "DEV: plan set locally. Replace with Shopify Billing flow.",
    });
  } catch (e) {
    console.error("[billing] start error:", e);
    res.status(500).json({ error: "Internal error" });
  }
});

/**
 * GET /api/billing/plan
 * Returns current plan (for UI gating).
 */
router.get("/plan", resolveShop, async (req, res) => {
  try {
    const shop = await prisma.shop.findUnique({
      where: { id: req.shop.id },
      select: { plan: true },
    });
    res.json({ plan: shop?.plan || "free" });
  } catch (e) {
    console.error("[billing] plan error:", e);
    res.status(500).json({ error: "Internal error" });
  }
});

router.get('/plans', getPlans);
router.get('/status', getBillingStatus);
router.post('/activate', activatePlan);

export default router;
