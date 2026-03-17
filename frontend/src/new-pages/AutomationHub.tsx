// src/new-pages/AutomationHub.tsx
import React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Page, Layout, Text, Frame, Toast } from '@shopify/polaris';
import { useAutomations } from '../hooks/useAutomations';
import ValueSummary from '../components/automations/ValueSummary';
import AutoGrid from '../components/automations/AutoGrid';
import AutomationCard from '../components/automations/AutomationCard';

type NavFn = (path: string) => void;

export default function AutomationHub({ navigate }: { navigate?: NavFn }) {
    const { items, summary, loading, error, setEnabled, refresh } = useAutomations?.() ?? useAutomations();
    const [toast, setToast] = React.useState<string | null>(null);
    const nav = useNavigate();
    const loc = useLocation();

    // Accept toast message from config pages and refresh hub data
    React.useEffect(() => {
        const t = (loc.state as any)?.toast;
        if (t) {
            setToast(t);
            nav(loc.pathname, { replace: true }); // clear state so it doesn't re-toast on back/forward
            refresh?.();
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [loc.key]);

    // Map API data to display format
    const automationCards = items.map(item => {
        let title, subtitle, heroMetric, secondaryMetrics;
        
        switch (item.type) {
            case 'ACR':
                title = 'Abandoned Cart Recovery';
                subtitle = 'Recover lost sales automatically with timely nudges.';
                heroMetric = { label: 'Carts Recovered', value: String(item.kpis?.orders || '0') };
                secondaryMetrics = [
                    { label: 'Messages Sent', value: '0' },
                    { label: 'Recovery Rate', value: '0%' }
                ];
                break;
            case 'COD_CONFIRM':
                title = 'Order Confirmation';
                subtitle = 'Reduce RTO & build trust with automated order confirmations.';
                heroMetric = { label: 'Orders Confirmed', value: String(item.kpis?.orders || '0') };
                secondaryMetrics = [
                    { label: 'Messages Sent', value: '0' },
                    { label: 'Confirmation Rate', value: '0%' }
                ];
                break;
            case 'FULFILLMENT':
                title = 'Order Fulfillment';
                subtitle = 'Keep customers informed: packed, shipped, out for delivery.';
                heroMetric = { label: 'Orders Updated', value: String(item.kpis?.orders || '0') };
                secondaryMetrics = [
                    { label: 'Notifications Sent', value: '0' },
                    { label: 'Delivery Rate', value: '0%' }
                ];
                break;
            case 'UPSELL':
                title = 'Order Upsell';
                subtitle = 'Boost AOV with post-purchase personalized offers.';
                heroMetric = { label: 'Upsell Revenue', value: `₹${((item.kpis?.revenueMinor || 0) / 100).toFixed(2)}` };
                secondaryMetrics = [
                    { label: 'Offers Sent', value: '0' },
                    { label: 'Conversion Rate', value: '0%' }
                ];
                break;
            default:
                title = item.name;
                subtitle = '';
                heroMetric = { label: 'Value', value: '0' };
                secondaryMetrics = [];
        }
        
        return {
            id: item.id,
            type: item.type,
            title,
            subtitle,
            enabled: item.enabled,
            heroMetric,
            secondaryMetrics
        };
    });

    const isAllInactive = !loading && items.every(i => !i.enabled);

    function openWizard(type: string, isActive: boolean, id?: string) {
        // Keep styling; only behavior changes
        if (type === 'ACR') {
            if (isActive) nav(`/new/automations/acr/configure/${id || ''}`);
            else nav('/new/automations/acr/setup');
            return;
        }
        if (type === 'COD_CONFIRM') {
            if (isActive) nav(`/new/automations/order-confirmation/configure/${id || ''}`);
            else nav('/new/automations/order-confirmation/setup');
            return;
        }
        if (type === 'UPSELL') {
            if (isActive) nav(`/new/automations/order-upsell/configure/${id || ''}`);
            else nav('/new/automations/order-upsell/setup');
            return;
        }
        // For types like FULFILLMENT, show a coming soon message
        setToast('Coming soon!');
    }

    return (
        <Frame>
            <Page title="Automations">
                <Layout>
                    <Layout.Section>
                        <ValueSummary
                            loading={loading}
                            valueMinor={summary.totalRevenueMinor ?? 0}
                            orders={summary.totalOrders ?? 0}
                            currency="INR"
                            inactiveHint="Activate an automation to see your results."
                        />
                    </Layout.Section>

                    {error && (
                        <Layout.Section>
                            <Text as="p" tone="critical">{String(error && typeof error === 'object' && 'message' in error ? error.message : error)}</Text>
                        </Layout.Section>
                    )}

                    <Layout.Section>
                        <AutoGrid>
                            {automationCards.map((a) => (
                                <AutomationCard
                                    key={a.id}
                                    title={a.title}
                                    subtitle={a.subtitle}
                                    enabled={a.enabled}
                                    disabled={a.type === 'FULFILLMENT'} // Disable the toggle for Fulfillment
                                    heroMetric={a.heroMetric}
                                    secondaryMetrics={a.secondaryMetrics}
                                    currency="INR"
                                    primaryLabel={a.enabled ? 'Configure' : 'Set up'}
                                    onPrimary={() => openWizard(a.type, a.enabled, a.id)}
                                    onToggle={async (checked) => {
                                        if (a.type === 'FULFILLMENT') {
                                            setToast('Coming soon!');
                                            return;
                                        }
                                        // Update via API and refresh
                                        await setEnabled(a.id, checked);
                                        setToast(checked ? `${a.title} enabled` : `${a.title} disabled`);
                                    }}
                                />
                            ))}
                        </AutoGrid>
                    </Layout.Section>

                    {isAllInactive && (
                        <Layout.Section>
                            <Text as="p" tone="subdued">
                                Tip: Start with Abandoned Cart Recovery to recover lost sales automatically.
                            </Text>
                        </Layout.Section>
                    )}
                </Layout>
            </Page>

            {!!toast && <Toast content={toast} onDismiss={() => setToast(null)} />}
        </Frame>
    );
}

function labelFor(type: string) {
    switch (type) {
        case 'ACR': return 'Abandoned Cart Recovery';
        case 'COD_CONFIRM': return 'COD Confirmation';
        case 'FULFILLMENT': return 'Fulfillment Updates';
        case 'UPSELL': return 'Order Upsell';
        default: return type || 'Automation';
    }
}

function copyFor(type: string) {
    switch (type) {
        case 'ACR': return 'Recover lost sales automatically with timely nudges.';
        case 'COD_CONFIRM': return 'Reduce RTO & build trust with automated order confirmations.';
        case 'FULFILLMENT': return 'Keep customers informed: packed, shipped, out for delivery.';
        case 'UPSELL': return 'Boost AOV with post-purchase personalized offers.';
        default: return '';
    }
}