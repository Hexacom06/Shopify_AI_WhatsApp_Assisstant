import { useEffect, useState } from 'react';
import * as api from '../api/client';

export type OrderUpsellSettings = {
  enabled: boolean;
  
  delayValue: number;
  delayUnit: 'minutes' | 'hours' | 'days';
  message: string;
  footer: string;

  imageType: 'custom' | 'none';
  imageUrl: string;
  
  buttons: Array<{ type: 'static'; title: string; url: string }>;
  quickReplies: string[];

  // Advanced settings
  useDynamicTargeting: boolean;
  respectQuietHours: boolean;
  quietHours: {
    start: string;
    end: string;
  };
  countries: string[];
  ordersFilter: { op: 'equal' | 'less' | 'greater'; value: string };
};

export function useOrderUpsellFlow(flowId?: string) {
  const id = flowId || 'upsell';
  const [settings, setSettings] = useState<OrderUpsellSettings>({
    enabled: false,
    delayValue: 7,
    delayUnit: 'days',
    message: 'Hi {{customer_first_name}}! We appreciate your recent purchase.\n\nAs a token of our gratitude, here\'s a 5% off promo code for your next order: Code5. Feel free to use it anytime within the next week. If you have any questions or need assistance, don\'t hesitate to contact us on WhatsApp +11111111111. Have a great day! 🙂',
    footer: 'To opt-out, Please reply "Stop"',
    imageType: 'none',
    imageUrl: '',
    buttons: [],
    quickReplies: ['Stop'],
    
    useDynamicTargeting: true,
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
      setSettings(prev => ({ ...prev, ...flow }));
    } catch {
      // keep defaults
    } finally {
      setLoading(false);
    }
  }

  async function saveOnly(next: OrderUpsellSettings) {
    setLoading(true);
    try {
      await api.flows.update(id, next);
      setSettings(next);
    } finally {
      setLoading(false);
    }
  }

  async function activate(next: OrderUpsellSettings) {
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
