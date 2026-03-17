import React from 'react';
import { Card, Box, InlineStack, RadioButton, Button, Tooltip, Icon, Text, BlockStack } from '@shopify/polaris';
import { InfoIcon } from '@shopify/polaris-icons';
import type { Channel, Filters } from '../../hooks/useManualMessages';
import MessagesFilters from './MessagesFilters';

export default function ControlsBar({
  filters, onFiltersChange, channel, onChannel, onRefresh, onEditTemplate, tab
}: {
  filters: Filters; onFiltersChange: (f: Filters) => void;
  channel: Channel; onChannel: (c: Channel) => void;
  onRefresh: () => void;
  onEditTemplate: () => void;
  tab: 'acr' | 'orders';
}) {

  return (
    <Card>
        <Box padding="400">
            <InlineStack gap="400" blockAlign="center" wrap={false}>
                <MessagesFilters 
                    filters={filters}
                    onFilterChange={onFiltersChange}
                    tab={tab}
                />
                <Button onClick={onEditTemplate}>Edit Template</Button>
                <div style={{ flex: 1, display: 'flex', justifyContent: 'center' }}>
                    <InlineStack gap="400" blockAlign="center">
                        <RadioButton
                            label="WhatsApp Desktop"
                            checked={channel === 'desktop'}
                            id="desktop"
                            name="channel"
                            onChange={() => onChannel('desktop')}
                        />
                        <RadioButton
                            label="WhatsApp Web"
                            checked={channel === 'web'}
                            id="web"
                            name="channel"
                            onChange={() => onChannel('web')}
                        />
                        <Tooltip content="If the user is on a desktop, this determines whether the button takes them to WhatsApp Desktop or Mobile.">
                            <Text as="span" tone="subdued">
                                <Icon source={InfoIcon} />
                            </Text>
                        </Tooltip>
                    </InlineStack>
                </div>
                <Button onClick={onRefresh}>Refresh</Button>
            </InlineStack>
        </Box>
    </Card>
  );
}