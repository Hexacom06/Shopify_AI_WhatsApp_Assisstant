// src/controllers/billingController.js
import { prisma } from '../db/prisma.js';
import ApiResponse from '../utils/ApiResponse.js';

const PLANS = [
  { id: 'free',     name: 'Free',     price: 0,    limits: { messages: 2000 }, features: ['ACR', 'COD', 'Manual Inbox'] },
  { id: 'growth',   name: 'Growth',   price: 49,   limits: { messages: 20000 }, features: ['AI Templates', 'Campaigns', 'LLM Assist'] },
  { id: 'scale',    name: 'Scale',    price: 149,  limits: { messages: 100000 }, features: ['RAG', 'Segmentation', 'SLA Support'] },
];

export async function getPlans(_req, res) {
  res.json({ plans: PLANS });
}

export async function getBillingStatus(req, res) {
  const { shop } = req.query; // domain
  if (!shop) return res.status(400).json({ error: 'shop required' });

  const row = await prisma.shop.findFirst({ where: { domain: shop } });
  if (!row) return res.status(404).json({ error: 'shop not found' });

  res.json({
    shop,
    plan: row.plan || 'free',
    status: row.billingStatus || 'inactive',
  });
}

// For now, “activate” a plan without calling Shopify Billing (MVP)
// Later: create RAC via Admin API and update fields on accept/decline webhooks.
export async function activatePlan(req, res) {
  const { shop, planId } = req.body;
  if (!shop || !planId) return res.status(400).json({ error: 'shop and planId required' });

  const plan = PLANS.find(p => p.id === planId);
  if (!plan) return res.status(400).json({ error: 'unknown planId' });

  await prisma.shop.updateMany({
    where: { domain: shop },
    data: { plan: plan.id, billingStatus: 'active' },
  });

  res.json({ ok: true, plan: plan.id });
}
