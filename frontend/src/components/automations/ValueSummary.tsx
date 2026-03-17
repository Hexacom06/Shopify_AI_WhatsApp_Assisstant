// src/components/automations/ValueSummary.tsx
import React from 'react';
import { Card, Text, BlockStack, InlineStack, SkeletonBodyText } from '@shopify/polaris';

export default function ValueSummary({
  currency,
  valueMinor,
  orders,
  loading,
  inactiveHint,
}: {
  currency?: string;
  valueMinor?: number;
  orders?: number;
  loading?: boolean;
  inactiveHint?: string;
}) {
  if (loading) {
    return (
      <Card>
        <div style={{ padding: '16px' }}>
          <SkeletonBodyText lines={2} />
        </div>
      </Card>
    );
  }

  const isInactive = !valueMinor && !orders;
  return (
    <Card>
      <div style={{ padding: '16px' }}>
        <BlockStack gap="100">
          <Text as="h2" variant="headingSm">Automations Value</Text>
          <InlineStack gap="400" blockAlign="center">
            <Text as="p" variant="heading2xl">
              {valueMinor != null ? `${(valueMinor / 100).toFixed(2)} ${currency ?? 'INR'}` : '—'}
            </Text>
            <Text as="p" tone="subdued">
              {orders != null ? (orders > 0 ? `${orders} orders influenced` : 'Awaiting first influenced order') : ''}
            </Text>
          </InlineStack>
          {isInactive && (
            <Text as="p" tone="subdued">
              {inactiveHint ?? 'Activate an automation to see your results.'}
            </Text>
          )}
        </BlockStack>
      </div>
    </Card>
  );
}