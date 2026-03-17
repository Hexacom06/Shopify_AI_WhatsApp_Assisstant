// src/components/acr/MessageTouchForm.tsx
import React from 'react';
import {
  TextField,
  Select,
  Text,
  InlineStack,
  Box,
  BlockStack,
  Button,
  Banner,
} from '@shopify/polaris';

const TIME_UNITS = [
  { label: 'Minutes', value: 'minutes' },
  { label: 'Hours', value: 'hours' },
  { label: 'Days', value: 'days' },
];

const SHORT_CODES = [
  { name: 'Customer First Name', value: '{{customer_first_name}}' },
  { name: 'Order Items', value: '{{order_items}}' },
  { name: 'Total Price', value: '{{total_price}}' },
];

type MessageSettings = {
  delayValue: number;
  delayUnit: 'minutes' | 'hours' | 'days';
  message: string;
};

type Props = {
  value: MessageSettings;
  onChange: (next: MessageSettings) => void;
};

export default function MessageTouchForm({ value, onChange }: Props) {
  function update<K extends keyof MessageSettings>(k: K, v: MessageSettings[K]) {
    onChange({ ...value, [k]: v });
  }

  function handleShortCodeClick(code: string) {
    update('message', value.message + ` ${code} `);
  }

  const endsWithShortCode = SHORT_CODES.some(sc => value.message.trim().endsWith(sc.value));

  return (
    <BlockStack gap="400">
      <InlineStack gap="300" align="start">
        <Box minWidth="160px">
          <Text as="h4" variant="headingSm">Time Sent After</Text>
          <TextField
            labelHidden
            label="Delay value"
            type="number"
            min={0}
            value={String(value.delayValue)}
            onChange={(v) => update('delayValue', Number(v))}
            autoComplete="off"
          />
        </Box>
        <Box minWidth="180px">
          <Text as="h4" variant="headingSm">Unit</Text>
          <Select
            label="Unit"
            labelHidden
            options={TIME_UNITS}
            value={value.delayUnit}
            onChange={(v) => update('delayUnit', v as 'minutes' | 'hours' | 'days')}
          />
        </Box>
      </InlineStack>

      <div>
        <Text as="h4" variant="headingSm">Message</Text>
        <TextField
          labelHidden
          label="Message"
          value={value.message}
          onChange={(v) => update('message', v)}
          multiline={6}
          autoComplete="off"
        />
        {endsWithShortCode && (
            <Banner tone="warning">
                Message should not end with short codes. Add text at the end.
            </Banner>
        )}
        <Box paddingBlockStart="200">
          <InlineStack gap="200" wrap={false}>
            <Text as="p" tone="subdued">Short codes:</Text>
            {SHORT_CODES.map(sc => (
              <Button key={sc.value} size="slim" onClick={() => handleShortCodeClick(sc.value)}>
                {sc.name}
              </Button>
            ))}
          </InlineStack>
        </Box>
        <Text as="p" tone="subdued" variant="bodySm">
          You don't need to include the checkout link in the text. The default Complete Checkout button already contains the checkout link.
        </Text>
      </div>
    </BlockStack>
  );
}
