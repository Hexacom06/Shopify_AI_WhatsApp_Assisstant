import React, { useEffect, useState } from 'react';
import { Modal, TextField, Button, ButtonGroup, InlineStack, Box, Text } from '@shopify/polaris';

type Props = {
  open: boolean;
  onClose: () => void;
  title: string;
  template: string;              // initial content (may change when tab changes)
  defaultTemplate: string;
  onSave: (newContent: string) => Promise<any> | any; // must be a function returning (Promise) 
};

export default function TemplateEditorModal({
  open,
  onClose,
  title,
  template,
  defaultTemplate,
  onSave,
}: Props) {
  const [value, setValue] = useState(template || '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [ok, setOk] = useState<string | null>(null);

  // Keep local state in sync when modal opens or prop changes
  useEffect(() => {
    if (open) {
      setValue(template || '');
      setError(null);
      setOk(null);
      setSaving(false);
    }
  }, [open, template]);

  const handleReset = () => {
    setValue(defaultTemplate || '');
    setError(null);
    setOk(null);
  };

  const handleSave = async () => {
    if (!onSave || typeof onSave !== 'function') {
      setError('Save handler is not wired.');
      return;
    }
    if (!value || !value.trim()) {
      setError('Template content cannot be empty.');
      return;
    }
    try {
      setSaving(true);
      setError(null);
      setOk(null);
      await Promise.resolve(onSave(value)); // ✅ ensure we await even if non-async
      setOk('Saved!');
      // small delay so user sees the success blip
      setTimeout(() => {
        setSaving(false);
        onClose?.();
      }, 250);
    } catch (e: any) {
      setSaving(false);
      setError(e?.message || 'Failed to save template.');
    }
  };

  return (
    <Modal
      open={open}
      onClose={saving ? undefined : onClose}
      title={title}
      primaryAction={{
        content: saving ? 'Saving…' : 'Save',
        onAction: handleSave,
        disabled: saving,
      }}
      secondaryActions={[
        { content: 'Reset to default', onAction: handleReset, disabled: saving },
        { content: 'Cancel', onAction: onClose, destructive: false, disabled: saving },
      ]}
    >
      <Modal.Section>
        <Box paddingBlockEnd="300">
          <Text as="p" variant="bodySm" tone="subdued">
            Use placeholders like {'{'}{`{first_name}`}{'}'}, {'{'}{`{total_price}`}{'}'}, {'{'}{`{order_id}`}{'}'}…
          </Text>
        </Box>

        <TextField
          label="Message template"
          value={value}
          onChange={setValue}
          autoComplete="off"
          multiline={10}
        />

        <InlineStack align="space-between" blockAlign="center" wrap={false}>
          <div />
          <ButtonGroup>
            {error && <Text tone="critical">{error}</Text>}
            {ok && <Text tone="success">{ok}</Text>}
          </ButtonGroup>
        </InlineStack>
      </Modal.Section>
    </Modal>
  );
}
