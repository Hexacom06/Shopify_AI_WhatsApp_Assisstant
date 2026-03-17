import React from 'react';
import { Card, Box, Text, TextField, Select, BlockStack, InlineStack, Divider } from '@shopify/polaris';
import type { ChatbotConfig } from '../../hooks/useChatbot';

interface ChatbotBasicFormProps {
  config: ChatbotConfig;
  onChange: (field: keyof ChatbotConfig, value: any) => void;
}

const LANGS = [{ label: "English", value: "en" }];
const TONES: {label: string, value: string}[] = [
  { label: "Friendly", value: "friendly" },
  { label: "Professional", value: "professional" },
  { label: "Informal", value: "informal" },
  { label: "Custom", value: "custom" },
];

const shortcodeChips = [
  "{{customer_first_name}}",
  "{{order_name}}",
  "{{order_city}}",
];

function CodeChip({ children, onClick }: { children: React.ReactNode; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      style={{
        background: "#f2f4f7",
        borderRadius: 6,
        padding: "2px 6px",
        fontFamily: "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas",
        fontSize: 12,
        color: "#374151",
        border: "1px solid #e5e7eb",
        marginRight: 6,
        cursor: "pointer",
      }}
      title="Insert shortcode"
    >
      {children}
    </button>
  );
}

export function ChatbotBasicForm({ config, onChange }: ChatbotBasicFormProps) {
  const insertChip = (chip: string) => {
    const current = config.welcome || '';
    const newValue = current ? `${current}${current.endsWith(" ") ? "" : " "}${chip}` : chip;
    onChange('welcome', newValue);
  };

  return (
    <Card>
      <Box padding="400" paddingBlockEnd="300">
        <Text as="h3" variant="headingMd">Basic configuration</Text>
        <Text as="p" tone="subdued">Give your bot a name, choose its language and tone, and craft a friendly welcome message.</Text>
      </Box>
      <Divider />
      <Box padding="400">
        <BlockStack gap="400">
          <div>
            <Text as="h4" variant="headingSm">Bot name</Text>
            <TextField
              labelHidden
              label="Bot name"
              value={config.botName}
              onChange={(value) => onChange('botName', value)}
              placeholder="Store Bot"
              autoComplete="off"
            />
          </div>

          <InlineStack gap="400" wrap>
            <Box minWidth="220px">
              <Text as="h4" variant="headingSm">Language</Text>
              <Select label="Language" labelHidden options={LANGS} value={config.language} onChange={(value) => onChange('language', value)} />
            </Box>
            <Box minWidth="220px">
              <Text as="h4" variant="headingSm">Tone</Text>
              <Select label="Tone" labelHidden options={TONES} value={config.tone} onChange={(value) => onChange('tone', value)} />
            </Box>
            {config.tone === "custom" && (
              <div style={{flex: 1}}>
                <Text as="h4" variant="headingSm">Describe custom tone</Text>
                <TextField
                  labelHidden
                  label="Custom tone"
                  value={config.customTone}
                  onChange={(value) => onChange('customTone', value)}
                  placeholder="e.g., Confident, witty, concise"
                  autoComplete="off"
                />
              </div>
            )}
          </InlineStack>

          <div>
            <Text as="h4" variant="headingSm">Welcome message</Text>
            <TextField
              labelHidden
              label="Welcome"
              value={config.welcome}
              onChange={(value) => onChange('welcome', value)}
              multiline={4}
              autoComplete="off"
            />
            <Text as="p" tone="subdued">
              Short codes:&nbsp;
              {shortcodeChips.map((c) => (
                <CodeChip key={c} onClick={() => insertChip(c)}>{c}</CodeChip>
              ))}
            </Text>
          </div>
        </BlockStack>
      </Box>
    </Card>
  );
}