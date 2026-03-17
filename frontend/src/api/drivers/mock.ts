import { Filters } from '../../hooks/useManualMessages';
import { PLACEHOLDER_KEYS } from '../../utils/placeholderDocs';


const delay = (ms:number)=> new Promise(r=>setTimeout(r, ms));

export const bootstrap = {
  get: async () => {
    await delay(100);
    return {
      shop: { id: 'shop_1', domain: 'wa-assistant.myshopify.com', name: 'WA Assistant Test' },
      plan: { name: 'Pro', limits: { messages: 10000, campaigns: 10 }, usage: { messages: 1243, campaigns: 2 } },
      wallet: { balanceMinor: 125000, currency: 'INR' },
    };
  },
};

export const settings = {
  get: async () => ({
    locale: 'en-IN',
    quietHours: { start: '21:00', end: '09:00', timezone: 'Asia/Kolkata' },
    acr: { enabled: true, delayMinutes: 18 },
    cod: { confirmEnabled: true },
  }),
  put: async (body:any) => body,
};

export const campaigns = {
  list: async () => ({
    items: [
      { id: 'cmp_1', name: 'Ganesh Chaturthi Offer', status: 'scheduled', scheduledAt: '2025-09-08T10:00:00+05:30' },
      { id: 'cmp_2', name: 'Monsoon Sale', status: 'draft' },
    ],
    pageInfo: { hasNextPage: false },
  }),
  get: async (id:string) => ({ id, name: 'Ganesh Chaturthi Offer', status: 'scheduled' }),
  create: async (body:any) => ({ id: 'cmp_new', ...body }),
  update: async (id:string, body:any) => ({ id, ...body }),
  remove: async (_id:string) => ({ ok: true }),
  schedule: async (_id:string, body:any) => ({ ok: true, ...body }),
  pause: async (_id:string) => ({ ok: true }),
  resume: async (_id:string) => ({ ok: true }),
  duplicate: async (id:string) => ({ id: id + '_copy' }),
  metrics: async (_id:string) => ({ sent: 1200, delivered: 1100, read: 800, clicked: 210, revenueMinor: 420000, currency: 'INR' }),
  estimate: async (_id:string, _body:any) => ({ messages: 5231, costMinor: 78500, currency: 'INR' }),
};

// ===== Flows mock (persisted) =====
type FlowItem = {
  id: string;
  type: 'ACR' | 'COD_CONFIRM' | 'FULFILLMENT' | 'UPSELL' | string;
  name: string;
  enabled: boolean;
  // configuration bits used by ACR page
  delayMinutes?: number;
  templateId?: string;
  message?: string;
  // snapshot KPIs for hub
  kpis?: { revenueMinor?: number; orders?: number; csat?: number };
};

const LS_KEY = 'mock:flows:v1';

function loadFlows(): FlowItem[] {
  try {
    const raw = localStorage.getItem(LS_KEY);
    if (raw) return JSON.parse(raw);
  } catch {}
  const seed: FlowItem[] = [
    { id: 'acr', type: 'ACR', name: 'Abandoned Cart Recovery', enabled: false, kpis: {} },
    { id: 'cod', type: 'COD_CONFIRM', name: 'Order Confirmation', enabled: false, kpis: {} },
    { id: 'ful', type: 'FULFILLMENT', name: 'Order Fulfillment', enabled: false, kpis: {} },
    { id: 'ups', type: 'UPSELL', name: 'Order Upsell', enabled: false, kpis: {} },
  ];
  localStorage.setItem(LS_KEY, JSON.stringify(seed));
  return seed;
}
function saveFlows(list: FlowItem[]) {
  localStorage.setItem(LS_KEY, JSON.stringify(list));
}

