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
  Collapsible,
  Button,
  Checkbox,
  Autocomplete,
  Tag,
} from '@shopify/polaris';
import type { OrderConfirmationSettings } from '../../hooks/useOrderConfirmationFlow';
import OrderMessageForm from './OrderMessageForm';
import countries from '../whatsapp/countries.json';

type Props = {
  value: OrderConfirmationSettings;
  onChange: (next: OrderConfirmationSettings) => void;
};

const ORDER_FILTER_OPTIONS = [
  { label: 'Equal To', value: 'equal' },
  { label: 'Less Than', value: 'less' },
  { label: 'Greater Than', value: 'greater' },
];

export default function OrderConfirmationSettingsForm({ value, onChange }: Props) {
    const [countrySearch, setCountrySearch] = React.useState('');

    function update<K extends keyof OrderConfirmationSettings>(k: K, v: OrderConfirmationSettings[K]) {
        onChange({ ...value, [k]: v });
    }

    const handleMessageChange = (messageValue: any) => {
        onChange({
          ...value,
          delayValue: messageValue.delayValue,
          delayUnit: messageValue.delayUnit,
          message: messageValue.message,
        });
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
        const newButtons = [...value.buttons, { type: 'static' as 'static', title: '', url: '' }];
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
        const newReplies = [...value.quickReplies, { title: '', tag: '' }];
        update('quickReplies', newReplies);
    };
    
    const updateQuickReply = (index: number, field: 'title' | 'tag', newValue: string) => {
        const newReplies = [...value.quickReplies];
        newReplies[index] = { ...newReplies[index], [field]: newValue };
        update('quickReplies', newReplies);
    };
    
    const removeQuickReply = (index: number) => {
        const newReplies = value.quickReplies.filter((_, i) => i !== index);
        update('quickReplies', newReplies);
    };
    
  return (
    <BlockStack gap="400">
      <Card>
        <Box padding="400">
          <Checkbox
            label="Only confirm COD orders"
            checked={value.onlyCodOrders}
            onChange={(checked) => update('onlyCodOrders', checked)}
          />
        </Box>
      </Card>

      <Card>
        <Box padding="400">
          <OrderMessageForm
              value={{
                  delayValue: value.delayValue,
                  delayUnit: value.delayUnit,
                  message: value.message
              }}
              onChange={handleMessageChange}
          />
        </Box>
      </Card>
      
      <Card>
        <Box padding="400">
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
            
            <InlineStack gap="400" align="start">
              <Box>
                <Text as="h4" variant="headingSm">Image Type</Text>
                <ChoiceList
                  title="Image Type"
                  titleHidden
                  choices={[
                    { label: 'Custom Image URL', value: 'custom' },
                    { label: 'No Image', value: 'none' },
                  ]}
                  selected={[value.imageType]}
                  onChange={(v) => update('imageType', v[0] as 'custom' | 'none')}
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

            <div>
              <Text as="h4" variant="headingSm">View Order Button Text</Text>
              <TextField
                labelHidden
                label="View Order Button Text"
                value={value.viewOrderButtonText}
                onChange={(v) => update('viewOrderButtonText', v)}
                autoComplete="off"
              />
            </div>
          </BlockStack>
        </Box>
      </Card>

      <Card>
        <Box padding="400">
          <BlockStack gap="300">
            <Text as="h4" variant="headingSm">Buttons</Text>
            
            <InlineStack gap="200">
              <Button onClick={addButton} disabled={value.buttons.length >= 2}>+ Static Button</Button>
              <Button onClick={addQuickReply} disabled={value.quickReplies.length >= 5}>+ Quick Reply</Button>
            </InlineStack>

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
                  <Button tone="critical" onClick={() => removeButton(i)}>Delete</Button>
                </Box>
              </InlineStack>
            ))}
            
            {value.quickReplies.map((reply, i) => (
              <InlineStack key={i} gap="200" align="start">
                <Box minWidth="260px">
                  <TextField
                    label="Quick Reply"
                    value={reply.title}
                    onChange={(v) => updateQuickReply(i, 'title', v)}
                    autoComplete="off"
                  />
                </Box>
                <Box minWidth="320px">
                  <TextField
                    label="Order tag on Shopify (optional)"
                    value={reply.tag}
                    onChange={(v) => updateQuickReply(i, 'tag', v)}
                    autoComplete="off"
                  />
                </Box>
                <Box>
                  <Button tone="critical" onClick={() => removeQuickReply(i)}>Delete</Button>
                </Box>
              </InlineStack>
            ))}
          </BlockStack>
        </Box>
      </Card>

      <Card>
        <Box padding="400">
          <Collapsible id="advanced-settings" open>
            <BlockStack gap="400">
              <Text as="h3" variant="headingMd">Advanced Flow Settings</Text>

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
        </Box>
      </Card>
    </BlockStack>
  );
}
