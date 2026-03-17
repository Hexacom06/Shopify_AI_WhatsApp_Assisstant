// src/db/prisma.js
// ESM-safe, single PrismaClient instance (avoids hot-reload duplication)
import { PrismaClient } from '@prisma/client';

const globalKey = '__PRISMA__WA_ASSIST__';
if (!globalThis[globalKey]) {
  globalThis[globalKey] = new PrismaClient();
}

export const prisma = globalThis[globalKey];
export default prisma;
