export type CampaignStatus = 'Completed' | 'Scheduled' | 'Active' | 'Draft' | 'Paused';

export interface Campaign {
  id: string;
  name: string;
  status: CampaignStatus;
  revenue: number; // major currency units
  spend: number;   // major currency units
  lastEdited: string; // YYYY-MM-DD
}

export const calculateROAS = (revenue: number, spend: number): string => {
  if (spend === 0) return '∞';
  return (revenue / spend).toFixed(2);
};

export const formatINR = (value: number) =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2 }).format(value);

export const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
