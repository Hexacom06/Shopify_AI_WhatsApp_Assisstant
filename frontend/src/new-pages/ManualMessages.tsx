import React, { useState, useCallback, useEffect } from 'react';
import {
  Page, Layout, Card, ButtonGroup, Button, BlockStack, Banner, Box, Text,
  Spinner, Frame, Toast
} from '@shopify/polaris';
import StatsHeader from '../components/manual-messages/StatsHeader';
import ControlsBar from '../components/manual-messages/ControlsBar';
import MessagesTable from '../components/manual-messages/MessagesTable';
import Pagination from '../components/manual-messages/Pagination';
import { useManualMessages } from '../hooks/useManualMessages';
import TemplateEditorModal from '../components/manual-messages/TemplateEditorModal';
import PageHeader from '../components/shared/PageHeader';

// template helpers already present in your app
import { useTemplate } from '../hooks/useTemplate';
import { PLACEHOLDER_KEYS } from '../utils/placeholderDocs';

function LoadingBlank() {
  return (
    <div style={{ minHeight: 260, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <Spinner accessibilityLabel="Loading" size="large" />
    </div>
  );
}

export default function ManualMessages() {
  const [modalOpen, setModalOpen] = useState(false);
  const [showToast, setShowToast] = useState(false);

  const {
    stats, activeTab, setActiveTab,
    filters, setFilters,
    channel, setChannel,
    rows, loading, hasMore, loadMore, refresh, sendMessage,
    templates, defaults,
  } = useManualMessages();

  // Toast lifecycle – show while loading, fade out after
  useEffect(() => {
    if (loading) setShowToast(true);
    else {
      const t = setTimeout(() => setShowToast(false), 300);
      return () => clearTimeout(t);
    }
  }, [loading]);

  // Safety: guard templates during initial render
  const safeTemplates = templates ?? { acr: defaults.acr, orders: defaults.orders };

  const acrTpl   = useTemplate('acr');
  const orderTpl = useTemplate('order');

  const handleEditTemplate = () => setModalOpen(true);

  const TABS = [
    { id: 'acr', content: 'Abandoned Cart Recovery' },
    { id: 'orders', content: 'Order Message' },
  ];

  const selectedTabIdx = TABS.findIndex((t) => t.id === activeTab);
  const handleTabChange = useCallback(
    (index: number) => setActiveTab(TABS[index].id as any),
    [],
  );

  const currentType = activeTab === 'orders' ? 'order' : 'acr';
  const modalInitialContent =
    currentType === 'order'
      ? (orderTpl.content || safeTemplates.orders || defaults.orders)
      : (acrTpl.content   || safeTemplates.acr    || defaults.acr);

  const handleSaveTemplate = async (newContent: string) => {
    if (currentType === 'order') {
      await orderTpl.save(newContent, PLACEHOLDER_KEYS);
    } else {
      await acrTpl.save(newContent, PLACEHOLDER_KEYS);
    }
    setModalOpen(false);
  };

  return (
    <Page>
      <PageHeader title="Manual Messages" />
      <Layout>
        <Layout.Section>
          <BlockStack gap="400">
            <StatsHeader stats={stats} />

            <Card>
              <Box paddingBlockEnd="400">
                <div style={{ display: 'flex', justifyContent: 'center' }}>
                  <ButtonGroup>
                    <Button
                      pressed={activeTab === 'acr'}
                      onClick={() => setActiveTab('acr')}
                    >
                      Abandoned Cart Recovery
                    </Button>
                    <Button
                      pressed={activeTab === 'orders'}
                      onClick={() => setActiveTab('orders')}
                    >
                      Order Message
                    </Button>
                  </ButtonGroup>
                </div>
              </Box>

              <Box padding="400">
                <BlockStack gap="400">
                  {activeTab === 'acr' && (
                    <Banner title="Welcome to your Abandoned Cart Recovery Page!" tone="info">
                      <BlockStack gap="200">
                        <Text as="p" variant="bodyMd">
                          This tool allows you to recover abandoned carts. For each cart, simply click 'Send Message'
                          to forward a pre-filled message to the customer with a link back to their checkout.
                        </Text>
                        <Text as="p" variant="bodyMd">
                          Using WhatsApp for direct communication significantly enhances the likelihood of finalizing otherwise lost sales.
                        </Text>
                      </BlockStack>
                    </Banner>
                  )}

                  {activeTab === 'orders' && (
                    <Banner title="Welcome to your Order Messages Page!" tone="info">
                      <p>
                        This tool allows you to send order confirmation messages to your customers. For each order, simply click 'Send Message'
                        to forward a pre-filled message to the customer with their order details.
                      </p>
                    </Banner>
                  )}

                  <ControlsBar
                    filters={filters}
                    onFiltersChange={setFilters}
                    channel={channel}
                    onChannel={setChannel}
                    onRefresh={refresh}
                    onEditTemplate={handleEditTemplate}
                    tab={activeTab}
                  />

                  {/* Blank screen while loading; render table only when fresh rows are ready */}
                  {loading ? (
                    <LoadingBlank />
                  ) : (
                    <MessagesTable
                      rows={rows}
                      loading={false}
                      onSend={sendMessage}
                      tab={activeTab}
                    />
                  )}

                  {!loading && hasMore && (
                    <Pagination onLoadMore={loadMore} loading={false} />
                  )}
                </BlockStack>
              </Box>
            </Card>

            {activeTab === 'orders' && (
              <Banner title="Upgrade Your Plan to Unlock Automation Features! 🚀" tone="success" />
            )}
          </BlockStack>
        </Layout.Section>
      </Layout>

      <TemplateEditorModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={activeTab === 'acr' ? 'Edit ACR Template' : 'Edit Order Template'}
        template={modalInitialContent}
        onSave={handleSaveTemplate}
        defaultTemplate={activeTab === 'acr' ? defaults.acr : defaults.orders}
      />

      {/* Optional toast – subtle UX hint */}
      <Frame>
        {showToast && <Toast content="Refreshing…" duration={1000} onDismiss={() => setShowToast(false)} />}
      </Frame>
    </Page>
  );
}
