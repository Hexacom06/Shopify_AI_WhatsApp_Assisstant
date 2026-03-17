
import { http } from '../../utils/http';
import { flows as mockFlows } from './mock'; // Import mock flows


export const bootstrap = {
  get: () => http('/bootstrap').then(r => r.data),
};

export const settings = {
  get: () => http('/settings').then(r => r.data),
  put: (body: any) => http('/settings', { method: 'PUT', body: JSON.stringify(body) }).then(r => r.data),
};

export const campaigns = {
  list: (q: Record<string, any> = {}) => http(`/campaigns${toQS(q)}`).then(r => r.data),
  get: (id: string) => http(`/campaigns/${id}`).then(r => r.data),
  create: (body: any) => http('/campaigns', { method: 'POST', body: JSON.stringify(body) }).then(r => r.data),
  update: (id: string, body: any) => http(`/campaigns/${id}`, { method: 'PUT', body: JSON.stringify(body) }).then(r => r.data),
  remove: (id: string) => http(`/campaigns/${id}`, { method: 'DELETE' }).then(r => r.data),
  schedule: (id: string, body: any) => http(`/campaigns/${id}/schedule`, { method: 'POST', body: JSON.stringify(body) }).then(r => r.data),
  pause: (id: string) => http(`/campaigns/${id}/pause`, { method: 'POST' }).then(r => r.data),
  resume: (id: string) => http(`/campaigns/${id}/resume`, { method: 'POST' }).then(r => r.data),
  duplicate: (id: string) => http(`/campaigns/${id}/duplicate`, { method: 'POST' }).then(r => r.data),
  metrics: (id: string, q: Record<string, any> = {}) => http(`/campaigns/${id}/metrics${toQS(q)}`).then(r => r.data),
  estimate: (id: string, body: any) => http(`/campaigns/${id}/estimate`, { method: 'POST', body: JSON.stringify(body) }).then(r => r.data),
};

// Flows (Automations) use mock driver for now
// to allow testing without a backend implementation.
// See useAutomations.ts for usage example.
export const flows = {
  list: mockFlows.list,
  get: mockFlows.get,
  enable: mockFlows.enable,
  disable: mockFlows.disable,
  update: mockFlows.update,
  create: mockFlows.create,
  remove: mockFlows.remove,
  preview: mockFlows.preview,
};

// export const flows = {
//   // list: () => http('/flows').then(r => r.data),
//   list: () => null, // placeholder, see useAutomations.ts
//   get: (id: string) => http(`/flows/${id}`).then(r => r.data),
//   create: (body: any) => http('/flows', { method: 'POST', body: JSON.stringify(body) }).then(r => r.data),
//   update: (id: string, body: any) => http(`/flows/${id}`, { method: 'PUT', body: JSON.stringify(body) }).then(r => r.data),
//   remove: (id: string) => http(`/flows/${id}`, { method: 'DELETE' }).then(r => r.data),
//   enable: (id: string) => http(`/flows/${id}/enable`, { method: 'POST' }).then(r => r.data),
//   disable: (id: string) => http(`/flows/${id}/disable`, { method: 'POST' }).then(r => r.data),
//   preview: (body: any) => http('/flows/preview', { method: 'POST', body: JSON.stringify(body) }).then(r => r.data),
// };

export const messages = {
  list: (q: Record<string, any> = {}) => http(`/messages${toQS(q)}`).then(r => r.data),
  batchReply: (body: any) => http('/messages/batch-reply', { method: 'POST', body: JSON.stringify(body) }).then(r => r.data),
};

export const waButton = {
  get: () => http('/wa-button').then(r => r.data),
  put: (body: any) => http('/wa-button/settings', { method: 'PUT', body: JSON.stringify(body) }).then(r => r.data),
  preview: (body: any) => http('/wa-button/preview', { method: 'POST', body: JSON.stringify(body) }).then(r => r.data),
};

export const wallet = {
  get: () => http('/wallet').then(r => r.data),
  transactions: (q: Record<string, any> = {}) => http(`/wallet/transactions${toQS(q)}`).then(r => r.data),
};

export const ai = {
  overview: (q: Record<string, any> = {}) => http(`/ai/overview${toQS(q)}`).then(r => r.data),
  buckets: (q: Record<string, any> = {}) => http(`/ai/buckets${toQS(q)}`).then(r => r.data),
};

export const chatbot = {
  get: () => http('/chatbot').then(r => r.data),
  update: (body: any) => http('/chatbot', { method: 'PUT', body: JSON.stringify(body) }).then(r => r.data),
};

// --- Manual Messages (real driver) ---
const toQS = (q: Record<string, any>) => {
  const pairs = Object.entries(q)
    .filter(([, v]) => v !== undefined && v !== null && v !== '')
    .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(String(v))}`);
  return pairs.length ? `?${pairs.join('&')}` : '';
};

export const manualMessages = {
  list: (args: {
    tab: 'acr' | 'orders';
    filters?: {
      totalPrice?: string;                       // major units (e.g., "800")
      acceptedMarketing?: 'Subscribed' | 'Unsubscribed' | '';
      recoveryStatus?: 'Recovered' | 'Unrecovered' | ''; // only used for ACR
      createdAt?: { start: Date; end: Date } | null;
      search?: string;
    };
    page?: number;
  }) => {
    const path = args.tab === 'orders' ? '/manual/orders' : '/manual/abandoned';
    const f = args.filters || {};

    const params: Record<string, any> = {
      limit: 100,
      total_min: f.totalPrice,                                   // backend expects total_min
      marketing: f.acceptedMarketing || undefined,               // "Subscribed" | "Unsubscribed"
      recovery: args.tab === 'acr' ? f.recoveryStatus || undefined : undefined,
      date_start: f.createdAt?.start ? f.createdAt.start.toISOString() : undefined,
      date_end:   f.createdAt?.end   ? f.createdAt.end.toISOString()   : undefined,
      q: f.search?.trim() || undefined,
    };

    return http(`${path}${toQS(params)}`).then((r: any) => {
      const data = r.data?.data || r.data;
      return { items: data?.items || [], hasMore: !!data?.nextCursor, stats: null };
    });
  },

  logSend: (body: { id: string; type: 'ACR' | 'ORDER'; to: string; link: string; template?: string; payload?: any }) =>
    http('/manual/log-send', { method: 'POST', body: JSON.stringify(body) }).then((r: any) => r.data),
};

// --- Theme APIs ---
export const theme = {
  embedStatus: () => http('/wa-button/embed-status', { method: 'GET' }),
};

// --- Templates APIs ---
// --- templates driver (PUT must send {content, placeholders}) ---
export const templates = {
  get: (type: 'order' | 'acr') =>
    http(`/templates/${type}`).then((r: any) => r.data?.data ?? r.data),

  put: (
    type: 'order' | 'acr',
    payload: { content: string; placeholders?: string[] }
  ) =>
    http(`/templates/${type}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        content: payload.content,
        placeholders: payload.placeholders ?? [],
      }),
    }).then((r: any) => r.data?.data ?? r.data),
};
// --- end templates ---









