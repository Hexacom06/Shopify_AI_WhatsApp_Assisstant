// src/components/automations/AutomationCard.tsx
import React from 'react';
import {
  Card,
  Text,
  Button,
  InlineStack,
  BlockStack,
  LegacyStack,
  Box,
} from '@shopify/polaris';
import { Knob } from '../Knob';

export type AutomationCardProps = {
  title: string;
  subtitle?: string;
  enabled: boolean;
  disabled?: boolean;
  heroMetric: { label: string; value: string | number };
  secondaryMetrics: { label: string; value: string | number }[];
  currency?: string;
  primaryLabel?: string;
  onPrimary: () => void;
  onToggle: (checked: boolean) => void;
};

export default function AutomationCard({
  title,
  subtitle,
  enabled,
  disabled = false,
  heroMetric,
  secondaryMetrics,
  currency,
  primaryLabel,
  onPrimary,
  onToggle,
}: AutomationCardProps) {
  return (
    <Card>
      <Box padding="400">
        <BlockStack gap="400">
          {/* Header with title and toggle switch */}
          <InlineStack align="space-between" blockAlign="center">
            <Text as="h3" variant="headingMd">{title}</Text>
            <Knob
              selected={enabled}
              disabled={disabled}
              ariaLabel={`Toggle ${title}`}
              onClick={() => onToggle(!enabled)}
            />
          </InlineStack>

          {enabled ? (
            <BlockStack gap="400">
              {/* Hero Metric */}
              <BlockStack gap="100">
                <Text as="p" variant="headingLg">{heroMetric.value}</Text>
                <Text as="p" tone="subdued">{heroMetric.label}</Text>
              </BlockStack>

              {/* Secondary Metrics */}
              <BlockStack gap="200">
                {secondaryMetrics.map((metric, index) => (
                  <LegacyStack key={index} distribution="equalSpacing">
                    <Text as="p">{metric.label}</Text>
                    <Text as="p" fontWeight="medium">{metric.value}</Text>
                  </LegacyStack>
                ))}
              </BlockStack>

              {/* Primary Action */}
              <Button variant="primary" onClick={onPrimary}>
                {primaryLabel || 'Configure'}
              </Button>
            </BlockStack>
          ) : (
            <BlockStack gap="300">
              {subtitle && (
                <Text as="p" tone="subdued">{subtitle}</Text>
              )}
              <Button variant="primary" onClick={onPrimary}>
                {primaryLabel || 'Set up'}
              </Button>
            </BlockStack>
          )}
        </BlockStack>
      </Box>
    </Card>
  );
}
