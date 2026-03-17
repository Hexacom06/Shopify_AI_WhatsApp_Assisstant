// src/infra/readiness.js
import IORedis from 'ioredis';

export async function waitForPostgres({ prisma, timeoutMs = 20000 }) {
  const t0 = Date.now();
  while (true) {
    try {
      await prisma.$queryRaw`SELECT 1`;
      return;
    } catch (e) {
      if (Date.now() - t0 > timeoutMs)
        throw new Error(`Postgres not ready: ${e.message}`);
      await new Promise((r) => setTimeout(r, 500));
    }
  }
}

export async function waitForRedis({
  url = process.env.REDIS_URL || 'redis://127.0.0.1:6379',
  timeoutMs = 20000,
}) {
  const t0 = Date.now();
  while (true) {
    let client;
    try {
      client = new IORedis(url, {
        maxRetriesPerRequest: null,
        enableReadyCheck: true,
      });
      await client.ping();
      client.disconnect();
      return;
    } catch (e) {
      if (client)
        try {
          client.disconnect();
        } catch {}
      if (Date.now() - t0 > timeoutMs)
        throw new Error(`Redis not ready: ${e.message}`);
      await new Promise((r) => setTimeout(r, 500));
    }
  }
}

export async function waitForShopifySessionStorage(
  _shopify,
  timeoutMs = 20000
) {
  // optional sanity check; keep it simple
  await new Promise((r) => setTimeout(r, 200)); // no-op to preserve interface
}
