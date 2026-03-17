export function buildWaUrl({ phone, text, desktop = 'wa' as 'wa' | 'web' }) {
  const isWeb = desktop === 'web';
  const params = new URLSearchParams();
  if (text) params.set('text', text);
  return isWeb
    ? `https://web.whatsapp.com/send?phone=${encodeURIComponent(phone)}&${params.toString()}`
    : `https://wa.me/${encodeURIComponent(phone)}${params.toString() ? `?${params.toString()}` : ''}`;
}
