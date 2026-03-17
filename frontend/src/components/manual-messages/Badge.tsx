import React from 'react';
import { Badge } from '@shopify/polaris';

type Props = {
  children: string;
  variant?: 'success' | 'warning' | 'critical' | 'info';
};

export default function CustomBadge({ children, variant = 'info' }: Props) {
  const toneMap = {
    info: 'info',
    success: 'success',
    warning: 'warning',
    critical: 'critical',
  } as const;

  return <Badge tone={toneMap[variant]}>{children}</Badge>;
}
