// src/components/dashboard/DateRangeModal.tsx
import React from 'react';
import { Modal, DatePicker, Scrollable, BlockStack, Text } from '@shopify/polaris';

export default function DateRangeModal({
  open,
  onClose,
  month,
  year,
  selected,
  onMonthChange,
  onSelected,
}: {
  open: boolean;
  onClose: () => void;
  month: number;
  year: number;
  selected: { start?: Date; end?: Date };
  onMonthChange: (m: number, y: number) => void;
  onSelected: (start: Date, end: Date) => void;
}) {
  return (
    <Modal open={open} onClose={onClose} title="Select date range" primaryAction={{content: 'Done', onAction: onClose}}>
      <Modal.Section>
        <BlockStack gap="200">
          <Text as="p" tone="subdued" variant="bodySm">
            Pick a custom range to filter the dashboard metrics.
          </Text>
          <Scrollable shadow style={{ maxHeight: 360 }}>
            <DatePicker
              month={month}
              year={year}
              onChange={(value) => {
                const s = value?.start ?? selected.start ?? new Date();
                const e = value?.end ?? selected.end ?? s;
                onSelected(s, e);
              }}
              onMonthChange={onMonthChange}
              selected={{
                start: selected.start ?? new Date(),
                end: selected.end ?? new Date(),
              }}
              allowRange
              multiMonth
            />
          </Scrollable>
        </BlockStack>
      </Modal.Section>
    </Modal>
  );
}