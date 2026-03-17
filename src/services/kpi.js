// src/services/kpi.js
import { prisma } from "../db/prisma.js";

/**
 * Append-only KPI event. If table doesn't exist yet, we no-op.
 * Usage: await emitKpi(shopId, "COD", "SENT", { attempt: 1 })
 */
export async function emitKpi(shopId, feature, action, meta = {}) {
  try {
    await prisma.kpiEvent.create({
      data: { shopId, feature, action, meta, at: new Date() },
    });
  } catch {
    // table may not exist yet — that's fine for now
  }
}
