// src/new-pages/Dashboard.tsx
import React from 'react';
import { Page, Layout, Text } from '@shopify/polaris';
import { useDashboard } from '../hooks/useDashboard';
import HeaderControls, { type PresetKey } from '../components/dashboard/HeaderControls';
import DateRangeModal from '../components/dashboard/DateRangeModal';
import KpiGrid from '../components/dashboard/KpiGrid';
import MetricTile from '../components/dashboard/MetricTile';

// date helpers to mimic your original quick ranges
const startOfToday = () => { const d = new Date(); d.setHours(0,0,0,0); return d; };
const endOfToday = () => { const d = new Date(); d.setHours(23,59,59,999); return d; };
const addDays = (date: Date, delta: number) => new Date(date.getTime() + delta*24*60*60*1000);
const firstOfMonth = (d=new Date()) => new Date(d.getFullYear(), d.getMonth(), 1);
const lastOfMonth = (d=new Date()) => new Date(d.getFullYear(), d.getMonth()+1, 0, 23,59,59,999);

export default function Dashboard() {
  // UI state preserved from your Dashboard.jsx
  const [msgType, setMsgType] = React.useState('all');
  const [dateOpen, setDateOpen] = React.useState(false);

  // default range: last 7 days
  const [from, setFrom] = React.useState(addDays(startOfToday(), -6));
  const [to, setTo] = React.useState(endOfToday());

  // Polaris DatePicker state (month/year/selected) for the modal
  const [month, setMonth] = React.useState(to.getMonth());
  const [year, setYear] = React.useState(to.getFullYear());
  const [selected, setSelected] = React.useState<{start?: Date; end?: Date}>({ start: from, end: to });

  // Apply filters to the API-ready hook
  const { data, loading, error } = useDashboard({
    msgType,
    range: { from, to },
    // Optional: supply a real campaignId when you want KPI tiles to reflect a specific campaign
    campaignId: null,
  });

  const applyPreset = (p: PresetKey) => {
    let f = from, t = to;
    if (p === 'today') { f = startOfToday(); t = endOfToday(); }
    else if (p === 'yesterday') {
      const yd = addDays(startOfToday(), -1);
      f = yd; t = new Date(yd.getFullYear(), yd.getMonth(), yd.getDate(), 23,59,59,999);
    }
    else if (p === 'last7') { f = addDays(startOfToday(), -6); t = endOfToday(); }
    else if (p === 'last30') { f = addDays(startOfToday(), -29); t = endOfToday(); }
    else if (p === 'thisMonth') { f = firstOfMonth(); t = lastOfMonth(); }
    setFrom(f); setTo(t);
    setSelected({ start: f, end: t });
    setMonth(t.getMonth()); setYear(t.getFullYear());
  };

  const openCustom = () => setDateOpen(true);
  const onSelected = (s: Date, e: Date) => {
    setSelected({ start: s, end: e });
    setFrom(new Date(s)); setTo(new Date(e));
  };

  const onExport = () => {
    // mirror your button — implement CSV export here if needed
    // you can use `data.kpis` and selected range to form the payload
    console.log('Export requested', { from, to, msgType });
  };

  const walletText = data.wallet
    ? `${(data.wallet.amountMinor / 100).toFixed(2)} ${data.wallet.currency}`
    : '—';

  const planHint =
    data.plan?.messagesLimit != null && data.plan?.messagesUsed != null
      ? `Messages ${data.plan.messagesUsed}/${data.plan.messagesLimit}`
      : undefined;

  return (
    <Page title="WA-ai-copilot-appss">
      <Layout>
        <Layout.Section>
          <HeaderControls
            msgType={msgType}
            onMsgType={setMsgType}
            onPreset={applyPreset}
            onOpenDate={openCustom}
            onExport={onExport}
          />
        </Layout.Section>

        <Layout.Section>
          {loading ? (
            <Text as="p" variant="bodySm">Loading…</Text>
          ) : error ? (
            <Text as="p" tone="critical">{String((error as any)?.message || error)}</Text>
          ) : (
            <KpiGrid>
              {/* These six tiles match your original labels and order */}
              <MetricTile
                title="Revenue"
                value={
                  data.kpis?.revenueMinor != null
                    ? `${(data.kpis.revenueMinor / 100).toFixed(2)} ${data.kpis.revenueCurrency || (data.wallet?.currency ?? 'INR')}`
                    : '—'
                }
              />
              <MetricTile title="Orders" value={data.kpis?.orders ?? '—'} />
              <MetricTile title="ROAS" value={data.kpis?.roas != null ? data.kpis.roas.toFixed(2) : '—'} />
              <MetricTile title="Sent" value={data.kpis?.sent ?? '—'} />
              <MetricTile title="Delivered" value={data.kpis?.delivered ?? '—'} />
              <MetricTile title="Read" value={data.kpis?.read ?? '—'} />
            </KpiGrid>
          )}
        </Layout.Section>
      </Layout>

      <DateRangeModal
        open={dateOpen}
        onClose={() => setDateOpen(false)}
        month={month}
        year={year}
        selected={{ start: selected.start, end: selected.end }}
        onMonthChange={(m, y) => { setMonth(m); setYear(y); }}
        onSelected={onSelected}
      />
    </Page>
  );
}