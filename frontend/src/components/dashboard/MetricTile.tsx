// src/components/dashboard/MetricTile.tsx
import React from 'react';
import { LegacyCard, Text, BlockStack } from '@shopify/polaris';

export default function MetricTile({
  title,
  value,
  hint,
}: {
  title: string;
  value: React.ReactNode;
  hint?: React.ReactNode;
}) {
  return (
    <LegacyCard sectioned>
      <BlockStack gap="100">
        <Text as="h3" variant="headingSm">{title}</Text>
        <Text as="p" variant="heading2xl">{value}</Text>
        {hint ? <Text as="p" tone="subdued" variant="bodySm">{hint}</Text> : null}
      </BlockStack>
    </LegacyCard>
  );
}