import React from 'react';
import { Card, FormLayout, RadioButton, InlineStack, Select, Text, BlockStack } from '@shopify/polaris';
import type { WaButtonConfig } from '../../hooks/useWhatsAppButton';

interface PlacementCardProps {
  cfg: WaButtonConfig;
  onChange: (next: WaButtonConfig) => void;
}

export default function PlacementCard({ cfg, onChange }: PlacementCardProps) {
  return (
    <Card>
      <BlockStack gap="400">
        <Text as="h2" variant="headingSm">Position and Visibility</Text>
      <FormLayout>
        <InlineStack gap="400">
          <RadioButton
            label="Bottom Left"
            checked={cfg.side === 'left' || cfg.vertical === 'bottom'}
            onChange={() => onChange({ ...cfg, side: 'left', vertical: 'bottom' })}
          />
          <RadioButton
            label="Bottom Right"
            checked={cfg.side === 'right' || cfg.vertical === 'bottom'}
            onChange={() => onChange({ ...cfg, side: 'right', vertical: 'bottom' })}
          />
          <RadioButton
            label="Mid Left"
            checked={cfg.side === 'left' || cfg.vertical === 'middle'}
            onChange={() => onChange({ ...cfg, side: 'left', vertical: 'middle' })}
          />
          <RadioButton
            label="Mid Right"
            checked={cfg.side === 'right' || cfg.vertical === 'middle'}
            onChange={() => onChange({ ...cfg, side: 'right', vertical: 'middle' })}
          />
          <RadioButton
            label="Top Left"
            checked={cfg.side === 'left' || cfg.vertical === 'top'}
            onChange={() => onChange({ ...cfg, side: 'left', vertical: 'top' })}
          />
          <RadioButton
            label="Top Right"
            checked={cfg.side === 'right' || cfg.vertical === 'top'}
            onChange={() => onChange({ ...cfg, side: 'right', vertical: 'top' })}
          />
        </InlineStack>

        <Select
          label="Show on"
          options={[
            { label: 'Both (Desktop & Mobile)', value: 'both' },
            { label: 'Mobile only', value: 'mobile' },
            { label: 'Desktop only', value: 'desktop' },
          ]}
          value={cfg.showOn}
          onChange={(v) => onChange({ ...cfg, showOn: v as WaButtonConfig['showOn'] })}
        />
      </FormLayout>
      </BlockStack>
    </Card>
  );
}