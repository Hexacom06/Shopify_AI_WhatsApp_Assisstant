export type TabKind = 'acr' | 'orders';

function safeString(v: any): string {
  return v == null ? '' : String(v);
}

function formatMoney(amountMinor?: number, currency?: string) {
  if (typeof amountMinor !== 'number') return '';
  const amt = (amountMinor / 100).toFixed(2);
  return currency ? `${amt} ${currency}` : amt;
}

export function compileMessage(tpl: string, row: any, tab: TabKind): string {
  let out = String(tpl || '');

  // Safe values
  const first = (row?.customerName || row?.name || '').split(' ')[0] || '';
  const itemsStr = Array.isArray(row?.items)
    ? row.items.map((it: any) => `${safeString(it.title)} x${it.quantity ?? it.qty ?? 1}`).join(', ')
    : '';
  const shipAddr = row?.shippingAddress || '';
  const shipCity = row?.shippingCity || '';
  const orderId = row?.orderName || row?.orderId || '';
  const orderUrl = row?.orderStatusUrl || '';
  const acrUrl = row?.abandoned_checkout_url || row?.url || '';
  const fullName = row?.customerName || row?.name || '';
  const phone = row?.phone || '';

  const replacements: Record<string, string> = {
    first_name: first,
    customer_name: fullName,
    phone,
    total_price: formatMoney(row?.amountMinor, row?.currency),
    items: itemsStr,
    order_id: orderId,
    order_shipping_address: shipAddr,
    order_city: shipCity,
    order_status_url: tab === 'orders' ? orderUrl : acrUrl,
    abandoned_checkout_url: tab === 'orders' ? orderUrl : acrUrl,
  };

  for (const [token, value] of Object.entries(replacements)) {
    out = out.replaceAll(`{{${token}}}`, safeString(value));
  }

  return out.replace(/\s+\n/g, '\n').trim();
}
