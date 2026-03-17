// src/controllers/uninstallController.js
import { prisma } from '../db/prisma.js';
import {  queues } from '../queues/index.js'; // ✅ existing exports
import { cancelAcr } from '../queues/index.js';

/**
 * Handle Shopify APP_UNINSTALLED webhook (already HMAC-verified by your router).
 * - Marks shop as uninstalled
 * - Cancels pending ACR jobs + cleans their rows
 * - Cancels pending COD_CONFIRM jobs + marks them cancelled
 */
export async function handleAppUninstalled(shopDomain) {
  if (!shopDomain) return;

  const shop = await prisma.shop.findFirst({ where: { domain: shopDomain } });
  if (!shop?.id) return;
  const shopId = shop.id;

  // 1) Mark shop uninstalled
  await prisma.shop.update({
    where: { id: shopId },
    data: { uninstalledAt: new Date() },
  });

  // 2) Cancel ACR jobs for this shop
  const pendingAcr = await prisma.abandonedCheckout.findMany({
    where: { shopId, status: 'PENDING' },
    select: { checkoutId: true },
  });

  for (const row of pendingAcr) {
    try {
      await cancelAcr({ shopId, checkoutToken: row.checkoutId });
    } catch {}
  }

  // optional: mark rows cancelled (or delete if you prefer)
  await prisma.abandonedCheckout.updateMany({
    where: { shopId, status: 'PENDING' },
    data: { status: 'CANCELLED' },
  });

  // 3) Cancel COD jobs for this shop
  const pendingCod = await prisma.codConfirm.findMany({
    where: { shopId, status: 'PENDING' },
    select: { orderId: true },
  });

  for (const row of pendingCod) {
    const jobId = `cod:${shopId}:${row.orderId}`;
    try {
      // You schedule COD on the same BullMQ queue (queues.acr). Remove if present.
      await queues.acr.remove(jobId);
    } catch {}
  }

  await prisma.codConfirm.updateMany({
    where: { shopId, status: 'PENDING' },
    data: { status: 'CANCELLED' },
  });
}
