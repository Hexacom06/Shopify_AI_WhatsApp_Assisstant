import React from 'react';
import { InlineStack, Button } from '@shopify/polaris';

interface ActionBarProps {
  onSave: () => void;
  onCancel: () => void;
  onReset: () => void;
}

export default function ActionBar({ onSave, onCancel, onReset }: ActionBarProps) {
  return (
    <InlineStack gap="200">
      <Button variant="primary" onClick={onSave}>Save</Button>
      <Button onClick={onCancel}>Cancel</Button>
      <Button onClick={onReset}>Reset to defaults</Button>
    </InlineStack>
  );
}