import React from 'react';
import { Card, BlockStack, Checkbox, Banner } from '@shopify/polaris';
import type { ChatbotConfig } from '../../hooks/useChatbot';

interface ChatbotAiFormProps {
  config: ChatbotConfig;
  onChange: (field: keyof ChatbotConfig, value: any) => void;
}

export function ChatbotAiForm({ config, onChange }: ChatbotAiFormProps) {

  return (
    <Card>
      <div style={{padding: 'var(--p-space-400)'}}>
        <BlockStack gap="400">
          <h2>AI & automation</h2>
          <Checkbox
            label="Enable AI-powered responses (paid)"
            checked={config.aiEnabled}
            onChange={(v) => onChange('aiEnabled', v)}
          />
          {!config.aiEnabled && (
            <Banner tone="info">
              You can apply a paywall later: if AI responses are on at publish time,
              show upgrade modal until store is on Tier 3.
            </Banner>
          )}
        </BlockStack>
      </div>
    </Card>
  );
}