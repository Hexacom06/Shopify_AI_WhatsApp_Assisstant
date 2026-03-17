import { useEffect, useReducer, useState } from 'react';
import { isEqual } from 'lodash-es';
import * as api from '../api/client';
import { WidgetSettings } from '../types/widget';
import { useAppBridge } from '@shopify/app-bridge-react';
import { Redirect } from '@shopify/app-bridge/actions';

type ServerPayload = {
  phone: string;
  label?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl' | 'xxl';
  position?: 'left' | 'right';
  accentColor?: string;
  theme?: 'light' | 'dark';
  prefill?: string;
  includeUrl?: boolean;
  chatWindow?: boolean;
  zIndex?: number;
  desktopType?: 'wa' | 'web';
  device?: 'both' | 'desktop' | 'mobile';
  // NEW 👇
  isEnabled?: boolean;
  iconId?: string;
};

function normalizeFromServer(s: Partial<ServerPayload>): WidgetSettings {
  const phone = (s.phone || '').replace(/\D/g, '');
  // naive split: if it starts with +91 use that as country code; else default to +91
  const countryCode =
    phone.startsWith('91') || phone.startsWith('+91')
      ? '+91'
      : phone.startsWith('+')
        ? '+' + phone.slice(1, phone.length - (phone.length - 2))
        : '+91';
  const phoneNumber = phone.replace(/^\+?91/, ''); // adjust if you support multiple countries

  return {
    isEnabled: s.isEnabled !== false,
    countryCode,
    phoneNumber,
    buttonLabel: s.label ?? 'Chat with us',
    size: (s.size as WidgetSettings['size']) ?? 'md',
    shape: 'circle',
    backgroundColor: s.accentColor ?? '#25D366',
    textColor: '#FFFFFF',
    showGreeting: false,
    greetingText: 'Hey there! How can we help?',
    prefilledMessage: s.prefill ?? 'I have a question about my order.',
    iconId: s.iconId || 'wa-icon-1',
    positionDesktop: s.position === 'left' ? 'left' : 'right',
    positionMobile: 'right',
    deviceDisplay: s.device ?? 'both',
    whatsAppType: (s.desktopType as any) ?? 'web',
  };
}

function buildPayload(
  ui: WidgetSettings,
  saved?: Partial<ServerPayload> | null
): ServerPayload {
  const combinedPhone =
    `${ui.countryCode || ''}${ui.phoneNumber || ''}`.replace(/\D/g, '');
  const position: ServerPayload['position'] = ui.positionDesktop?.includes(
    'left'
  )
    ? 'left'
    : 'right';

  return {
    phone: combinedPhone || saved?.phone || '',
    label: ui.buttonLabel,
    size: ui.size as any, // supports 'sm'|'md'|'lg'|'xl'|'xxl'
    position,
    accentColor: ui.backgroundColor,
    theme: 'light',
    prefill: ui.prefilledMessage,
    includeUrl: undefined, // wire later if you surface it in UI
    chatWindow: undefined, // wire later
    zIndex: 9300,
    desktopType: ui.whatsAppType as any, // 'wa'|'web'
    device: ui.deviceDisplay as any, // 'both'|'desktop'|'mobile'
    isEnabled: !!ui.isEnabled,
    iconId: ui.iconId || 'wa-icon-1',
  };
}

type Action =
  | { type: 'SET_FIELD'; field: keyof WidgetSettings; value: any }
  | { type: 'RESET'; payload: WidgetSettings };

function reducer(state: WidgetSettings, action: Action): WidgetSettings {
  switch (action.type) {
    case 'SET_FIELD':
      return { ...state, [action.field]: action.value };
    case 'RESET':
      return action.payload;
    default:
      return state;
  }
}

const initialSettings: WidgetSettings = {
  isEnabled: true,
  countryCode: '+91',
  phoneNumber: '',
  buttonLabel: 'Chat with us',
  size: 'md', // supports 'sm'|'md'|'lg'|'xl'|'xxl'
  shape: 'circle',
  backgroundColor: '#25D366',
  textColor: '#FFFFFF',
  showGreeting: false,
  greetingText: 'Hey there! How can we help?',
  prefilledMessage: 'I have a question about my order.',
  iconId: 'whatsapp-default-1',
  positionDesktop: 'right',
  positionMobile: 'right',
  deviceDisplay: 'both',
  whatsAppType: 'web',
};

export function useWhatsAppButton() {
  const [savedSettings, setSavedSettings] =
    useState<WidgetSettings>(initialSettings);
  const [draftSettings, dispatch] = useReducer(reducer, initialSettings);

  const isDirty = !isEqual(savedSettings, draftSettings);

  // Mock data fetching on mount
  useEffect(() => {
    async function fetchSettings() {
      try {
        // If you have api.waButton.get() that returns the server shape:
        // normalize server → WidgetSettings here
        console.log('Fetching WA button settings...');
        const server = await api.waButton.get();
        const ui = normalizeFromServer(server.s);
        console.log('UI:--', ui);

        const st = await api.theme.embedStatus();
        console.log('Embed status:', st);
        const enabled = !!(st?.data?.enabled ?? st?.enabled);
        const ui2 = { ...ui, isEnabled: enabled };
        console.log('UI2:--', ui2);
        setSavedSettings(ui2);
        dispatch({ type: 'RESET', payload: ui2 });
      } catch (e) {
        console.warn('Failed to load WA button settings', e);
        dispatch({ type: 'RESET', payload: initialSettings });
        setSavedSettings(initialSettings);
      }
    }
    fetchSettings();
  }, []);

  // inside component:
  const app = useAppBridge();

  async function onEnableWidgetClick() {
    try {
      const st = await api.theme.embedStatus();
      const themeId = st?.data?.themeId ?? st?.themeId;

      // Must match server constants
      const APP_KEY = import.meta.env.VITE_SHOPIFY_API_KEY;
      const WA_EMBED_HANDLE = 'wa-chat-button';

      const path =
        `/admin/themes/${themeId || 'current'}/editor` +
        `?context=apps&activateAppId=${APP_KEY}/app_embeds/${WA_EMBED_HANDLE}`;

      Redirect.create(app).dispatch(Redirect.Action.ADMIN_PATH, path);
    } catch {
      Redirect.create(app).dispatch(
        Redirect.Action.ADMIN_PATH,
        '/admin/themes/current/editor?context=apps'
      );
    }
  }

  async function saveSettings() {
    // 1) Build server payload from current draft
    const payload = buildPayload(draftSettings, null);

    if (!payload.phone) throw new Error('Phone is required');

    // 2) Call your API
    const res = await api.waButton.put(payload);

    // 3) The server may echo saved record back — normalize again (or reuse draft)
    const savedServer: Partial<ServerPayload> = (res?.data?.data ??
      res?.data ??
      {}) as any;
    const ui = savedServer?.phone
      ? normalizeFromServer(savedServer)
      : draftSettings;

    // 4) Update state: saved = draft, isDirty resets
    setSavedSettings(ui);
    dispatch({ type: 'RESET', payload: ui });
    return ui;
  }

  function discardChanges() {
    dispatch({ type: 'RESET', payload: savedSettings });
  }
  function setField<K extends keyof WidgetSettings>(
    field: K,
    value: WidgetSettings[K]
  ) {
    dispatch({ type: 'SET_FIELD', field, value });
  }

  return {
    settings: draftSettings,
    isDirty,
    saveSettings,
    discardChanges,
    setField,
    dispatch,
    onEnableWidgetClick,
  };
}
