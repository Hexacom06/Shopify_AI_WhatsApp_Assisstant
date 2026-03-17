import * as React from 'react';
import Progress from '../ui/Progress';
import Button from '../ui/Button';
import { formatINR } from '../../types/campaigns';

export default function WalletStatus({
  balance = 1500,
  dailyUsed = 350,
  dailyCap = 1000,
  onAddBalance,
}: {
  balance?: number; dailyUsed?: number; dailyCap?: number; onAddBalance?: () => void;
}) {
  const pct = Math.min(100, (dailyUsed / dailyCap) * 100);
  return (
    <div className="w-full rounded-lg border border-gray-200 bg-gray-50 p-4">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <div className="text-sm text-gray-600">Current Balance</div>
          <div className="text-xl font-semibold">{formatINR(balance)}</div>
        </div>
        <div className="flex items-center gap-3">
          <div className="min-w-[220px]">
            <div className="mb-1 text-sm text-gray-600">
              Daily Usage <span className="ml-1 font-medium text-gray-900">{`${formatINR(dailyUsed)} / ${formatINR(dailyCap)}`}</span>
            </div>
            <Progress value={pct} />
          </div>
          <Button variant="secondary" onClick={onAddBalance}>Add Balance</Button>
        </div>
      </div>
    </div>
  );
}
