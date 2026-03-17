import React, { useRef } from 'react';
import { Card, FormLayout, RadioButton, InlineStack, Text, BlockStack, Button, TextField } from '@shopify/polaris';
import { WidgetSettings, WidgetShape, WidgetSize } from '../../types/widget';
import IconSelectorGrid from './IconSelectorGrid';
import VisualPositionSelector from './VisualPositionSelector';

const SIZES: { value: WidgetSize; label: string }[] = [
  { value: 'sm', label: 'Small' },
  { value: 'md', label: 'Medium' },
  { value: 'lg', label: 'Large' },
  { value: 'xl', label: 'XL' },
  { value: 'xxl', label: 'XXL' },
];

const SHAPES: { value: WidgetShape; label: string }[] = [
  { value: 'circle', label: 'Circle' },
  { value: 'square', label: 'Square' },
  { value: 'pill', label: 'Pill' },
];

interface AppearanceCardProps {
  settings: WidgetSettings;
  dispatch: React.Dispatch<any>;
}

export default function AppearanceCard({ settings, dispatch }: AppearanceCardProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const dispatchField = (field: keyof WidgetSettings) => (value: any) => {
    dispatch({ type: 'SET_FIELD', field, value });
  };

  const handleUploadClick = () => {
    fileInputRef.current?.click();
  };

  return (
    <Card>
      <BlockStack gap="400">
        <Text as="h2" variant="headingSm">Customize Appearance</Text>
        <FormLayout>
          <TextField
            label="Button label"
            maxLength={20}
            value={settings.buttonLabel}
            onChange={dispatchField('buttonLabel')}
            autoComplete="off"
          />
          <Text as="p" variant="bodyMd">Size</Text>
          <InlineStack gap="400">
            {SIZES.map((s) => (
              <RadioButton
                key={s.value}
                label={s.label}
                checked={settings.size === s.value}
                onChange={() => dispatchField('size')(s.value)}
              />
            ))}
          </InlineStack>
          {/* <Text as="p" variant="bodyMd">Shape</Text>
          <InlineStack gap="400">
            {SHAPES.map((s) => (
              <RadioButton
                key={s.value}
                label={s.label}
                checked={settings.shape === s.value}
                onChange={() => dispatchField('shape')(s.value)}
              />
            ))}
          </InlineStack> */}
          <Text as="p" variant="bodyMd">Button Icon</Text>
          <IconSelectorGrid settings={settings} dispatch={dispatch} />
          {/* <div className="mt-2">
            <input type="file" ref={fileInputRef} style={{ display: 'none' }} accept="image/*" />
            <Button onClick={handleUploadClick}>
              Upload Your Own
            </Button>
          </div> */}
          <Text as="p" variant="bodyMd">Location on Page (Both Desktop & Mobile)</Text>
          <VisualPositionSelector settings={settings} dispatch={dispatch} />
        </FormLayout>
      </BlockStack>
    </Card>
  );
}