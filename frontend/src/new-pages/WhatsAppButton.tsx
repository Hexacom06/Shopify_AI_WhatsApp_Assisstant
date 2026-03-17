// frontend/src/pages/WhatsAppButton.tsx
import React, { useMemo } from 'react';
import { Page, Layout, Button, Banner, Text } from '@shopify/polaris';
import { useAppBridge } from '@shopify/app-bridge-react';
import { Redirect } from '@shopify/app-bridge/actions';

import { useWhatsAppButton } from '../hooks/useWhatsAppButton';
import GeneralCard from '../components/whatsapp/GeneralCard';
import AppearanceCard from '../components/whatsapp/AppearanceCard';
import ContentCard from '../components/whatsapp/ContentCard';
import BehaviorCard from '../components/whatsapp/BehaviorCard';
import PreviewPane from '../components/whatsapp/PreviewPane';

function ActionBar({
  onSave,
  onDiscard,
}: {
  onSave: () => void;
  onDiscard: () => void;
}) {
  return (
    <div className="sticky bottom-0 z-10 -mx-4 -mb-4 border-t bg-white p-4">
      <div className="mx-auto flex max-w-6xl justify-end gap-4">
        <Button onClick={onDiscard}>Discard</Button>
        <Button variant="primary" onClick={onSave}>
          Save changes
        </Button>
      </div>
    </div>
  );
}

/** Build a Theme Editor deep link that preselects your app-embed block.
 *  IMPORTANT: since your extension file is a **block** (`blocks/wa-chat-embed.liquid`),
 *  the activateAppId must be `${APP_KEY}/blocks/wa-chat-embed`
 */
const APP_KEY =
  (import.meta as any).env?.VITE_SHOPIFY_API_KEY ||
  'ff386d63e19883d46497389f4ffe7faf'; // fallback only; prefer env
const EMBED_BLOCK_HANDLE = 'wa-chat-embed';

function themeEditorAdminPath(themeId?: number | null) {
  const id = themeId ? String(themeId) : 'current';
  // IMPORTANT: blocks/<handle> (not app_embeds)
  return `/admin/themes/${id}/editor?context=apps`;
}

export default function WhatsAppButtonPage() {
  const app = useAppBridge();
  const {
    settings,
    dispatch,
    isDirty,
    saveSettings,
    discardChanges,
    // If your hook returns themeId from /embed-status, you can plumb it here:
    // themeId,
  } = useWhatsAppButton();

  // If you have themeId in the hook, pass it in below instead of undefined.
  const adminPath = useMemo(() => themeEditorAdminPath(undefined), []);

  const openThemeEditor = () => {
    try {
      if (app) {
        Redirect.create(app).dispatch(Redirect.Action.ADMIN_PATH, adminPath);
      } else {
        // Fallback if App Bridge context is missing for some reason
        window.top?.location.assign(adminPath);
      }
    } catch {
      window.top?.location.assign(adminPath);
    }
  };

  const dimmed = !settings.isEnabled;

  return (
    <>
      <Page title="WhatsApp Button">
        {/* Dim the entire UI when embed is OFF */}
        <div className={dimmed ? 'pointer-events-none opacity-40' : ''}>
          <Layout>
            <Layout.Section>
              <GeneralCard settings={settings} dispatch={dispatch} />
              <AppearanceCard settings={settings} dispatch={dispatch} />
              <ContentCard settings={settings} dispatch={dispatch} />
              <BehaviorCard settings={settings} dispatch={dispatch} />
            </Layout.Section>

            <Layout.Section variant="oneThird">
              <PreviewPane settings={settings} />
            </Layout.Section>
          </Layout>
        </div>
      </Page>

      {isDirty && (
        <ActionBar onSave={saveSettings} onDiscard={discardChanges} />
      )}

      {/* Overlay + Banner only when the embed is OFF */}
      {dimmed && (
        <>
          {/* Click-catcher overlay */}
          <div
            className="fixed inset-0 z-40 bg-black/40 backdrop-blur-[1px]"
            aria-hidden="true"
          />
          {/* Top banner prompting to enable */}
          <div className="fixed top-0 inset-x-0 z-50">
            <div className="mx-auto max-w-6xl px-4 pt-4">
              <Banner
                tone="warning"
                title="Enable the WhatsApp Button on your theme"
                action={{ content: 'Open Theme Editor', onAction: openThemeEditor }}
              >
                <Text as="p">
                  The theme app block is currently turned off. Click{' '}
                  <strong>Open Theme Editor</strong>, then toggle{' '}
                  <em>“WhatsApp Chat Button”</em> on and save.
                </Text>
              </Banner>
            </div>
          </div>
        </>
      )}
    </>
  );
}
