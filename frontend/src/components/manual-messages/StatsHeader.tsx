import React from 'react';
import { Grid } from '@shopify/polaris';
import MetricCard from '../MetricCard';

export default function StatsHeader({ stats }: { stats: { total: number; monthly: number } }) {
  return (
    <Grid columns={{ xs: 1, sm: 2, md: 2, lg: 2, xl: 2 }}>
      <Grid.Cell>
        <MetricCard label="Total Messages Sent" value={stats.total} />
      </Grid.Cell>
      <Grid.Cell>
        <MetricCard label="Monthly Messages Sent" value={stats.monthly} />
      </Grid.Cell>
    </Grid>
  );
}