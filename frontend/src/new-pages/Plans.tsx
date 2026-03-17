import React from 'react';
import { Page, Layout, Card, Text, BlockStack, InlineStack, Icon } from '@shopify/polaris';
import { CheckIcon, XIcon } from '@shopify/polaris-icons';

// Custom CSS for the table to achieve the desired layout
const tableStyles = `
  .plans-table {
    width: 100%;
    border-collapse: collapse;
  }
  .plans-table th, .plans-table td {
    border: 1px solid #E1E3E5;
    padding: 16px;
    text-align: left;
    vertical-align: top;
  }
  .plans-table th {
    background-color: #F9FAFB;
  }
  .plans-table .feature-cell {
    font-weight: 600;
  }
  .plans-table .plan-header {
    text-align: center;
  }
  .plans-table .plan-price {
    font-size: 14px;
    color: #6D7175;
  }
  .plans-table td {
    text-align: center;
  }
  .plans-table .tick-icon {
    color: #008060; /* Shopify green for success */
  }
  .plans-table .cross-icon {
    color: #D82C0D; /* Shopify red for critical */
  }
`;

const plansData = [
  {
    feature: 'Manual Messaging',
    free: 'Up to 100 Contacts',
    growth: 'Unlimited',
    pro: 'Unlimited',
  },
  {
    feature: 'KPI Tracking & Reports',
    free: <Icon source={CheckIcon} />,
    growth: <Icon source={CheckIcon} />,
    pro: <Icon source={CheckIcon} />,
  },
  {
    feature: 'Automation Events/Month',
    free: '50 Total [ACR & COD only]',
    growth: '500 Total [250 Marketing (ACR+Upsell) + 250 Utility (COD/Order Confirmation+Order Fulfillment)]',
    pro: '1500 Total [750 Marketing + 750 Utility]',
  },
  {
    feature: 'Campaign Management',
    free: <Icon source={XIcon} />,
    growth: <Icon source={CheckIcon} />,
    pro: <Icon source={CheckIcon} />,
  },
  {
    feature: 'AI Smart Inbox',
    free: <Icon source={XIcon} />,
    growth: <Icon source={XIcon} />,
    pro: <Icon source={CheckIcon} />,
  },
  {
    feature: 'AI Chatbot (Q&A)',
    free: <Icon source={XIcon} />,
    growth: <Icon source={XIcon} />,
    pro: <Icon source={CheckIcon} />,
  },
  {
    feature: 'AI Actionable Insights',
    free: <Icon source={XIcon} />,
    growth: <Icon source={XIcon} />,
    pro: <Icon source={CheckIcon} />,
  },
];

export default function PlansPage() {
  return (
    <>
      <style>{tableStyles}</style>
      <Page title="Plans">
        <Layout>
          <Layout.Section>
            <Card>
              <table className="plans-table">
                <thead>
                  <tr>
                    <th><Text variant="headingMd" as="h3">Feature</Text></th>
                    <th className="plan-header">
                        <BlockStack gap="100">
                            <Text variant="headingMd" as="h3">Free Plan</Text>
                        </BlockStack>
                    </th>
                    <th className="plan-header">
                        <BlockStack gap="100">
                            <Text variant="headingMd" as="h3">Growth Plan</Text>
                            <Text as="p" tone="subdued">($20/mo)</Text>
                        </BlockStack>
                    </th>
                    <th className="plan-header">
                        <BlockStack gap="100">
                            <Text variant="headingMd" as="h3">Pro Plan</Text>
                            <Text as="p" tone="subdued">($50/mo)</Text>
                        </BlockStack>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {plansData.map((row) => (
                    <tr key={row.feature}>
                      <td className="feature-cell"><Text as="span">{row.feature}</Text></td>
                      <td>
                        <div className={typeof row.free === 'object' ? (row.free.props.source === CheckIcon ? 'tick-icon' : 'cross-icon') : ''}>
                          {row.free}
                        </div>
                      </td>
                      <td>
                        <div className={typeof row.growth === 'object' ? (row.growth.props.source === CheckIcon ? 'tick-icon' : 'cross-icon') : ''}>
                          {row.growth}
                        </div>
                      </td>
                      <td>
                        <div className={typeof row.pro === 'object' ? (row.pro.props.source === CheckIcon ? 'tick-icon' : 'cross-icon') : ''}>
                          {row.pro}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </Card>
          </Layout.Section>
        </Layout>
      </Page>
    </>
  );
}
