// src/components/dashboard/HeaderControls.tsx
import React from 'react';
import { InlineStack, Select, Button, Box, Icon } from '@shopify/polaris';
import { CalendarIcon, ExportIcon } from '@shopify/polaris-icons';

export type PresetKey = 'today' | 'yesterday' | 'last7' | 'last30' | 'thisMonth';

export default function HeaderControls({
  msgType,
  onMsgType,
  onOpenDate,
  onPreset,
  onExport,
}: {
  msgType: string;
  onMsgType: (v: string) => void;
  onOpenDate: () => void;
  onPreset: (p: PresetKey) => void;
  onExport: () => void;
}) {
  return (
    <InlineStack align="space-between" blockAlign="center">
      <InlineStack gap="300" blockAlign="center">
        <Select
          labelHidden
          label="Filter"
          options={[
            { label: 'All messages', value: 'all' },
            { label: 'Sales', value: 'sales' },
            { label: 'Support', value: 'support' },
          ]}
          value={msgType}
          onChange={onMsgType}
        />
        <InlineStack gap="200">
          {[
            { key: 'today', label: 'Today' },
            { key: 'yesterday', label: 'Yesterday' },
            { key: 'last7', label: 'Last 7 days' },
            { key: 'last30', label: 'Last 30 days' },
            { key: 'thisMonth', label: 'This month' },
          ].map((p) => (
            <Button key={p.key} onClick={() => onPreset(p.key as PresetKey)} variant="secondary">
              {p.label}
            </Button>
          ))}
          <Button icon={<Icon source={CalendarIcon} />} onClick={onOpenDate}>
            Custom
          </Button>
        </InlineStack>
      </InlineStack>

      <Box>
        <Button icon={<Icon source={ExportIcon} />} variant="secondary" onClick={onExport}>
          Export
        </Button>
      </Box>
    </InlineStack>
  );
}