import React from 'react';
import { Card, FormLayout, RadioButton, Text, BlockStack, InlineStack, Tooltip, Icon } from '@shopify/polaris';
import { InfoIcon } from '@shopify/polaris-icons';
import { WidgetSettings, DeviceDisplay, WhatsAppType } from '../../types/widget';

const DEVICE_OPTIONS: { label: string; value: DeviceDisplay }[] = [
  { label: 'Both', value: 'both' },
  { label: 'Desktop', value: 'desktop' },
  { label: 'Mobile', value: 'mobile' },
];

const WHATSAPP_TYPE_OPTIONS: { label: string; value: WhatsAppType }[] = [
    { label: 'WhatsApp Web', value: 'web' },
    { label: 'WhatsApp Desktop', value: 'desktop' },
];

interface BehaviorCardProps {
  settings: WidgetSettings;
  dispatch: React.Dispatch<any>;
}

export default function BehaviorCard({ settings, dispatch }: BehaviorCardProps) {
  const dispatchField = (field: keyof WidgetSettings) => (value: any) => {
    dispatch({ type: 'SET_FIELD', field, value });
  };

  return (
    <Card>
      <BlockStack gap="400">
        <Text as="h2" variant="headingSm">Button Behavior</Text>
        <FormLayout>
          <div>
            <Text as="p" variant="bodyMd">Device Display</Text>
            <InlineStack gap="400">
              {DEVICE_OPTIONS.map((opt) => (
                <RadioButton
                  key={opt.value}
                  label={opt.label}
                  checked={settings.deviceDisplay === opt.value}
                  onChange={() => dispatchField('deviceDisplay')(opt.value)}
                />
              ))}
            </InlineStack>
          </div>
          <div>
            <InlineStack gap="100" align="start">
              <Text as="p" variant="bodyMd">WhatsApp Type</Text>
              <Tooltip content="If the user is on a desktop, this determines whether the button takes them to WhatsApp Desktop or Web.">
                <Icon source={InfoIcon} />
              </Tooltip>
            </InlineStack>
            <InlineStack gap="400">
                {WHATSAPP_TYPE_OPTIONS.map((opt) => (
                    <RadioButton
                        key={opt.value}
                        label={opt.label}
                        checked={settings.whatsAppType === opt.value}
                        onChange={() => dispatchField('whatsAppType')(opt.value)}
                    />
                ))}
            </InlineStack>
          </div>
        </FormLayout>
      </BlockStack>
    </Card>
  );
}