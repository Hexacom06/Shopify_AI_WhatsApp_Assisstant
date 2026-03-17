import React from 'react';
import { Box, Button } from '@shopify/polaris';

export default function Pagination({ onLoadMore, loading }: { onLoadMore: () => void, loading: boolean }) {
  return (
    <Box paddingBlockStart="200">
      <Button onClick={onLoadMore} loading={loading} fullWidth>
        Load more
      </Button>
    </Box>
  );
}