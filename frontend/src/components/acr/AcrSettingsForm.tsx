// src/components/acr/AcrSettingsForm.tsx
import React from 'react';
import { 
  Card, 
  BlockStack, 
  TextField, 
  Select, 
  Text, 
  InlineStack, 
  Box, 
  ChoiceList, 
  Divider,
  Collapsible,
  Button,
  Checkbox,
  Tabs,
  Autocomplete,
  Tag,
} from '@shopify/polaris';
import type { AcrSettings } from '../../hooks/useAcrFlow';
import MessageTouchForm from './MessageTouchForm'; // Import the new component
import countries from '../whatsapp/countries.json';

type Props = {
  value: AcrSettings;
  onChange: (next: AcrSettings) => void;
};

const TIME_UNITS = [
  { label: 'Minutes', value: 'minutes' },
  { label: 'Hours', value: 'hours' },
  { label: 'Days', value: 'days' },
];

const ORDER_FILTER_OPTIONS = [
  { label: 'Equal To', value: 'equal' },
  { label: 'Less Than', value: 'less' },
  { label: 'Greater Than', value: 'greater' },
];

export default function AcrSettingsForm({ value, onChange }: Props) {
  const [selectedTab, setSelectedTab] = React.useState(0);
  const [countrySearch, setCountrySearch] = React.useState('');

  function update<K extends keyof AcrSettings>(k: K, v: AcrSettings[K]) {
    onChange({ ...value, [k]: v });
  }

  const handleTouch1Change = (touchValue: any) => {
    onChange({
      ...value,
      delayValue: touchValue.delayValue,
      delayUnit: touchValue.delayUnit,
      message: touchValue.message,
    });
  };

  const handleTouch2Change = (touchValue: any) => {
    onChange({
      ...value,
      touch2Settings: touchValue,
    });
  };
  
  const countriesString = value.countries.join(', ');
  const setCountriesString = (val: string) => {
    const countries = val.split(',').map(c => c.trim()).filter(Boolean);
    update('countries', countries);
  };

  const countryOptions = React.useMemo(() => {
    return countries
      .map(c => ({ label: `${c.flag} ${c.name}`, value: c.name }))
      .filter(opt => opt.label.toLowerCase().includes(countrySearch.toLowerCase()));
  }, [countrySearch]);

  const handleCountrySelection = (selected: string[]) => {
    update('countries', selected);
  };

  const removeCountry = (country: string) => () => {
    update('countries', value.countries.filter(c => c !== country));
  };

  const addButton = () => {
    if (value.buttons.length >= 2) return;
    const newButtons = [...value.buttons, { type: 'static', title: '', url: '' }];
    update('buttons', newButtons);
  };

  const updateButton = (index: number, field: 'title' | 'url', newValue: string) => {
    const newButtons = [...value.buttons];
    newButtons[index] = { ...newButtons[index], [field]: newValue, type: 'static' };
    update('buttons', newButtons);
  };

  const removeButton = (index: number) => {
    const newButtons = value.buttons.filter((_, i) => i !== index);
    update('buttons', newButtons);
  };

  const addQuickReply = () => {
    if (value.quickReplies.length >= 5) return;
    const newReplies = [...value.quickReplies, ''];
    update('quickReplies', newReplies);
  };

  const updateQuickReply = (index: number, newValue: string) => {
    const newReplies = [...value.quickReplies];
    newReplies[index] = newValue;
    update('quickReplies', newReplies);
  };

  const removeQuickReply = (index: number) => {
    const newReplies = value.quickReplies.filter((_, i) => i !== index);
    update('quickReplies', newReplies);
  };

  const TABS = [
    { id: 'touch-1', content: 'Touch 1' },
    { id: 'touch-2', content: 'Touch 2', disabled: !value.touch2Enabled }
  ];

  return (
    <BlockStack gap="400">
      <Card>
        <BlockStack>
            <Box paddingInline="400" paddingBlockStart="200">
                <InlineStack align="space-between" blockAlign="center">
                    <Text as="h2" variant="headingMd">Message Settings</Text>
                    <Checkbox
                        label="Enable Touch 2 (optional)"
                        checked={value.touch2Enabled}
                        onChange={(checked) => {
                            update('touch2Enabled', checked);
                            if (!checked) setSelectedTab(0);
                        }}
                    />
                </InlineStack>
            </Box>

            <Tabs tabs={TABS} selected={selectedTab} onSelect={setSelectedTab}>
                <div style={{ padding: '16px' }}>
                    {selectedTab === 0 && (
                        <MessageTouchForm
                            value={{
                                delayValue: value.delayValue,
                                delayUnit: value.delayUnit,
                                message: value.message
                            }}
                            onChange={handleTouch1Change}
                        />
                    )}
                    {selectedTab === 1 && (
                        <MessageTouchForm
                            value={value.touch2Settings}
                            onChange={handleTouch2Change}
                        />
                    )}
                </div>
            </Tabs>
        </BlockStack>

        <Divider />

        <div style={{ padding: '16px' }}>
          <BlockStack gap="400">
            <div>
              <Text as="h4" variant="headingSm">Footer (Optional)</Text>
              <TextField
                labelHidden
                label="Footer"
                value={value.footer}
                onChange={(v) => update('footer', v)}
                placeholder='To opt-out, Please reply "Stop"'
                autoComplete="off"
              />
            </div>

            <div>
              <Text as="h4" variant="headingSm">Discount code (Optional)</Text>
              <TextField
                labelHidden
                label="Discount code"
                value={value.discountCode}
                onChange={(v) => update('discountCode', v)}
                placeholder="e.g., SAVE5"
                autoComplete="off"
              />
              <Text as="p" tone="subdued">
                The discount will auto-apply when customer taps your checkout CTA.
              </Text>
            </div>

            <InlineStack gap="400" align="start">
              <Box minWidth="260px">
                <Text as="h4" variant="headingSm">Image Type</Text>
                <ChoiceList
                  title="Image Type"
                  titleHidden
                  choices={[
                    { label: 'Dynamic Product Image', value: 'dynamic' },
                    { label: 'Custom Image URL', value: 'custom' },
                    { label: 'No Image', value: 'none' },
                  ]}
                  selected={[value.imageType]}
                  onChange={(v) => update('imageType', v[0] as 'dynamic' | 'custom' | 'none')}
                />
              </Box>

              <Box minWidth="320px">
                <TextField
                  label="Image URL"
                  value={value.imageUrl}
                  onChange={(v) => update('imageUrl', v)}
                  placeholder="https://…"
                  autoComplete="off"
                  disabled={value.imageType !== 'custom'}
                />
              </Box>
            </InlineStack>
          </BlockStack>
        </div>
      </Card>

      <Card>
        <div style={{ padding: '16px' }}>
          <BlockStack gap="300">
            <Text as="h4" variant="headingSm">Buttons & Quick Replies</Text>
            
            <InlineStack gap="200">
              <Button onClick={addButton} disabled={value.buttons.length >= 2}>+ Static Button</Button>
              <Button onClick={addQuickReply} disabled={value.quickReplies.length >= 5}>+ Quick Reply</Button>
            </InlineStack>

            {/* Static buttons */}
            {value.buttons.map((button, i) => (
              <InlineStack key={i} gap="200" align="start">
                <Box minWidth="260px">
                  <TextField
                    label="Button Title"
                    value={button.title}
                    onChange={(v) => updateButton(i, 'title', v)}
                    autoComplete="off"
                  />
                </Box>
                <Box minWidth="320px">
                  <TextField
                    label="Button URL"
                    value={button.url}
                    onChange={(v) => updateButton(i, 'url', v)}
                    autoComplete="off"
                  />
                </Box>
                <Box>
                  <Button tone="critical" onClick={() => removeButton(i)}>
                    Delete
                  </Button>
                </Box>
              </InlineStack>
            ))}

            {/* Quick replies */}
            {value.quickReplies.map((reply, i) => (
              <InlineStack key={i} gap="200" align="start">
                <Box minWidth="320px">
                  <TextField
                    label="Quick Reply"
                    value={reply}
                    onChange={(v) => updateQuickReply(i, v)}
                    autoComplete="off"
                  />
                </Box>
                <Box>
                  <Button tone="critical" onClick={() => removeQuickReply(i)}>
                    Delete
                  </Button>
                </Box>
              </InlineStack>
            ))}
          </BlockStack>
        </div>
      </Card>

      <Card>
        <div style={{ padding: '16px' }}>
          <Collapsible id="advanced-settings" open>
            <BlockStack gap="400">
              <Text as="h3" variant="headingMd">Advanced Flow Settings</Text>

              <div>
                <Checkbox
                    label="Use dynamic targeting (24% better results)"
                    checked={value.useDynamicTargeting}
                    onChange={(checked) => update('useDynamicTargeting', checked)}
                />
                <Text as="p" tone="subdued">
                    Dynamic targeting chooses the best performing template as per customer context. Your message template is used as a fallback.
                </Text>
              </div>

              <div>
                <Checkbox
                  label="Respect quiet hours (Recommended)"
                  checked={value.respectQuietHours}
                  onChange={(checked) => update('respectQuietHours', checked)}
                  helpText="Messages will not be sent during the specified time range to avoid disturbing customers."
                />
                <Collapsible
                  open={value.respectQuietHours}
                  id="quiet-hours-collapsible"
                  transition={{ duration: '500ms', timingFunction: 'ease-in-out' }}
                >
                  <Box paddingBlockStart="300">
                    <InlineStack gap="300">
                      <TextField
                        label="Start time"
                        value={value.quietHours.start}
                        onChange={(v) => update('quietHours', { ...value.quietHours, start: v })}
                        autoComplete="off"
                      />
                      <TextField
                        label="End time"
                        value={value.quietHours.end}
                        onChange={(v) => update('quietHours', { ...value.quietHours, end: v })}
                        autoComplete="off"
                      />
                    </InlineStack>
                  </Box>
                </Collapsible>
              </div>

              <div>
                <Text as="h4" variant="headingSm">Countries filter</Text>
                <Autocomplete
                  allowMultiple
                  options={countryOptions}
                  selected={value.countries}
                  textField={
                    <Autocomplete.TextField
                      onChange={setCountrySearch}
                      label="Countries"
                      labelHidden
                      value={countrySearch}
                      placeholder="e.g., United States, India"
                      autoComplete="off"
                    />
                  }
                  onSelect={handleCountrySelection}
                  listTitle="Suggested countries"
                />
                <Box paddingBlockStart='200'>
                  <InlineStack gap="200">
                    {value.countries.map(country => (
                      <Tag key={country} onRemove={removeCountry(country)}>
                        {country}
                      </Tag>
                    ))}
                  </InlineStack>
                </Box>
                <Text as="p" tone="subdued">
                  The message will be sent only to customers in the selected countries. If no country is selected, it will be sent to all customers.
                </Text>
              </div>

              <div>
                <Text as="h4" variant="headingSm">Number of orders filter</Text>
                <InlineStack gap="300">
                  <Select
                    label="Filter type"
                    labelHidden
                    options={ORDER_FILTER_OPTIONS}
                    value={value.ordersFilter.op}
                    onChange={(v) => update('ordersFilter', { ...value.ordersFilter, op: v as 'equal' | 'less' | 'greater' })}
                  />
                  <TextField
                    labelHidden
                    label="Orders value"
                    type="number"
                    min={0}
                    value={value.ordersFilter.value}
                    onChange={(v) => update('ordersFilter', { ...value.ordersFilter, value: v })}
                    placeholder="0"
                    autoComplete="off"
                  />
                </InlineStack>
              </div>
            </BlockStack>
          </Collapsible>
        </div>
      </Card>
    </BlockStack>
  );
}