import React from 'react';
import { Card, FormLayout, Checkbox, TextField, Text, BlockStack } from '@shopify/polaris';
import { WidgetSettings } from '../../types/widget';

interface ContentCardProps {
  settings: WidgetSettings;
  dispatch: React.Dispatch<any>;
}

export default function ContentCard({ settings, dispatch }: ContentCardProps) {
  const dispatchField = (field: keyof WidgetSettings) => (value: any) => {
    dispatch({ type: 'SET_FIELD', field, value });
  };

  return (
    <Card>
      <BlockStack gap="400">
        <Text as="h2" variant="headingSm">Content & Messaging</Text>
        <FormLayout>
          {/* <Checkbox
            label="Show a welcome message tooltip"
            checked={settings.showGreeting}
            onChange={dispatchField('showGreeting')}
          />
          <TextField
            label="Greeting text"
            value={settings.greetingText}
            onChange={dispatchField('greetingText')}
            autoComplete="off"
            disabled={!settings.showGreeting}
          /> */}
          <TextField
            label="Prefilled message"
            value={settings.prefilledMessage}
            onChange={dispatchField('prefilledMessage')}
            autoComplete="off"
            multiline={3}
            helpText="This message will be pre-filled in the user's WhatsApp input."
          />
        </FormLayout>
      </BlockStack>
    </Card>
  );
}
