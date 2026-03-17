// src/routes/settingsRoutes.js
import express from "express";
import { prisma } from "../db/prisma.js";


const router = express.Router();

/**
 * Lightweight shop “auth”.
 * In dev we read shop domain from:
 *  - query ?shop=foo.myshopify.com
 *  - or header x-shopify-shop-domain
 * Then resolve to shopId.
 * Replace later with your embedded session middleware.
 */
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
    console.error("[settings] resolveShop error:", e);
    res.status(500).json({ error: "Internal error" });
  }
}

/**
 * GET /api/settings
 * Returns a normalized view your UI can bind to.
 * Reads dedicated columns if present; otherwise falls back to env.
 */
router.get("/", resolveShop, async (req, res) => {
  try {
    const shop = await prisma.shop.findUnique({
      where: { id: req.shop.id },
      select: {
        id: true,
        domain: true,
        timezone: true,                 // you already have this
        plan: true,                     // optional (see schema patch below)
        acrEnabled: true,               // optional
        acrDelayMinutes: true,          // optional
        codEnabled: true,               // optional
        quietStart: true,               // optional (e.g., 22)
        quietEnd: true,                 // optional (e.g., 8)
        settingsJson: true,             // optional blob for future
      },
    });

    // Normalize & env fallbacks so UI always gets values.
    const cfg = {
      tz: shop.timezone || "Asia/Kolkata",
      plan: shop.plan || "free",

      acr: {
        enabled:
          typeof shop.acrEnabled === "boolean"
            ? shop.acrEnabled
            : (process.env.ACR_ENABLED ?? "true") === "true",
        delayMinutes:
          typeof shop.acrDelayMinutes === "number"
            ? shop.acrDelayMinutes
            : Math.max(
                1,
                Math.round(Number(process.env.ACR_DELAY_MS || 1800000) / 60000)
              ),
      },

      cod: {
        enabled:
          typeof shop.codEnabled === "boolean"
            ? shop.codEnabled
            : true,
        t2DelayMinutes: 360, // hardcoded 6h for now (or put in env)
      },

      quietHours: {
        start:
          typeof shop.quietStart === "number" ? shop.quietStart : 22,
        end:
          typeof shop.quietEnd === "number" ? shop.quietEnd : 8,
      },

      raw: shop.settingsJson || {},
    };

    res.json({ shopId: shop.id, domain: shop.domain, settings: cfg });
  } catch (e) {
    console.error("[settings] GET error:", e);
    res.status(500).json({ error: "Internal error" });
  }
});

/**
 * PUT /api/settings
 * Accepts partial updates. Only touches whitelisted fields.
 * Example body:
 * {
 *   tz: "Asia/Kolkata",
 *   acr: { enabled: true, delayMinutes: 30 },
 *   cod: { enabled: true },
 *   quietHours: { start: 22, end: 8 }
 * }
 */
router.put("/", resolveShop, async (req, res) => {
  try {
    const { tz, acr, cod, quietHours, raw } = req.body || {};

    const data = {};
    if (tz) data.timezone = String(tz);

    if (acr) {
      if (typeof acr.enabled === "boolean") data.acrEnabled = acr.enabled;
      if (Number.isFinite(acr.delayMinutes))
        data.acrDelayMinutes = Math.max(1, Math.round(acr.delayMinutes));
    }

    if (cod) {
      if (typeof cod.enabled === "boolean") data.codEnabled = cod.enabled;
      // You can add cod T2 delay later as a column if you want
    }

    if (quietHours) {
      if (Number.isFinite(quietHours.start))
        data.quietStart = Math.min(23, Math.max(0, Math.round(quietHours.start)));
      if (Number.isFinite(quietHours.end))
        data.quietEnd = Math.min(23, Math.max(0, Math.round(quietHours.end)));
    }

    if (raw && typeof raw === "object") data.settingsJson = raw;

    if (Object.keys(data).length === 0)
      return res.status(400).json({ error: "No valid fields to update" });

    const updated = await prisma.shop.update({
      where: { id: req.shop.id },
      data,
      select: { id: true },
    });

    res.json({ ok: true, shopId: updated.id });
  } catch (e) {
    console.error("[settings] PUT error:", e);
    res.status(500).json({ error: "Internal error" });
  }
});



export default router;
