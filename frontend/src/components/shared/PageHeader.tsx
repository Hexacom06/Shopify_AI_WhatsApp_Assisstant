import * as React from 'react';
import { Text } from '@shopify/polaris';
import Button from '../ui/Button';
import { Plus, ArrowLeft } from 'lucide-react';

type PageHeaderProps = {
  title?: string;
  onBack?: () => void;
  onCreate?: () => void;
};

export default function PageHeader({ title = "Campaigns", onBack, onCreate }: PageHeaderProps) {
  return (
    <div className="flex items-center justify-between">
      <div className="flex items-center gap-4">
        {onBack && (
          <Button variant="ghost" size="icon" onClick={onBack}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
        )}
        <Text variant="headingXl" as="h1">{title}</Text>
      </div>
      {onCreate && (
        <Button onClick={onCreate} leftIcon={<Plus className="h-4 w-4" />}>
          + Create Campaign
        </Button>
      )}
    </div>
  );
}
