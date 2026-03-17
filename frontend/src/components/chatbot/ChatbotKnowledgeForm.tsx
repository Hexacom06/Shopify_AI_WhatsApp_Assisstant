import React from 'react';
import { Card, Box, Text, TextField, Button, Checkbox, BlockStack, InlineStack, Divider } from '@shopify/polaris';
import type { ChatbotConfig } from '../../hooks/useChatbot';

interface ChatbotKnowledgeFormProps {
  config: ChatbotConfig;
  onChange: (field: keyof ChatbotConfig, value: any) => void;
}

export function ChatbotKnowledgeForm({ config, onChange }: ChatbotKnowledgeFormProps) {
  const addFaq = () => {
    if (!config.newFaqQ?.trim() || !config.newFaqA?.trim()) return;
    const newFaqs = [...(config.faqs || []), { q: config.newFaqQ.trim(), a: config.newFaqA.trim() }];
    onChange('faqs', newFaqs);
    onChange('newFaqQ', '');
    onChange('newFaqA', '');
  };

  const updateFaq = (index: number, field: 'q' | 'a', value: string) => {
    const updatedFaqs = [...(config.faqs || [])];
    if (index >= 0 && index < updatedFaqs.length) {
      updatedFaqs[index] = { ...updatedFaqs[index], [field]: value };
      onChange('faqs', updatedFaqs);
    }
  };

  const removeFaq = (index: number) => {
    const updatedFaqs = [...(config.faqs || [])];
    if (index >= 0 && index < updatedFaqs.length) {
      updatedFaqs.splice(index, 1);
      onChange('faqs', updatedFaqs);
    }
  };

  return (
    <Card>
      <Box padding="400" paddingBlockEnd="300">
        <Text as="h3" variant="headingMd">Knowledge & training</Text>
        <Text as="p" tone="subdued">Add FAQs and let the bot auto-sync product info from Shopify. Set a fallback when the bot is uncertain.</Text>
      </Box>
      <Divider />
      <Box padding="400">
        <BlockStack gap="500">
          {/* FAQs */}
          <BlockStack gap="200">
            <Text as="h4" variant="headingSm">FAQs</Text>
            <InlineStack gap="200" align="start" wrap>
              <div style={{flex: 1, minWidth: '260px'}}>
                <TextField 
                  label="Question" 
                  value={config.newFaqQ} 
                  onChange={(value) => onChange('newFaqQ', value)} 
                  autoComplete="off" 
                />
              </div>
              <div style={{flex: 1, minWidth: '320px'}}>
                <TextField 
                  label="Answer" 
                  value={config.newFaqA} 
                  onChange={(value) => onChange('newFaqA', value)} 
                  autoComplete="off" 
                />
              </div>
              <div style={{alignSelf: 'flex-end'}}>
                <Button onClick={addFaq}>Add</Button>
              </div>
            </InlineStack>

            {config.faqs.map((f, i) => (
              <InlineStack key={i} gap="200" align="start">
                <div style={{flex: 1, minWidth: '260px'}}>
                  <TextField
                    label="Question"
                    value={f.q}
                    onChange={(v) => updateFaq(i, 'q', v)}
                    autoComplete="off"
                  />
                </div>
                <div style={{flex: 1, minWidth: '320px'}}>
                  <TextField
                    label="Answer"
                    value={f.a}
                    onChange={(v) => updateFaq(i, 'a', v)}
                    autoComplete="off"
                  />
                </div>
                <div style={{alignSelf: 'flex-end'}}>
                  <Button tone="critical" onClick={() => removeFaq(i)}>
                    Delete
                  </Button>
                </div>
              </InlineStack>
            ))}
          </BlockStack>

          <Divider />

          {/* Product Sync */}
          <Checkbox
            label="Auto-sync products from Shopify (names, prices, availability)"
            checked={config.productSync}
            onChange={(checked) => onChange('productSync', checked)}
          />

          {/* Fallback */}
          <div>
            <Text as="h4" variant="headingSm">Fallback message</Text>
            <TextField
              labelHidden
              label="Fallback"
              value={config.fallback}
              onChange={(value) => onChange('fallback', value)}
              multiline={2}
              placeholder="Sorry, I didn't catch that. I'll hand this over to a human agent."
              autoComplete="off"
            />
          </div>
        </BlockStack>
      </Box>
    </Card>
  );
}
