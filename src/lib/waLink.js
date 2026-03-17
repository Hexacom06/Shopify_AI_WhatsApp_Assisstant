// src/lib/waLink.js
export default function buildWaUrl({ phone, text, desktopType = 'wa', includeUrl = false }) {
  const digits = String(phone || '').replace(/\D+/g, '');
  if (!digits) throw new Error('phone_required');

  const base = desktopType === 'web'
    ? `https://web.whatsapp.com/send?phone=${digits}`
    : `https://wa.me/${digits}?phone=${digits}`;

  const msg = text || '';
  const withUrl = includeUrl && typeof window === 'undefined' ? msg : msg; // server side: don’t append URL
  const q = withUrl ? `${base}${base.includes('?') ? '&' : '?'}text=${encodeURIComponent(withUrl)}` : base;
  return q;
}
