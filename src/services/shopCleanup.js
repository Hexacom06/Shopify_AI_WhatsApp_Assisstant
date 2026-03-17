// src/services/shopCleanup.js
import { prisma } from '../db/prisma.js';
import { queues } from '../queues/connection.js';

export async function removeAllJobsForShop(shopId) {
  const q = queues?.acr;
  if (!q?.getJobs) return;
  const jobs = await q.getJobs(['delayed', 'waiting', 'active', 'paused']);
  await Promise.all(
    jobs
      .filter((j) => j?.id?.startsWith?.(`acr:${shopId}:`))
      .map((j) => j.remove().catch(() => {}))
  );
}

/**
 * Soft-uninstall cleanup for a shop (idempotent).
 */
export async function cleanupUninstallByDomain(shopDomain) {
  if (!shopDomain) return { ok: true, note: 'no shop domain' };
  const shop = await prisma.shop.findUnique({ where: { domain: shopDomain } });
  if (!shop) return { ok: true, note: 'no shop row' };

  const shopId = shop.id;

  // Cancel pending ACRs
  try {
    await prisma.abandonedCheckout.updateMany({
      where: { shopId, status: 'PENDING' },
      data: { status: 'CANCELLED' },
    });
  } catch {}

  try {
    await removeAllJobsForShop(shopId);
  } catch {}

  // Mark inactive, clear token
  await prisma.shop.update({
    where: { id: shopId },
    data: {
      accessToken: null,
      plan: 'free',
      acrEnabled: false,
      billingActive: false,
      uninstalledAt: new Date(),
    },
  });

  return { ok: true };
}
