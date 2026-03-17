// src/services/contextStore.js
import { prisma } from '../db/prisma.js';

export function normalizePhone(raw, { defaultCountry = 'IN' } = {}) {
  if (!raw) return null;
  let s = String(raw).replace(/[^\d+]/g, '');
  if (s.startsWith('00')) s = '+' + s.slice(2);
  if (s.startsWith('+')) return s;
  if (defaultCountry === 'IN' && s.length === 10) return '+91' + s;
  return s;
}

export async function upsertCustomerContext({
  shopId,
  customerPhone,
  patch = {},
}) {
  const phone = normalizePhone(customerPhone);
  if (!shopId || !phone) return null;

  // Read first so we can avoid field-ops in CREATE
  const existing = await prisma.contextStore.findUnique({
    where: { shopId_customerPhone: { shopId, customerPhone: phone } },
  });

  if (!existing) {
    // CREATE must use plain values (no { increment: ... })
    return prisma.contextStore.create({
      data: {
        shopId,
        customerPhone: phone,
        shopifyCustomerId: patch.shopifyCustomerId ?? null,
        lastOrderStatus: patch.lastOrderStatus ?? null,
        totalSpent: Number(patch.totalSpent ?? 0),
        orderCount: Number(patch.orderCount ?? 0),
        codOrderCount: Number(patch.codOrderCount ?? 0),
        rtoCount: Number(patch.rtoCount ?? 0),
        discountCodeUsageCount: Number(patch.discountCodeUsageCount ?? 0),
        averageOrderValue: Number(patch.averageOrderValue ?? 0),
        tags: Array.isArray(patch.tags) ? patch.tags : undefined,
      },
    });
  }

  // UPDATE: apply only provided fields (you may use increments here if you want)
  const data = {};
  for (const k of [
    'shopifyCustomerId',
    'lastOrderStatus',
    'totalSpent',
    'orderCount',
    'codOrderCount',
    'rtoCount',
    'discountCodeUsageCount',
    'averageOrderValue',
    'tags',
  ]) {
    if (patch[k] !== undefined) data[k] = patch[k];
  }
  if (Object.keys(data).length === 0) return existing;

  return prisma.contextStore.update({
    where: { id: existing.id },
    data,
  });
}

export async function recordInteraction({
  shopId,
  customerPhone,
  type,
  direction,
  outcome,
}) {
  const phone = normalizePhone(customerPhone);
  if (!shopId || !phone) return;

  // touch lastInteractionAt via update (ContextStore has @updatedAt)
  await prisma.contextStore.upsert({
    where: { shopId_customerPhone: { shopId, customerPhone: phone } },
    create: { shopId, customerPhone: phone },
    update: {}, // @updatedAt bumps automatically
  });

  // We already log messages in Message table, so no duplicate log here in v1
}

export async function applyOrderEvent({
  shopId,
  customerPhone,
  event,
  payload = {}, // { amount, isCOD, status }
}) {
  const phone = normalizePhone(customerPhone);
  if (!shopId || !phone) return;

  const amount = Number(payload.amount || 0);
  const isCOD = !!payload.isCOD;
  const status = payload.status ?? null;

  const row = await prisma.contextStore.findUnique({
    where: { shopId_customerPhone: { shopId, customerPhone: phone } },
  });

  if (!row) {
    // First interaction/order for this customer
    const baseOrderCount = event === 'ORDER_CREATED' ? 1 : 0;
    const baseTotalSpent = event === 'ORDER_CREATED' ? amount : 0;
    const baseCod = event === 'ORDER_CREATED' && isCOD ? 1 : 0;

    return prisma.contextStore.create({
      data: {
        shopId,
        customerPhone: phone,
        lastOrderStatus:
          event === 'ORDER_CREATED'
            ? status || 'created'
            : event === 'FULFILLMENT_UPDATED'
              ? status || 'in_transit'
              : event === 'DELIVERED'
                ? 'delivered'
                : event === 'RTO'
                  ? 'rto'
                  : event === 'CANCELLED'
                    ? 'cancelled'
                    : null,
        orderCount: baseOrderCount,
        totalSpent: baseTotalSpent,
        codOrderCount: baseCod,
        rtoCount: event === 'RTO' ? 1 : 0,
        averageOrderValue:
          baseOrderCount > 0 ? baseTotalSpent / baseOrderCount : 0,
      },
    });
  }

  // Existing row → compute new aggregates
  let orderCount = row.orderCount ?? 0;
  let totalSpent = row.totalSpent ?? 0;
  let codCount = row.codOrderCount ?? 0;
  let rtoCount = row.rtoCount ?? 0;
  let lastOrderStatus = row.lastOrderStatus ?? null;

  if (event === 'ORDER_CREATED') {
    orderCount += 1;
    totalSpent += amount;
    if (isCOD) codCount += 1;
    lastOrderStatus = status || 'created';
  } else if (event === 'FULFILLMENT_UPDATED') {
    lastOrderStatus = status || 'in_transit';
  } else if (event === 'DELIVERED') {
    lastOrderStatus = 'delivered';
  } else if (event === 'RTO') {
    lastOrderStatus = 'rto';
    rtoCount += 1;
  } else if (event === 'CANCELLED') {
    lastOrderStatus = 'cancelled';
  }

  const averageOrderValue =
    orderCount > 0 ? totalSpent / orderCount : row.averageOrderValue;

  return prisma.contextStore.update({
    where: { id: row.id },
    data: {
      lastOrderStatus,
      orderCount,
      totalSpent,
      codOrderCount: codCount,
      rtoCount,
      averageOrderValue,
    },
  });
}

export async function addTags({ shopId, customerPhone, tags = [] }) {
  const phone = normalizePhone(customerPhone);
  if (!shopId || !phone || !tags.length) return;

  const row = await prisma.contextStore.findUnique({
    where: { shopId_customerPhone: { shopId, customerPhone: phone } },
    select: { tags: true },
  });

  const existing = Array.isArray(row?.tags) ? row.tags : [];
  const merged = Array.from(new Set([...existing, ...tags]));
  await prisma.contextStore.update({
    where: { shopId_customerPhone: { shopId, customerPhone: phone } },
    data: { tags: merged },
  });
}
