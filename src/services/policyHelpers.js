import { normalizePhone } from "./contextStore.js";
import { prisma } from '../db/prisma.js';

// — Quiet-hour helper with explicit bypass log —
export function isQuietHour(
  date = new Date(),
  { tz = 'Asia/Kolkata', start = 22, end = 8 } = {}
) {
  const bypass = (process.env.ACR_BYPASS_QUIET ?? '0') === '1';
  console.log(
    `[Policy] isQuietHour? ts=${date.toISOString()} tz=${tz} window=${start}-${end} bypass=${bypass}`
  );
  if (bypass) return false;

  const hour = Number(
    new Intl.DateTimeFormat('en-GB', {
      hour: 'numeric',
      hour12: false,
      timeZone: tz,
    }).format(date)
  );
  return hour >= start || hour < end;
}

export async function hasOptedOut({ shopId, customerPhone }) {
  const phone = normalizePhone(customerPhone);
  if (!shopId || !phone) return false;
  const row = await prisma.contextStore.findUnique({
    where: { shopId_customerPhone: { shopId, customerPhone: phone } },
    select: { tags: true },
  });
  const tags = Array.isArray(row?.tags) ? row.tags : [];
  return tags.includes('OPT_OUT');
}

// Returns a Date pointing to ~08:05 next local morning in the given tz.
export function nextOpenAt(tz = 'Asia/Kolkata') {
  const now = new Date();
  // Get local hour in tz
  const hour = Number(
    new Intl.DateTimeFormat('en-GB', {
      hour: 'numeric',
      hour12: false,
      timeZone: tz,
    }).format(now)
  );

  // Build a target date (we store as a JS Date; it's "best-effort" wall-clock ≈ 08:05 in tz)
  const target = new Date(now);
  target.setMinutes(5, 0, 0); // :05 buffer
  if (hour >= 8) {
    // after 08:00 local → defer to tomorrow 08:05 local
    target.setDate(target.getDate() + 1);
  }
  // setHours uses server TZ; that's okay for a defer hint we only compare with Date.now()
  target.setHours(8);
  return target;
}