// src/components/automations/AutoGrid.tsx
import React from 'react';
import { InlineGrid } from '@shopify/polaris';

export default function AutoGrid({ children }: React.PropsWithChildren) {
  return (
    <InlineGrid columns={{ xs: 1, sm: 2, lg: 3 }} gap="400">
      {children}
    </InlineGrid>
  );
}