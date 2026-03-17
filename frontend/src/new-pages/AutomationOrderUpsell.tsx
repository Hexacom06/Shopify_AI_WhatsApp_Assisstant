import React from 'react';
import { Page, Layout, Frame, Toast } from '@shopify/polaris';
import { useNavigate, useParams } from 'react-router-dom';
import { useOrderUpsellFlow } from '../hooks/useOrderUpsellFlow';
import OrderUpsellSettingsForm from '../components/upsell/OrderUpsellSettingsForm';
import PhonePreview, { PhonePreviewButton } from '../components/PhonePreview';

export default function AutomationOrderUpsell() {
    const { id } = useParams();
    const nav = useNavigate();
    const { settings, setSettings, saveOnly, activate, loading } = useOrderUpsellFlow(id || 'upsell');
    const [toast, setToast] = React.useState<string | null>(null);

    const isSetup = !settings.enabled;
    const primaryLabel = isSetup ? 'Save and Activate' : 'Save';

    async function handlePrimary() {
        if (isSetup) {
            await activate(settings);
            nav('/new/automations', { state: { toast: 'Order Upsell flow is now active.' }, replace: true });
        } else {
            await saveOnly(settings);
            nav('/new/automations', { state: { toast: 'Your Order Upsell settings have been saved.' }, replace: true });
        }
    }

    const previewButtons: PhonePreviewButton[] = React.useMemo(() => {
        const btns: PhonePreviewButton[] = [];
        settings.buttons?.forEach((btn) => {
            if (btn.title) btns.push({ text: btn.title, type: 'URL' });
        });
        settings.quickReplies?.forEach((reply) => {
            if (reply) btns.push({ text: reply, type: 'QUICK_REPLY' });
        });
        return btns;
    }, [settings.buttons, settings.quickReplies]);

    const previewImage = React.useMemo(() => {
        if (settings.imageType === 'custom' && settings.imageUrl) {
            return settings.imageUrl;
        }
        return undefined;
    }, [settings.imageType, settings.imageUrl]);

    return (
        <Frame>
            <Page title="Order Upsell"
                primaryAction={{ content: primaryLabel, onAction: handlePrimary, loading }}
                secondaryActions={[{ content: 'Back to Automations', onAction: () => nav('/new/automations') }]}
            >
                <Layout>
                    <Layout.Section variant="oneHalf">
                        <OrderUpsellSettingsForm value={settings} onChange={setSettings} />
                    </Layout.Section>

                    <Layout.Section variant="oneThird">
                        <PhonePreview
                            message={settings.message.replace('{{customer_first_name}}', 'John')}
                            imageSrc={previewImage}
                            buttons={previewButtons}
                            footer={settings.footer}
                        />
                    </Layout.Section>
                </Layout>
            </Page>

            {toast && <Toast content={toast} onDismiss={() => setToast(null)} />}
        </Frame>
    );
}
