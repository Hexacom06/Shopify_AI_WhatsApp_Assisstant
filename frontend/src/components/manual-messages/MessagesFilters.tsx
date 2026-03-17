import React, { useState, useCallback } from 'react';
import { Popover, Button, FormLayout, TextField, Select, DatePicker, Box, InlineStack, BlockStack, Text } from '@shopify/polaris';
import { MarketingStatus, RecoveryStatus } from '../../hooks/useManualMessages';

interface Filters {
  totalPrice: string;
  acceptedMarketing: MarketingStatus;
  createdAt: {
    start: Date;
    end: Date;
  } | null;
  recoveryStatus: RecoveryStatus;
}

interface MessagesFiltersProps {
  filters: Filters;
  onFilterChange: (filters: Filters) => void;
  disabled?: boolean;
  tab: 'acr' | 'orders';
}

export default function MessagesFilters({ filters, onFilterChange, disabled, tab }: MessagesFiltersProps) {
  const [popoverActive, setPopoverActive] = useState(false);
  const [tempFilters, setTempFilters] = useState(filters);
  const [{ month, year }, setDate] = useState({ month: new Date().getMonth(), year: new Date().getFullYear() });

  const togglePopoverActive = useCallback(() => setPopoverActive((active) => !active), []);

  const handleApply = () => {
    onFilterChange(tempFilters);
    togglePopoverActive();
  };
  
  const handleClear = () => {
    const cleared = {
        totalPrice: '',
        acceptedMarketing: '' as MarketingStatus,
        createdAt: null,
        recoveryStatus: '' as RecoveryStatus,
    }
    setTempFilters(cleared);
    onFilterChange(cleared);
  }

  const handleMonthChange = useCallback(
    (month: number, year: number) => setDate({ month, year }),
    [],
  );

  const activator = (
    <Button onClick={togglePopoverActive} disclosure disabled={disabled}>
      Filters
    </Button>
  );

  return (
    <Popover
      active={popoverActive}
      activator={activator}
      onClose={togglePopoverActive}
      ariaHaspopup={false}
    >
      <Popover.Pane>
        <Box padding="400">
          <BlockStack gap="400">
            <Text variant="headingMd" as="h3">Filter Messages</Text>
            
            <FormLayout>
              <TextField
                label="Total Price"
                type="number"
                value={tempFilters.totalPrice}
                onChange={(value) => setTempFilters({ ...tempFilters, totalPrice: value })}
                placeholder="is greater than"
                autoComplete="off"
              />
              <Select
                label="Accepted Marketing"
                options={[
                  { label: 'Any', value: '' },
                  { label: 'Subscribed', value: 'Subscribed' },
                  { label: 'Unsubscribed', value: 'Unsubscribed' },
                ]}
                onChange={(value) => setTempFilters({ ...tempFilters, acceptedMarketing: value as MarketingStatus })}
                value={tempFilters.acceptedMarketing}
              />
              {tab === 'acr' && <Select
                label="Recovery Status"
                options={[
                    { label: 'Any', value: '' },
                    { label: 'Recovered', value: 'Recovered' },
                    { label: 'Unrecovered', value: 'Unrecovered' },
                ]}
                onChange={(value) => setTempFilters({ ...tempFilters, recoveryStatus: value as RecoveryStatus })}
                value={tempFilters.recoveryStatus}
              />}
              <Box>
                <Text variant="bodyMd" as="p" fontWeight="medium">Created Date Range</Text>
                <Box paddingBlockStart="200">
                  <DatePicker
                      month={month}
                      year={year}
                      onChange={(range) => setTempFilters({ ...tempFilters, createdAt: range })}
                      onMonthChange={handleMonthChange}
                      selected={tempFilters.createdAt}
                      allowRange
                  />
                </Box>
              </Box>
            </FormLayout>
            
            <InlineStack gap="200" align="end">
              <Button onClick={handleClear}>Clear</Button>
              <Button onClick={handleApply} variant="primary">Apply</Button>
            </InlineStack>
          </BlockStack>
        </Box>
      </Popover.Pane>
    </Popover>
  );
}
