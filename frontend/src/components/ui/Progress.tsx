import * as React from 'react';
import { cn } from '../../utils/cn';

export default function Progress({ value, className }: { value: number; className?: string }) {
  const v = Math.max(0, Math.min(100, value));
  return (
    <div className={cn('h-2 w-full rounded-full bg-gray-200 overflow-hidden', className)}>
      <div className="h-full bg-black transition-all" style={{ width: `${v}%` }} />
    </div>
  );
}