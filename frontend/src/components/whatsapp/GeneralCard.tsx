import React from 'react';
import { Card, FormLayout, Button, Select, TextField, Text, BlockStack } from '@shopify/polaris';
import { WidgetSettings } from '../../types/widget';
import countries from './countries.json';
import { useWhatsAppButton } from '../../hooks/useWhatsAppButton';

const countryOptions = countries.map(c => ({
  label: `${c.flag} ${c.name} (${c.dial_code})`,
  value: c.dial_code,
}));

interface GeneralCardProps {
  settings: WidgetSettings;
  dispatch: React.Dispatch<any>;
}

export default function GeneralCard({ settings, dispatch }: GeneralCardProps) {
  const dispatchField = (field: keyof WidgetSettings) => (value: any) => {
    dispatch({ type: 'SET_FIELD', field, value });
  };


  return (
    <Card>
      <BlockStack gap="400">
        <Text as="h2" variant="headingSm">General Settings</Text>
        <FormLayout>
          <FormLayout.Group condensed>
            <Select
              label="Country code"
              options={countryOptions}
              value={settings.countryCode}
              onChange={dispatchField('countryCode')}
            />
            <TextField
              label="Phone number"
              value={settings.phoneNumber}
              onChange={dispatchField('phoneNumber')}
              autoComplete="tel"
              requiredIndicator
            />
          </FormLayout.Group>
        </FormLayout>
      </BlockStack>
    </Card>
  );
}