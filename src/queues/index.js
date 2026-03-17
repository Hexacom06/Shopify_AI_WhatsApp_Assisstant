// src/queues/index.js
import { Worker } from './connection.js';
import { acrProcessor } from './workers/acrWorker.js';
import { codProcessor } from './workers/codWorker.js';
import { queues, events, redisConnection } from './connection.js';

// Re-export public helpers so existing imports keep working
export { scheduleAcr, cancelAcr } from './workers/acrWorker.js';
export { scheduleCodConfirm, cancelCodConfirm } from './workers/codWorker.js';
export { queues, redisConnection } from './connection.js';

export function startWorkers() {
  // a single BullMQ queue with two logical job types
  new Worker(
    'acr',
    async (job) => {
      if (job.name === 'acr:send' || job.data?.type === 'ACR') {
        return acrProcessor(job);
      }
      if (job.name === 'cod:send' || job.data?.type === 'COD_CONFIRM') {
        return codProcessor(job);
      }
      throw new Error(`Unknown job: name=${job.name} type=${job.data?.type ?? 'n/a'}`);
    },
    { connection: redisConnection, concurrency: 8 }
  );

  // queue events (optional, kept for parity)
  void events;
}
