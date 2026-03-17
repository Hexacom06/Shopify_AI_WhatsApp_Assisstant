// src/controllers/statusController.js
import { prisma } from '../db/prisma.js';

// liberal phone normalizer (E.164-ish)
function normalizePhone(p) {
  if (!p) return null;
  const s = String(p).trim();
  if (s.startsWith('+')) return s.replace(/\s+/g, '');
  const digits = s.replace(/\D+/g, '');
  if (!digits) return null;
  // If 10-digit, assume India (adjust if you serve multiple regions)
  if (digits.length === 10) return `+91${digits}`;
  return `+${digits}`;
}

/**
 * evt from TwilioProvider.parseStatusCallback:
 * {
 *   provider: 'twilio',
 *   status: 'queued'|'sent'|'delivered'|'read'|'undelivered'|'failed',
 *   messageSid: 'SM...'|'MM...',
 *   to: '+91...',
 *   from: '+91...',
 *   errorCode?: number,
 *   timestamp?: Date|string
 * }
 */
export async function handleProviderStatus(evt) {
  if (!evt?.messageSid) return { ok: false, error: 'no messageSid' };

  const now = evt.timestamp ? new Date(evt.timestamp) : new Date();
  const st = String(evt.status || '').toLowerCase();

  const data = {};
  if (st === 'queued' || st === 'accepted') {
    data.status = 'queued';
  } else if (st === 'sent') {
    data.status = 'sent';
    data.sentAt = now;
  } else if (st === 'delivered') {
    data.status = 'delivered';
    data.deliveredAt = now;
  } else if (st === 'read') {
    data.status = 'read';
    data.readAt = now;
  } else if (st === 'failed' || st === 'undelivered') {
    data.status = 'failed';
    data.failedAt = now;
  } else {
    return { ok: true, note: 'ignored_unknown_status' };
  }

  // 1) Primary path: match by providerId (Twilio SID)
  const u1 = await prisma.message.updateMany({
    where: { providerId: evt.messageSid },
    data,
  });

  if (u1.count > 0) return { ok: true, count: u1.count, via: 'providerId' };

  // 2) Fallback: last queued message for this recipient in the recent window
  const toNorm = normalizePhone(evt.to);
  if (!toNorm) return { ok: false, count: 0, note: 'no_providerId_match_no_to' };

  const recentSince = new Date(Date.now() - 30 * 60 * 1000); // last 30 minutes
  const candidate = await prisma.message.findFirst({
    where: {
      to: toNorm,
      status: 'queued',
      createdAt: { gte: recentSince },
    },
    orderBy: { createdAt: 'desc' },
  });

  if (!candidate) {
    console.warn('[statusController] No Message matched providerId:', evt.messageSid, '→ status:', st);
    return { ok: false, count: 0, via: 'none' };
  }

  await prisma.message.update({
    where: { id: candidate.id },
    data: { ...data, providerId: evt.messageSid }, // set providerId so future events match
  });

  return { ok: true, count: 1, via: 'fallback_to' };
}
