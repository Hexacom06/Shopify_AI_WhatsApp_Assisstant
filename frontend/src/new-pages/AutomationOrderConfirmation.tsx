import React from 'react';
import { Page, Layout, Frame, Toast } from '@shopify/polaris';
import { useNavigate, useParams } from 'react-router-dom';
import { useOrderConfirmationFlow } from '../hooks/useOrderConfirmationFlow';
import OrderConfirmationSettingsForm from '../components/cod/OrderConfirmationSettingsForm';
import PhonePreview, { PhonePreviewButton } from '../components/PhonePreview';

export default function AutomationOrderConfirmation() {
    const { id } = useParams();
    const nav = useNavigate();
    const { settings, setSettings, saveOnly, activate, loading } = useOrderConfirmationFlow(id || 'cod');
    const [toast, setToast] = React.useState<string | null>(null);

    const isSetup = !settings.enabled;
    const primaryLabel = isSetup ? 'Save and Activate' : 'Save';

    async function handlePrimary() {
        if (isSetup) {
            await activate(settings);
            nav('/new/automations', { state: { toast: 'Order Confirmation flow is now active.' }, replace: true });
        } else {
            await saveOnly(settings);
            nav('/new/automations', { state: { toast: 'Your Order Confirmation settings have been saved.' }, replace: true });
        }
    }

    const previewButtons: PhonePreviewButton[] = React.useMemo(() => {
        const btns: PhonePreviewButton[] = [];
        if (settings.viewOrderButtonText) {
            btns.push({ text: settings.viewOrderButtonText, type: 'URL' });
        }
        settings.quickReplies?.forEach((reply) => {
            if (reply.title) btns.push({ text: reply.title, type: 'QUICK_REPLY' });
        });
        return btns;
    }, [settings.viewOrderButtonText, settings.quickReplies]);

    const previewImage = React.useMemo(() => {
        if (settings.imageType === 'custom' && settings.imageUrl) {
            return settings.imageUrl;
        }
        return undefined; // No image for 'none' or empty custom URL
    }, [settings.imageType, settings.imageUrl]);

    return (
        <Frame>
            <Page title="Order Confirmation"
                primaryAction={{ content: primaryLabel, onAction: handlePrimary, loading }}
                secondaryActions={[{ content: 'Back to Automations', onAction: () => nav('/new/automations') }]}
            >
                <Layout>
                    <Layout.Section variant="oneHalf">
                        <OrderConfirmationSettingsForm value={settings} onChange={setSettings} />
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
