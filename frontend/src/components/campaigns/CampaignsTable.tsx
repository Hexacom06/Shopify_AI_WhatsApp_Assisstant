import * as React from 'react';
import { Campaign } from '../../types/campaigns';
import Badge from '../ui/Badge';
import Skeleton from '../ui/Skeleton';
import { formatINR, formatDate, calculateROAS } from '../../types/campaigns';
import { MoreHorizontal, MessageSquarePlus } from 'lucide-react';
import Button from '../ui/Button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from '../ui/dropdown-menu.js';

type CampaignsTableProps = {
  campaigns: Campaign[];
  isLoading: boolean;
  onCreateFirst: () => void;
  onEdit: (id: string) => void;
};

export default function CampaignsTable({
  campaigns,
  isLoading,
  onCreateFirst,
  onEdit,
}: CampaignsTableProps) {

  if (isLoading) {
    return (
      <div className="overflow-hidden rounded-lg border border-gray-200 bg-white">
        <TableShell>
          {[...Array(6)].map((_, i) => (
            <tr key={i} className="border-t">
              <td className="p-4"><Skeleton className="h-4 w-40" /></td>
              <td className="p-4"><Skeleton className="h-5 w-16" /></td>
              <td className="p-4"><Skeleton className="h-4 w-20" /></td>
              <td className="p-4"><Skeleton className="h-4 w-16" /></td>
              <td className="p-4"><Skeleton className="h-4 w-24" /></td>
              <td className="p-4 text-right"><Skeleton className="ml-auto h-5 w-5" /></td>
            </tr>
          ))}
        </TableShell>
      </div>
    );
  }

  if (campaigns.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center gap-3 rounded-lg border border-dashed border-gray-300 bg-white p-12 text-center">
        <MessageSquarePlus className="h-12 w-12 text-gray-400" />
        <h2 className="text-xl font-semibold">No campaigns yet</h2>
        <p className="max-w-md text-sm text-gray-600">
          Engage customers and drive sales with WhatsApp broadcasts.
        </p>
        <Button onClick={onCreateFirst}>+ Create your first campaign</Button>
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-lg border border-gray-200 bg-white">
      <table className="w-full table-fixed">
        <thead className="bg-gray-50">
          <tr className="text-left text-sm text-gray-600">
            <Th>Campaign Name</Th>
            <Th className="w-32">Status</Th>
            <Th className="w-32">Revenue</Th>
            <Th className="w-24">ROAS</Th>
            <Th className="w-40">Last Edited</Th>
            <Th className="w-12" />
          </tr>
        </thead>
        <tbody className="text-sm text-gray-900">
          {campaigns.map((c) => (
            <tr key={c.id} className="border-t hover:bg-gray-50">
              <td className="truncate p-4">{c.name}</td>
              <td className="p-4"><Badge status={c.status} /></td>
              <td className="p-4">{formatINR(c.revenue)}</td>
              <td className="p-4">{calculateROAS(c.revenue, c.spend)}x</td>
              <td className="p-4">{formatDate(c.lastEdited)}</td>
              <td className="p-4 text-right">
                <button className="rounded p-1 hover:bg-gray-100">
                  <MoreHorizontal className="h-5 w-5 text-gray-500" />
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function TableShell({ children }: { children: React.ReactNode }) {
  return (
    <table className="w-full table-fixed">
      <thead className="bg-gray-50">
        <tr className="text-left text-sm text-gray-600">
          <Th>Campaign Name</Th>
          <Th className="w-32">Status</Th>
          <Th className="w-32">Revenue</Th>
          <Th className="w-24">ROAS</Th>
          <Th className="w-40">Last Edited</Th>
          <Th className="w-12" />
        </tr>
      </thead>
      <tbody className="text-sm text-gray-900">{children}</tbody>
    </table>
  );
}

function Th({ children, className }: { children?: React.ReactNode; className?: string }) {
  return <th className={`p-3 font-medium ${className || ''}`}>{children}</th>;
}

function Actions({ onEdit }: { onEdit: () => void }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" className="h-8 w-8 p-0">
          <span className="sr-only">Open menu</span>
          <MoreHorizontal className="h-4 w-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem onClick={onEdit}>Edit</DropdownMenuItem>
        <DropdownMenuItem>Duplicate</DropdownMenuItem>
        <DropdownMenuItem>View Performance</DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem className="text-red-600">Delete</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}