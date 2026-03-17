// src/hooks/useAcrFlow.ts
import { useEffect, useState } from 'react';
import * as api from '../api/client';

export type AcrSettings = {
  enabled: boolean;
  delayMinutes: number; // NOTE: This seems legacy, but we'll leave it for now.
  
  // Touch 1 settings
  delayValue: number;
  delayUnit: 'minutes' | 'hours' | 'days';
  message: string;

  // Touch 2 settings
  touch2Enabled: boolean;
  touch2Settings: {
    delayValue: number;
    delayUnit: 'minutes' | 'hours' | 'days';
    message: string;
  };

  // Common settings
  useDynamicTargeting: boolean;
  respectQuietHours: boolean;
  quietHours: {
    start: string;
    end: string;
  };
  templateId: string;
  footer: string;
  imageType: 'dynamic' | 'custom' | 'none';
  imageUrl: string;
  ctaText: string;
  buttons: Array<{ type: string; title: string; url: string }>;
  quickReplies: string[];
  discountCode: string;
  countries: string[];
  ordersFilter: { op: 'equal' | 'less' | 'greater'; value: string };
};

export function useAcrFlow(flowId?: string) {
  const id = flowId || 'acr';
  const [settings, setSettings] = useState<AcrSettings>({
    enabled: false,
    delayMinutes: 30,
    
    // Touch 1
    delayValue: 30,
    delayUnit: 'minutes',
    message: 'Hey {{customer_first_name}}, you left items in your cart. Want to complete your order?',

    // Touch 2
    touch2Enabled: false,
    touch2Settings: {
      delayValue: 24,
      delayUnit: 'hours',
      message: 'Hey {{customer_first_name}}, just a reminder that you still have items in your cart. They are waiting for you!',
    },

    // Common
    useDynamicTargeting: true,
    respectQuietHours: true,
    quietHours: {
      start: '10:00 PM',
      end: '08:00 AM',
    },
    templateId: 'default',
    footer: 'To opt-out, Please reply "Stop"',
    imageType: 'dynamic',
    imageUrl: '',
    ctaText: 'Complete Your Order',
    buttons: [],
    quickReplies: ['Stop'],
    discountCode: '',
    countries: [],
    ordersFilter: { op: 'equal', value: '' },
  });
  const [loading, setLoading] = useState(true);

  async function load() {
    setLoading(true);
    try {
      const flow = await api.flows.get(id);
      setSettings({
        enabled: !!flow.enabled,
        delayMinutes: flow.delayMinutes ?? 30,

        // Touch 1
        delayValue: flow.delayValue ?? 30,
        delayUnit: flow.delayUnit ?? 'minutes',
        message: flow.message ?? settings.message,

        // Touch 2
        touch2Enabled: flow.touch2Enabled ?? false,
        touch2Settings: flow.touch2Settings ?? settings.touch2Settings,

        // Common
        useDynamicTargeting: flow.useDynamicTargeting ?? true,
        respectQuietHours: flow.respectQuietHours ?? true,
        quietHours: flow.quietHours ?? { start: '10:00 PM', end: '08:00 AM' },
        templateId: flow.templateId ?? 'default',
        footer: flow.footer ?? 'To opt-out, Please reply "Stop"',
        imageType: flow.imageType ?? 'dynamic',
        imageUrl: flow.imageUrl ?? '',
        ctaText: flow.ctaText ?? 'Complete Your Order',
        buttons: flow.buttons ?? [],
        quickReplies: flow.quickReplies ?? ['Stop'],
        discountCode: flow.discountCode ?? '',
        countries: flow.countries ?? [],
        ordersFilter: flow.ordersFilter ?? { op: 'equal', value: '' },
      });
    } catch {
      // keep defaults if flow not yet exists in mock
    } finally {
      setLoading(false);
    }
  }

  // keep for backward compatibility if you already call save()
  async function save(next: AcrSettings) {
    setLoading(true);
    try {
      await api.flows.update(id, {
        delayMinutes: next.delayMinutes,
        templateId: next.templateId,
        message: next.message,
      });
      setSettings(next);
    } finally {
      setLoading(false);
    }
  }

  // used by Configure (active) flow
  async function saveOnly(next: AcrSettings) {
    return save(next);
  }

  // used by Set up (inactive) flow
  async function activate(next: AcrSettings) {
    setLoading(true);
    try {
      await api.flows.update(id, {
        delayMinutes: next.delayMinutes,
        templateId: next.templateId,
        message: next.message,
      });
      await api.flows.enable(id);
      setSettings({ ...next, enabled: true });
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); /* eslint-disable-next-line */ }, [id]);

  return { settings, setSettings, save, saveOnly, activate, loading, load };
}