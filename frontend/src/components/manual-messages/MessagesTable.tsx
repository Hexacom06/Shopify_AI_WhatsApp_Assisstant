import React from 'react';
import { Card, IndexTable, Text, Button, EmptySearchResult } from '@shopify/polaris';
import type { Tab } from '../../hooks/useManualMessages';
import CustomBadge from './Badge';

export default function MessagesTable({
  rows, loading, onSend, tab,
}: { rows: any[]; loading: boolean; onSend: (row: any) => void, tab: Tab }) {
  
  const resourceName = {
    singular: tab === 'acr' ? 'abandoned checkout' : 'order',
    plural: tab === 'acr' ? 'abandoned checkouts' : 'orders',
  };

  const headings = [
    { title: tab === 'acr' ? 'ID' : 'Order ID' },
    { title: 'Customer' },
    { title: 'Total Price' },
    { title: 'Created At' },
    { title: 'Accepted Marketing' },
    ...(tab === 'acr' ? [{ title: 'Recovered' }] : []),
    { title: 'Send Message' },
  ];

  const emptyStateMarkup = (
    <EmptySearchResult
      title={`No ${resourceName.plural} found`}
      description="Try changing the filters or search term"
      withIllustration
    />
  );

  return (
    <Card>
      <IndexTable
        resourceName={resourceName}
        itemCount={rows.length}
        headings={headings as any}
        selectable={false}
        loading={loading}
        emptyState={emptyStateMarkup}
      >
        {rows.map((row, index) => (
          <IndexTable.Row id={row.id} key={row.id} position={index}>
            <IndexTable.Cell>
              <Text variant="bodyMd" fontWeight="bold" as="span">
                {row.displayId || '-'}
              </Text>
            </IndexTable.Cell>
            <IndexTable.Cell>{row.customer}</IndexTable.Cell>
            <IndexTable.Cell>{row.totalPrice}</IndexTable.Cell>
            <IndexTable.Cell>
              {new Date(row.createdAt).toLocaleString()}
            </IndexTable.Cell>
            <IndexTable.Cell>{row.acceptedMarketing ? 'Yes' : 'No'}</IndexTable.Cell>
            {tab === 'acr' && (
              <IndexTable.Cell>
                <CustomBadge variant={row.status === 'Recovered' ? 'success' : 'warning'}>
                  {row.status}
                </CustomBadge>
              </IndexTable.Cell>
            )}
            <IndexTable.Cell>
              <Button onClick={() => onSend(row)} variant="primary">Send Message</Button>
            </IndexTable.Cell>
          </IndexTable.Row>
        ))}
      </IndexTable>
    </Card>
  );
}