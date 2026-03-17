import 'dotenv/config';
import '@shopify/shopify-api/adapters/node';
import { createApp } from './src/server/createApp.js';

import shopify from './src/utils/shopify.js';
import { prisma } from './src/db/prisma.js';
import { startWorkers } from './src/queues/index.js';
import {
  waitForPostgres,
  waitForRedis,
  waitForShopifySessionStorage,
} from './src/infra/readiness.js';

const PORT = Number(process.env.PORT ?? 3000);

async function bootstrap() {
  await waitForPostgres({ prisma, timeoutMs: 20000 });
  await waitForRedis({ timeoutMs: 20000 });
  await waitForShopifySessionStorage(shopify, 20000);

  const app = await createApp();
  
  startWorkers();
  console.log('Workers started');

  prisma.$queryRaw`SELECT 1`
    .then(() => console.log('DB ok'))
    .catch((e) => console.error('DB error', e));

  app.listen(PORT, () => {
    console.log(`🚀 Server listening on ${PORT}`);
  });
}

bootstrap().catch((e) => {
  console.error('Fatal during bootstrap:', e);
  process.exit(1);
});

process.on('SIGINT', () => process.exit(0));
process.on('SIGTERM', () => process.exit(0));
