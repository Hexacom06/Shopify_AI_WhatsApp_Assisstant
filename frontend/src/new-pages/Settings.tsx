import React from 'react';
import { Page, Layout, Card, Text, Box } from '@shopify/polaris';

export default function SettingsPage() {
  return (
    <Page title="Settings">
      <Layout>
        <Layout.Section>
          <Card>
            <Box padding="400">
              <Text as="p">General settings and configurations will be available here.</Text>
            </Box>
          </Card>
        </Layout.Section>
      </Layout>
    </Page>
  );
}
