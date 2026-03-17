// src/hooks/useAutomations.ts
import { useEffect, useMemo, useState } from 'react';
import * as api from '../api/client';
import { flows as mockFlows } from '../api/drivers/mock';

const flows = await api.flows.list().catch(() => mockFlows.list());


export type AutomationType = 'ACR' | 'COD_CONFIRM' | 'FULFILLMENT' | 'UPSELL' | string;

export type Automation = {
  id: string;
  type: AutomationType;
  name: string;
  enabled: boolean;
  // Optional KPI snapshot if backend provides it; otherwise we compute later
  kpis?: {
    revenueMinor?: number;
    orders?: number;
    csat?: number;
  };
};

export type HubSummary = {
  totalRevenueMinor?: number;
  totalOrders?: number;
};

export function useAutomations() {
  const [items, setItems] = useState<Automation[]>([]);
  const [summary, setSummary] = useState<HubSummary>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);

  async function refresh() {
    setLoading(true);
    setError(null);
    try {
      // 1) Load flows
      const flows: any[] = await api.flows.list(); // GET /flows
      // shape assumed from spec/mock: [{id,type,enabled,name}, ...]
      const list = Array.isArray((flows as any)?.list)
  ? (flows as any).list
  : Array.isArray(flows)
    ? flows
    : [];

      const mapped: Automation[] = list.map((f: any) => ({
        id: String(f.id),
        type: f.type || 'CUSTOM',
        name: f.name || f.type || 'Automation',
        enabled: !!f.enabled,
        kpis: f.kpis, // optional
      }));

      // 2) Optionally load hub KPI (if you have an endpoint). If not, derive.
      // Here we derive a placeholder: sum any revenueMinor on kpis if present.
      const totalRevenueMinor = mapped.reduce(
        (acc, it) => acc + (it.kpis?.revenueMinor ?? 0),
        0
      );
      const totalOrders = mapped.reduce(
        (acc, it) => acc + (it.kpis?.orders ?? 0),
        0
      );

      setItems(mapped);
      setSummary({ totalRevenueMinor, totalOrders });
    } catch (e) {
      setError(e);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { refresh(); }, []);

  async function setEnabled(id: string, enabled: boolean) {
    // POST /flows/{id}/enable | /disable
    if (enabled) await api.flows.enable(id);
    else await api.flows.disable(id);
    await refresh();
  }

  return { items, summary, loading, error, refresh, setEnabled };
}