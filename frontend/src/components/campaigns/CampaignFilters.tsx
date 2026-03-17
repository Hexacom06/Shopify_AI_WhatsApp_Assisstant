import * as React from 'react';
import Button from '../ui/Button';

export interface Filters {
  q: string;
  status: 'All' | 'Draft' | 'Active' | 'Completed' | 'Paused' | 'Scheduled';
  type: 'All' | 'Broadcast';
  startDate?: string;
  endDate?: string;
}

export default function CampaignFilters({
  value, onChange, onClear,
}: { value: Filters; onChange: (v: Filters) => void; onClear?: () => void }) {
  function update<K extends keyof Filters>(k: K, v: Filters[K]) {
    onChange({ ...value, [k]: v });
  }

  return (
    <div className="flex flex-col gap-3 rounded-lg border border-gray-200 bg-white p-4 md:flex-row md:items-end md:justify-between">
      <div className="flex flex-1 flex-col gap-3 md:flex-row">
        <input
          type="text"
          className="h-10 w-full rounded-md border border-gray-300 px-3 text-sm focus:outline-none focus:ring-2 focus:ring-black md:max-w-sm"
          placeholder="Search campaign name..."
          value={value.q}
          onChange={(e) => update('q', e.target.value)}
        />

        <select
          className="h-10 rounded-md border border-gray-300 px-3 text-sm focus:outline-none focus:ring-2 focus:ring-black"
          value={value.status}
          onChange={(e) => update('status', e.target.value as Filters['status'])}
        >
          {['All','Draft','Active','Completed','Paused','Scheduled'].map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>

        <select
          className="h-10 rounded-md border border-gray-300 px-3 text-sm focus:outline-none focus:ring-2 focus:ring-black"
          value={value.type}
          onChange={(e) => update('type', e.target.value as Filters['type'])}
        >
          {['All','Broadcast'].map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>

        <input type="date" className="h-10 rounded-md border border-gray-300 px-3 text-sm focus:ring-2 focus:ring-black"
               value={value.startDate || ''} onChange={(e) => update('startDate', e.target.value)} />
        <input type="date" className="h-10 rounded-md border border-gray-300 px-3 text-sm focus:ring-2 focus:ring-black"
               value={value.endDate || ''} onChange={(e) => update('endDate', e.target.value)} />
      </div>

      <div className="flex gap-2">
        <Button variant="secondary" onClick={onClear}>Clear</Button>
        <Button>Apply</Button>
      </div>
    </div>
  );
}