export const flows = {
  async list(): Promise<FlowItem[]> {
    const db = loadFlows();
    return delay(150).then(() => db);
  },
  async get(id: string): Promise<FlowItem> {
    const db = loadFlows();
    const f = db.find((x) => x.id === id);
    if (!f) throw new Error('Flow not found');
    return delay(120).then(() => f);
  },
  async update(id: string, patch: Partial<FlowItem>): Promise<FlowItem> {
    const db = loadFlows();
    const i = db.findIndex((x) => x.id === id);
    if (i < 0) throw new Error('Flow not found');
    db[i] = { ...db[i], ...patch };
    saveFlows(db);
    return delay(120).then(() => db[i]);
  },
  async enable(id: string): Promise<{ ok: true }> {
    const db = loadFlows();
    const i = db.findIndex((x) => x.id === id);
    if (i < 0) throw new Error('Flow not found');
    db[i].enabled = true;
    // sprinkle plausible KPIs so the hub shows value
    db[i].kpis = db[i].kpis ?? {};
    db[i].kpis!.revenueMinor = (db[i].kpis!.revenueMinor ?? 0) + 125000; // ₹1250.00
    db[i].kpis!.orders = (db[i].kpis!.orders ?? 0) + 3;
    db[i].kpis!.csat = 4.6;
    saveFlows(db);
    return delay(120).then(() => ({ ok: true }));
  },
  async disable(id: string): Promise<{ ok: true }> {
    const db = loadFlows();
    const i = db.findIndex((x) => x.id === id);
    if (i < 0) throw new Error('Flow not found');
    db[i].enabled = false;
    saveFlows(db);
    return delay(120).then(() => ({ ok: true }));
  },
};

export const messages = {
  list: async () => ({
    items: [
      { id: 'msg1', from: '+91XXXX', to: 'shop', body: 'Where is my order?' },
      { id: 'msg2', from: '+91YYYY', to: 'shop', body: 'Do you have size L?' },
    ],
    pageInfo: { hasNextPage: false },
  }),
  batchReply: async (_body:any) => ({ ok: true }),
};

export const waButton = {
  get: async () => ({ enabled: true, position: 'right', label: 'Chat on WhatsApp', phone: '+91 98765 43210', theme: { color: '#25D366' } }),
  put: async (body:any) => body,
  preview: async (_body:any) => ({ html: '<div class="wa-btn">Preview</div>' }),
};

export const wallet = {
  get: async () => ({ balanceMinor: 125000, currency: 'INR' }),
  transactions: async () => ({ items: [], pageInfo: { hasNextPage: false } }),
};

export const ai = {
  overview: async () => ({ newConversations: 12, autoResolved: 7, csat: 4.6 }),
  buckets: async () => ({ sales: 9, support: 21, returns: 4 }),
};

let chatbotState = {
  name: 'Store Bot',
  language: 'English',
  tone: 'Friendly',
  welcome: 'Hey {{customer_first_name}} 👋\nHow can I help you today?',
  faqs: [{q:'What is your return policy?', a:'You can return items within 30 days of delivery.'}],
  autoSync: true,
  fallback: "Sorry, I didn't catch that. I'll hand this over to a human agent.",
  aiEnabled: false,
};

export const chatbot = {
  async get() { 
    await delay(100);
    return chatbotState; 
  },
  async update(next: typeof chatbotState) {
    await delay(150);
    chatbotState = { ...chatbotState, ...next };
    return chatbotState;
  },
};

const DEFAULTS_BY_DBNAME: Record<'ORDER_DEFAULT' | 'ACR_DEFAULT', string> = {
  ORDER_DEFAULT:
    'Hi {{first_name}}, thank you for your purchase of {{total_price}}. Your order {{order_id}} {{items}} is getting ready. The order will be sent to {{order_shipping_address}} {{order_city}}. You can view your order here: {{order_status_url}}',
  ACR_DEFAULT:
    'Hey {{first_name}}, We noticed you left items in your cart. Here is a link to complete your purchase: {{abandoned_checkout_url}}',
};

const mapShortToDbName = (t: 'order' | 'acr'): 'ORDER_DEFAULT' | 'ACR_DEFAULT' =>
  t === 'order' ? 'ORDER_DEFAULT' : 'ACR_DEFAULT';

