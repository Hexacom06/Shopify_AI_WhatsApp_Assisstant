import { useEffect, useState } from 'react';
import * as api from '../api/client';

export type OrderConfirmationSettings = {
  enabled: boolean;
  onlyCodOrders: boolean;
  
  delayValue: number;
  delayUnit: 'seconds' | 'minutes' | 'hours';
  message: string;
  footer: string;

  imageType: 'custom' | 'none';
  imageUrl: string;
  viewOrderButtonText: string;

  buttons: Array<{ type: 'static'; title: string; url: string }>;
  quickReplies: Array<{ title: string; tag: string }>;

  // Advanced settings (minus dynamic targeting)
  respectQuietHours: boolean;
  quietHours: {
    start: string;
    end: string;
  };
  countries: string[];
  ordersFilter: { op: 'equal' | 'less' | 'greater'; value: string };
};

export function useOrderConfirmationFlow(flowId?: string) {
  const id = flowId || 'cod';
  const [settings, setSettings] = useState<OrderConfirmationSettings>({
    enabled: false,
    onlyCodOrders: true,
    delayValue: 2,
    delayUnit: 'seconds',
    message: 'Hello {{customer_first_name}},\nThanks for choosing us! Your order is on its way to the address you provided. Any questions? We\'re here on WhatsApp 👉 +11111111111',
    footer: '',
    imageType: 'none',
    imageUrl: '',
    viewOrderButtonText: 'View order details',
    buttons: [],
    quickReplies: [
        { title: 'Cancel', tag: 'Canceled' },
    ],
    respectQuietHours: true,
    quietHours: {
      start: '10:00 PM',
      end: '08:00 AM',
    },
    countries: [],
    ordersFilter: { op: 'equal', value: '' },
  });
  const [loading, setLoading] = useState(true);

  async function load() {
    setLoading(true);
    try {
      const flow = await api.flows.get(id);
      // Merge fetched settings with defaults
      setSettings(prev => ({ ...prev, ...flow }));
    } catch {
      // keep defaults if flow not yet exists
    } finally {
      setLoading(false);
    }
  }

  async function saveOnly(next: OrderConfirmationSettings) {
    setLoading(true);
    try {
      await api.flows.update(id, next);
      setSettings(next);
    } finally {
      setLoading(false);
    }
  }

  async function activate(next: OrderConfirmationSettings) {
    setLoading(true);
    try {
      await api.flows.update(id, next);
      await api.flows.enable(id);
      setSettings({ ...next, enabled: true });
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); /* eslint-disable-next-line */ }, [id]);

  return { settings, setSettings, saveOnly, activate, loading, load };
}
