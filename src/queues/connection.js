// src/queues/connection.js
import { Queue, Worker, QueueEvents } from 'bullmq';
import IORedis from 'ioredis';

const redisUrl = process.env.REDIS_URL || 'redis://127.0.0.1:6379';

export const redisConnection = new IORedis(redisUrl, {
  maxRetriesPerRequest: null,
  enableReadyCheck: false,
});

export const queues = {
  // legacy name kept for compatibility
  acr: new Queue('acr', { connection: redisConnection }),
};

export const events = {
  acr: new QueueEvents('acr', { connection: redisConnection }),
};

export { Worker };
