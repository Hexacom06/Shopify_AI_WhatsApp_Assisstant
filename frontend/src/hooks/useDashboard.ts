// src/hooks/useDashboard.ts
import { useEffect, useMemo, useState } from 'react';
import * as api from '../api/client';

export type DateRange = { from: Date; to: Date };

export type DashboardFilters = {
  msgType?: string;             // whatever your top filter means (kept from your JSX)
  range: DateRange;             // date range to apply where relevant
  campaignId?: string | null;   // optional for KPI metrics (fallback to a default in mock)
};

export type Kpis = {
  revenueMinor?: number;
  revenueCurrency?: string;
  orders?: number;
  roas?: number;
  sent?: number;
  delivered?: number;
  read?: number;
};

export type DashboardVm = {
  wallet: { amountMinor: number; currency: string } | null;
  plan: { name: string; messagesUsed?: number; messagesLimit?: number } | null;
  ai: { csat?: number; deflectionRate?: number; autoResolved?: number } | null;
  kpis: Kpis;
};

export function useDashboard(filters: DashboardFilters) {
  const [vm, setVm] = useState<DashboardVm>({
    wallet: null,
    plan: null,
    ai: null,
    kpis: {},
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);

  // Convert range for query if/when needed
  const qs = useMemo(() => {
    const { from, to } = filters.range;
    return {
      dateFrom: from.toISOString(),
      dateTo: to.toISOString(),
      // add msgType, etc., to calls that support filtering in the future
    };
  }, [filters.range.from, filters.range.to /*, filters.msgType */]);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setLoading(true);
      setError(null);
      try {
        // Spec-aligned calls:
        // 1) /bootstrap: plan/limits/usage + wallet
        // 2) /ai/overview: csat/deflection/etc
        // 3) /campaigns/{id}/metrics (optional: to fill Revenue/ROAS/Sent/... KPIs)
        const [boot, aiOverview] = await Promise.all([
          api.bootstrap.get(),     // GET /bootstrap
          api.ai.overview(),       // GET /ai/overview
        ]);

        let kpis: Kpis = {};
        const campaignId = filters.campaignId ?? 'cmp_1'; // sensible default for mock

        try {
          // GET /campaigns/{id}/metrics — optional if you want KPI tiles to be campaign-scoped
          const m = await api.campaigns.metrics(campaignId, qs);
          // Spec shape includes `commerce` and `funnel` + optional timeseries
          // Map to the dashboard KPI names used in your existing JSX
          kpis = {
            revenueMinor: m?.commerce?.revenue?.amount ?? 0,
            revenueCurrency: m?.commerce?.revenue?.currency ?? (boot?.shop?.currency || 'INR'),
            orders: m?.commerce?.orders ?? 0,
            roas: m?.commerce?.roas ?? undefined,
            sent: m?.funnel?.sent ?? m?.timeseries?.reduce((s: number, p: any) => s + (p.sent || 0), 0),
            delivered: m?.funnel?.delivered ?? m?.timeseries?.reduce((s: number, p: any) => s + (p.delivered || 0), 0),
            read: m?.funnel?.read ?? m?.timeseries?.reduce((s: number, p: any) => s + (p.read || 0), 0),
          };
        } catch {
          // If metrics endpoint is not ready, keep graceful defaults
          kpis = {};
        }

        if (cancelled) return;

        const walletMinor =
          boot?.wallet?.balance?.amount ??
          boot?.wallet?.balanceMinor ?? 0;
        const walletCurrency =
          boot?.wallet?.balance?.currency ??
          boot?.shop?.currency ?? 'INR';

        const planName = boot?.shop?.plan ?? boot?.plan?.name ?? '—';
        const messagesLimit =
          boot?.limits?.messages ?? boot?.plan?.limits?.messages;
        const messagesUsed =
          boot?.usage?.messages ?? boot?.plan?.usage?.messages;

        const ai =
          aiOverview?.overview
            ? {
                csat: aiOverview.overview.csat,
                deflectionRate: aiOverview.overview.deflectionRate,
                // unresolved7d, avgFirstResponseSec exist if you need them later
              }
            : { csat: aiOverview?.csat, deflectionRate: aiOverview?.deflectionRate };

        setVm({
          wallet: { amountMinor: walletMinor, currency: walletCurrency },
          plan: { name: planName, messagesUsed, messagesLimit },
          ai,
          kpis,
        });
      } catch (e) {
        if (!cancelled) setError(e);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, [qs.dateFrom, qs.dateTo, filters.campaignId]);

  return { data: vm, loading, error };
}