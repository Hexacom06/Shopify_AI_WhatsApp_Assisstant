import * as React from 'react';
import { CampaignStatus } from '../../types/campaigns';
import { cn } from '../../utils/cn';

export default function Badge({ status, className }: { status: CampaignStatus; className?: string }) {
  const map: Record<CampaignStatus, string> = {
    Completed: 'bg-green-100 text-green-800',
    Active: 'bg-blue-100 text-blue-800',
    Scheduled: 'bg-yellow-100 text-yellow-800',
    Draft: 'bg-gray-100 text-gray-800',
    Paused: 'bg-orange-100 text-orange-800',
  };
  return (
    <span className={cn('inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium', map[status], className)}>
      {status}
    </span>
  );
}