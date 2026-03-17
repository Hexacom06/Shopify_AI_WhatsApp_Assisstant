// src/new-pages/AutomationAcr.tsx
import React from 'react';
import { Page, Layout, Frame, Toast } from '@shopify/polaris';
import { useNavigate, useParams, useLocation } from 'react-router-dom';
import { useAcrFlow } from '../hooks/useAcrFlow';
import AcrSettingsForm from '../components/acr/AcrSettingsForm';
import PhonePreview, { PhonePreviewButton } from '../components/PhonePreview';

export default function AutomationAcr({ mode }: { mode?: 'setup' | 'configure' }) {
    const { id } = useParams();
    const nav = useNavigate();
    const loc = useLocation();
    const initialMode = mode || (loc.pathname.includes('/setup') ? 'setup' : 'configure');
    const { settings, setSettings, saveOnly, activate, loading } = useAcrFlow(id || 'acr');
    const [toast, setToast] = React.useState<string | null>(null);

    const isSetup = initialMode === 'setup' || !settings.enabled;
    const primaryLabel = isSetup ? 'Save and Activate' : 'Save';

    async function handlePrimary() {
        if (isSetup) {
            await activate(settings);
            nav('/new/automations', { state: { toast: 'Abandoned Cart Recovery is now active.' }, replace: true });
        } else {
            await saveOnly(settings);
            nav('/new/automations', { state: { toast: 'Your ACR settings have been saved.' }, replace: true });
        }
    }

    const previewButtons: PhonePreviewButton[] = React.useMemo(() => {
        const btns: PhonePreviewButton[] = [];
        if (settings.ctaText) {
            btns.push({ text: settings.ctaText, type: 'URL' });
        }
        settings.quickReplies?.forEach((text: string) => {
            if (text) btns.push({ text, type: 'QUICK_REPLY' });
        });
        return btns;
    }, [settings.ctaText, settings.quickReplies]);

    const previewImage = React.useMemo(() => {
        // Case 1: No image should be shown
        if (settings.imageType === 'none') {
            return undefined;
        }

        // Case 2: A valid custom URL is provided
        if (settings.imageType === 'custom' && settings.imageUrl) {
            return settings.imageUrl;
        }

        // Case 3 (Fallback): Dynamic image is selected OR custom image is selected but URL is empty.
        // In both scenarios, show a self-contained SVG placeholder that cannot be blocked by CSP.
        return 'data:image/svg+xml;utf8,<svg width="600" height="400" xmlns="http://www.w3.org/2000/svg"><rect width="100%" height="100%" fill="%23E5E7EB" /><text x="50%" y="50%" fill="%239CA3AF" dy=".3em" font-family="sans-serif" font-size="24" text-anchor="middle">Product Image</text></svg>';
    }, [settings.imageType, settings.imageUrl]);

    return (
        <Frame>
       <Page title="Abandoned Cart Recovery"
                primaryAction={{ content: primaryLabel, onAction: handlePrimary, loading }}
                secondaryActions={[{ content: 'Back to Automations', onAction: () => nav('/new/automations') }]}
            >
        <Layout>
          <Layout.Section variant="oneHalf">
            <AcrSettingsForm value={settings} onChange={setSettings} />
          </Layout.Section>

          <Layout.Section variant="oneThird">
            <PhonePreview
              message={settings.message.replace('{{customer_first_name}}', 'John')}
              imageSrc={previewImage}
              buttons={previewButtons}
            />
          </Layout.Section>
        </Layout>
      </Page>

      {toast && <Toast content={toast} onDismiss={() => setToast(null)} />}
    </Frame>
  );
}