// src/components/dashboard/KpiGrid.tsx
import React from 'react';
import { InlineGrid } from '@shopify/polaris';

export default function KpiGrid({ children }: React.PropsWithChildren) {
  return (
    <InlineGrid columns={{ xs: 1, sm: 2, md: 3 }} gap="400">
      {children}
    </InlineGrid>
  );
}