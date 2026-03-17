import * as React from 'react';
import Button from '../../ui/Button';

type BuilderActionsProps = {
  onSave: () => void;
};

export default function BuilderActions({ onSave }: BuilderActionsProps) {
  return (
    <div className="flex justify-end gap-4 border-t pt-4">
      <Button variant="secondary">Save Draft</Button>
      <Button onClick={onSave}>Launch Campaign</Button>
    </div>
  );
}