export const templates = {
  async get(type: 'order' | 'acr') {
    await delay(50);
    const dbKey = mapShortToDbName(type);
    const saved = localStorage.getItem(`mock.templates.${dbKey}`);
    if (saved) {
      try {
        const { content, placeholders } = JSON.parse(saved);
        return {
          content: String(content ?? DEFAULTS_BY_DBNAME[dbKey]),
          placeholders: Array.isArray(placeholders) ? placeholders : PLACEHOLDER_KEYS,
        };
      } catch (error) {
        console.warn('[mock/templates#get] failed to parse saved template', error);
      }
    }
    return { content: DEFAULTS_BY_DBNAME[dbKey], placeholders: PLACEHOLDER_KEYS };
  },
  async put(type: 'order' | 'acr', body: { content: string; placeholders?: string[] }) {
    await delay(50);
    const dbKey = mapShortToDbName(type);
    localStorage.setItem(
      `mock.templates.${dbKey}`,
      JSON.stringify({
        content: String(body?.content ?? DEFAULTS_BY_DBNAME[dbKey]),
        placeholders: Array.isArray(body?.placeholders) ? body.placeholders : PLACEHOLDER_KEYS,
      })
    );
    return { ok: true };
  },
};

const MM_KEY = 'mock:mm:sent:v1';

function loadSent(): any[] {
  try { return JSON.parse(localStorage.getItem(MM_KEY) || '[]'); } catch { return []; }
}
function saveSent(list: any[]) { localStorage.setItem(MM_KEY, JSON.stringify(list)); }

function computeStats() {
  const all = loadSent();
  const total = all.length;
  const now = new Date();
  const monthly = all.filter(s => {
    const d = new Date(s.at);
    return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
  }).length;
  return { total, monthly };
}


export const manualMessages = {
  async list({ tab, filters, page }: { tab: string; filters: Filters; page: number }) {
    await delay(120);
    const size = 50; // Increased to ensure we have enough data
    const all = Array.from({ length: size }, (_, i) => ({
      id: `${tab}_${i + 1}`,
      customer: `${tab === 'acr' ? 'Cart' : 'Order'} Customer ${i + 1}`,
      total: 1000 + i * 50,
      createdAt: new Date(Date.now() - i * 36e5).toISOString(),
      status: tab === 'acr' 
        ? (i % 4 === 0 ? 'Recovered' : 'Unrecovered') 
        : 'Fulfilled', // For orders, make ALL items Fulfilled to ensure consistent pagination
      acceptedMarketing: i % 2 === 0 ? 'Subscribed' : 'Unsubscribed',
    }));

    // Apply all filters including the implicit "Fulfilled only" filter for orders
    const filtered = all.filter(r => {
        // For orders tab, only show Fulfilled orders (this was previously done in frontend)
        if (tab === 'orders' && r.status !== 'Fulfilled') return false;
        
        if (filters.totalPrice && r.total < Number(filters.totalPrice)) return false;
        if (filters.acceptedMarketing && r.acceptedMarketing !== filters.acceptedMarketing) return false;
        if (filters.recoveryStatus && r.status !== filters.recoveryStatus) return false;
        if (filters.createdAt) {
            const rowDate = new Date(r.createdAt);
            if (rowDate < filters.createdAt.start || rowDate > filters.createdAt.end) return false;
        }
        return true;
    });

    const start = (page - 1) * 10;
    const slice = filtered.slice(start, start + 10);
    return {
      items: slice,
      stats: computeStats(),
      hasMore: start + 10 < filtered.length,
    };
  },

  async send({ id, type, channel }: { id: string; type: string; channel: string }) {
    const rec = loadSent();
    rec.push({ id, type, at: new Date().toISOString() });
    saveSent(rec);
    const text = encodeURIComponent(`Manual message for ${id}`);
    const url =
      channel === 'desktop'
        ? `whatsapp://send?text=${text}`
        : `https://web.whatsapp.com/send?text=${text}`;
    if (typeof window !== 'undefined') window.open(url, '_blank');
    return { ok: true };
  },
};
















