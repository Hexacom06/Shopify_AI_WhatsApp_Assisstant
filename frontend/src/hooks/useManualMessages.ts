import { useEffect, useState, useCallback } from 'react';
import * as api from '../api/client';
import { buildWaUrl } from '../utils/wa';
import { useTemplate } from './useTemplate';
import { compileMessage } from '../utils/compileMessage';
import { useRef } from 'react';

export type Tab = 'acr' | 'orders';
export type Channel = 'desktop' | 'web';
export type RecoveryStatus = 'Recovered' | 'Unrecovered' | '';
export type MarketingStatus = 'Subscribed' | 'Unsubscribed' | '';

// --- simple per-tab cache with TTL ---
type CacheEntry = { items: any[]; fetchedAt: number };
const CACHE: Record<'acr' | 'orders', CacheEntry | undefined> = {
  acr: undefined,
  orders: undefined,
};
const CACHE_TTL_MS = 60_000; // 60s; adjust if you want fresher data

function isFresh(entry?: CacheEntry) {
  return !!entry && Date.now() - entry.fetchedAt < CACHE_TTL_MS;
}

export interface Filters {
  totalPrice: string; // min total in major units
  acceptedMarketing: MarketingStatus;
  createdAt: { start: Date; end: Date } | null;
  recoveryStatus: RecoveryStatus;
}

function normalizeRows(raw: any[]) {
  return (raw || []).map((r) => ({
    ...r,
    displayId: r.orderName || r.orderId || r.id,
    customer: r.customerName || r.name || r.email || '',
  }));
}

const DEFAULT_ACR_TEMPLATE =
  `Hey {{first_name}}, We noticed you left items in your cart. ` +
  `Let us know if you need any help. Here is a link to complete your purchase and confirm the order:\n` +
  `{{abandoned_checkout_url}}`;

const DEFAULT_ORDER_TEMPLATE =
  `Hi {{first_name}}, thank you for your purchase of {{total_price}}. ` +
  `Your order {{order_id}} {{items}} is getting ready and we will notify you when it has been shipped. ` +
  `The order will be sent to the address you provided {{order_shipping_address}} {{order_city}}. ` +
  `You can view your order here: {{order_status_url}}`;

export function useManualMessages() {
  const [stats, setStats] = useState({ total: 0, monthly: 0 });
  const [activeTab, setActiveTab] = useState<Tab>('acr');

  const [filters, setFilters] = useState<Filters>({
    totalPrice: '',
    acceptedMarketing: '',
    createdAt: null,
    recoveryStatus: '',
  });

  const [channel, setChannel] = useState<Channel>('desktop');
  const [rows, setRows] = useState<any[]>([]);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [hasMore, setHasMore] = useState(false);

  // NEW: fetch both templates so we can return {templates.acr, templates.orders}
  const { content: acrContent } = useTemplate('acr');
  const { content: orderContent } = useTemplate('order');
  const abortRef = useRef<AbortController | null>(null);

  // Active template for compile + send
  const { content: activeTemplate } = useTemplate(
    activeTab === 'orders' ? 'order' : 'acr'
  );

  const load = useCallback(
    async (reset = true, overrideFilters?: Filters) => {
      // cancel any in-flight request (prevents race on quick tab swaps)
      if (abortRef.current) abortRef.current.abort();
      const ac = new AbortController();
      abortRef.current = ac;

      setLoading(true);
      try {
        const currentPage = reset ? 1 : page;
        const f = overrideFilters ?? filters;

        const res = await api.manualMessages.list({
          tab: activeTab,
          filters: {
            totalPrice: f.totalPrice,
            acceptedMarketing: f.acceptedMarketing,
            recoveryStatus: activeTab === 'acr' ? f.recoveryStatus : '',
            createdAt: f.createdAt ?? null,
          },
          page: currentPage,
          // @ts-expect-error: your http driver can ignore this if unsupported
          signal: ac.signal,
        });

        const fetchedRows = normalizeRows(res.items || []);

        if (reset) {
          setRows(fetchedRows);
          setPage(2);
        } else {
          setRows((prev) => [...prev, ...fetchedRows]);
          setPage((p) => p + 1);
        }

        setHasMore(!!res.hasMore && fetchedRows.length > 0);
      } catch (err: any) {
        if (err?.name !== 'AbortError') {
          console.error('[manualMessages.load] failed', err);
        }
      } finally {
        if (!ac.signal.aborted) setLoading(false);
      }
    },
    [activeTab, filters, page]
  );

  const refresh = useCallback(() => {
    const cleared: Filters = {
      totalPrice: '',
      acceptedMarketing: '',
      createdAt: null,
      recoveryStatus: '',
    };
    CACHE.acr = undefined;
    CACHE.orders = undefined;
    setFilters(cleared);
    void load(true, cleared); // fetch now with cleared filters
  }, [load]);

  const loadMore = useCallback(() => {
    load(false);
  }, [load]);

  async function sendMessage(row: any) {
    const base =
      activeTemplate ||
      (activeTab === 'orders' ? DEFAULT_ORDER_TEMPLATE : DEFAULT_ACR_TEMPLATE);
    const compiled = compileMessage(base, row, activeTab).slice(0, 1024);

    const desktop = channel === 'desktop' ? 'wa' : 'web';
    const link = buildWaUrl({ phone: row.phone, text: compiled, desktop });

    window.open(link, '_blank', 'noopener,noreferrer');

    await api.manualMessages.logSend({
      id: row.id,
      type: activeTab === 'orders' ? 'ORDER' : 'ACR',
      to: row.phone,
      link,
      template: compiled,
      payload: { desktop },
    });
  }

  useEffect(() => {
    // blank screen immediately (no old-data flicker)
    setRows([]);
    setHasMore(false);
    setLoading(true);
    // fetch fresh data (no cache preview)
    void load(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTab]);

  useEffect(() => {
    load(true);
  }, [activeTab, filters]);

  return {
    stats,
    activeTab,
    setActiveTab,
    filters,
    setFilters,
    channel,
    setChannel,
    rows,
    loading,
    hasMore,
    loadMore,
    refresh,
    sendMessage,

    // Back-compat for existing pages/components
    templates: {
      acr: acrContent || DEFAULT_ACR_TEMPLATE,
      orders: orderContent || DEFAULT_ORDER_TEMPLATE,
    },

    // still expose defaults if UI needs them
    defaults: {
      acr: DEFAULT_ACR_TEMPLATE,
      orders: DEFAULT_ORDER_TEMPLATE,
    },
  };
}
