import * as React from 'react';
import PageHeader from '../components/shared/PageHeader';
import WalletStatus from '../components/campaigns/WalletStatus';
import CampaignFilters, { Filters } from '../components/campaigns/CampaignFilters';
import CampaignsTable from '../components/campaigns/CampaignsTable';
import { Campaign, CampaignStatus } from '../types/campaigns';
import { useNavigate } from 'react-router-dom';

// ---- Mock data (replace with useCampaigns() later) ----
const MOCKS: Campaign[] = [
  { id: '1', name: 'Diwali Blast • New Arrivals', status: 'Active',     revenue: 125000, spend: 25000, lastEdited: '2025-09-01' },
  { id: '2', name: 'End of Season Sale',           status: 'Completed', revenue: 312000, spend: 80000, lastEdited: '2025-08-22' },
  { id: '3', name: 'Price Drop Alert (Sneakers)',  status: 'Draft',     revenue: 0,      spend: 0,     lastEdited: '2025-09-09' },
  { id: '4', name: 'New Collection Teaser',        status: 'Scheduled', revenue: 0,      spend: 0,     lastEdited: '2025-09-10' },
  { id: '5', name: 'Monsoon Clearance',            status: 'Paused',    revenue: 54000,  spend: 15000, lastEdited: '2025-08-29' },
];

const statusMatch = (s: CampaignStatus, f: Filters['status']) => f === 'All' || s === f;
const textMatch   = (name: string, q: string)      => !q || name.toLowerCase().includes(q.toLowerCase());
const dateInRange = (d: string, start?: string, end?: string) => {
  const t = new Date(d).getTime();
  const after  = start ? t >= new Date(start).getTime() : true;
  const before = end   ? t <= new Date(end).getTime()   : true;
  return after && before;
};

export default function Campaigns() {
  const [isLoading, setIsLoading] = React.useState(true);
  const [campaigns, setCampaigns] = React.useState<Campaign[]>([]);
  const [filters, setFilters] = React.useState<Filters>({
    q: '', status: 'All', type: 'All', startDate: '', endDate: ''
  });
  const navigate = useNavigate();

  React.useEffect(() => {
    setIsLoading(true);
    const t = setTimeout(() => { setCampaigns(MOCKS); setIsLoading(false); }, 1200);
    return () => clearTimeout(t);
  }, []);

  const filtered = React.useMemo(
    () => campaigns
      .filter(c => statusMatch(c.status, filters.status))
      .filter(c => textMatch(c.name, filters.q))
      .filter(c => dateInRange(c.lastEdited, filters.startDate, filters.endDate)),
    [campaigns, filters]
  );

  function handleCreate() {
    navigate('/new/campaigns/new');
  }

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-6 p-4 md:p-6">
      <PageHeader onCreate={handleCreate} />
      <WalletStatus onAddBalance={() => console.log('add balance')} />
      <CampaignFilters
        value={filters}
        onChange={setFilters}
        onClear={() => setFilters({ q: '', status: 'All', type: 'All', startDate: '', endDate: '' })}
      />
      <CampaignsTable
        campaigns={filtered}
        isLoading={isLoading}
        onCreateFirst={handleCreate}
        onEdit={(id) => navigate(`/new/campaigns/${id}/edit`)}
      />
    </div>
  );
}