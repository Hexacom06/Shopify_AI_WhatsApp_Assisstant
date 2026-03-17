// src/providers/base.js
import { WhatsAppProvider } from './core.js';

let _providerSingleton = null;

export async function getProvider() {
  if (_providerSingleton) return _providerSingleton;

  const choice = String(process.env.WHATSAPP_PROVIDER || 'gupshup').toLowerCase();

  if (choice === 'twilio') {
    const { TwilioProvider } = await import('./twilio.js'); // dynamic import avoids circular init
    _providerSingleton = new TwilioProvider();
    return _providerSingleton;
  }
  if (choice === 'gupshup') {
    const { GupshupProvider } = await import('./gupshup.js');
    _providerSingleton = new GupshupProvider();
    return _providerSingleton;
  }

  throw new Error(`Unknown WHATSAPP_PROVIDER: ${choice}`);
}

/**
 * Provider-agnostic send used by your flows.
 * Supports:
 *  - channel='template' (default) → uses TEMPLATE_MAP + Twilio Content SID
 *  - channel='freeform'          → uses TEMPLATE_MAP fallbackText
 *  - channel='text'              → send raw body text (no template)
 */
export async function sendUsingProvider({
  to,
  templateKey,
  variables = {},
  channel = 'template',
  text,
}) {
  const p = await getProvider();

  // Raw free text (only if your WA sender allows it)
  if (channel === 'text') {
    if (!text) throw new Error('sendUsingProvider: text required for channel=text');
    return p.sendTemplate({ to, body: text });
  }

  if (!templateKey) throw new Error('sendUsingProvider: templateKey is required unless channel=text');

  const tpl = TEMPLATE_MAP[templateKey];
  if (!tpl) throw new Error(`Unknown templateKey ${templateKey}`);

  // Explicit freeform channel or template typed as freeform
  if (tpl.type === 'freeform' || channel === 'freeform') {
    return p.sendTemplate({ to, body: tpl.fallbackText(variables) });
  }

  // Template via Twilio Content SID
  const contentSid = tpl.contentSid();
  if (contentSid) {
    return p.sendTemplate({
      to,
      contentSid,
      contentVariables: tpl.contentVars(variables),
    });
  }

  throw new Error(
    `Template ${templateKey} missing Content SID. Set the proper TWILIO_CONTENT_SID_* environment variable.`
  );
}

/**
 * Map logical template keys → Twilio Content SIDs (via env) and fallbacks.
 * IMPORTANT:
 * - Content templates usually use positional variables {1},{2},...
 * - Keep fallbackText concise; free-form is only safe within the 24h window.
 */
export const TEMPLATE_MAP = {
  // ─────────────────────────────────────────────────────────────
  // Order placed
  // Env: TWILIO_ORDER_PLACED_CONTENT_SID
  // ─────────────────────────────────────────────────────────────
  ORDER_PLACED_V1: {
    type: 'template',
    contentSid: () => process.env.TWILIO_ORDER_PLACED_CONTENT_SID || '',
    contentVars: ({ orderName }) => ({ 1: orderName || '' }),
    fallbackText: ({ orderName }) => `Thanks! Your order ${orderName || ''} is placed.`,
  },

  // ─────────────────────────────────────────────────────────────
  // ACR T1
  // Env: TWILIO_CONTENT_SID_ACR_T1
  // ─────────────────────────────────────────────────────────────
  ACR_V1: {
    type: 'template',
    contentSid: () => process.env.TWILIO_CONTENT_SID_ACR_T1 || '',
    contentVars: ({ checkoutUrl, checkoutToken, discountCode }) => ({
      1: checkoutUrl || checkoutToken || '',
      2: discountCode || '',
    }),
    fallbackText: ({ checkoutUrl, checkoutToken }) =>
      `You left items in your cart. Complete your order: ${checkoutUrl || checkoutToken || ''}`,
  },

  // ACR VIP flavor
  ACR_VIP_V1: {
    type: 'template',
    contentSid: () =>
      process.env.TWILIO_CONTENT_SID_ACR_VIP ||
      process.env.TWILIO_CONTENT_SID_ACR_T1 ||
      '',
    contentVars: ({ checkoutUrl, checkoutToken, discountCode }) => ({
      1: checkoutUrl || checkoutToken || '',
      2: discountCode || '',
    }),
    fallbackText: ({ checkoutUrl, checkoutToken }) =>
      `We saved your cart. Pick up where you left off: ${checkoutUrl || checkoutToken || ''}`,
  },

  // ACR T2
  // Env: TWILIO_CONTENT_SID_ACR_T2
  ACR_T2_V1: {
    type: 'template',
    contentSid: () => process.env.TWILIO_CONTENT_SID_ACR_T2 || '',
    contentVars: ({ checkoutUrl, checkoutToken }) => ({
      1: checkoutUrl || checkoutToken || '',
    }),
    fallbackText: ({ checkoutUrl, checkoutToken }) =>
      `Still want these items? Finish checkout: ${checkoutUrl || checkoutToken || ''}`,
  },

  // Optional free-form ACR (within 24h)
  ACR_FREEFORM_V1: {
    type: 'freeform',
    contentSid: () => '',
    contentVars: () => ({}),
    fallbackText: ({ checkoutUrl, checkoutToken }) =>
      `Hey! Noticed you left your cart. Here’s your link: ${checkoutUrl || checkoutToken || ''}`,
  },

  // ─────────────────────────────────────────────────────────────
  // COD confirm prompt
  // Env: TWILIO_CONTENT_SID_COD_CONFIRM
  // ─────────────────────────────────────────────────────────────
  COD_CONFIRM_V1: {
    type: 'template',
    contentSid: () => process.env.TWILIO_CONTENT_SID_COD_CONFIRM || '',
    contentVars: ({ orderNumber, yesKeyword = 'YES', noKeyword = 'NO' }) => ({
      1: orderNumber || '',
      2: yesKeyword,
      3: noKeyword,
    }),
    fallbackText: ({ orderNumber, yesKeyword = 'YES', noKeyword = 'NO' }) =>
      `Confirm COD order ${orderNumber || ''}? Reply ${yesKeyword} to confirm or ${noKeyword} to cancel.`,
  },

  // ─────────────────────────────────────────────────────────────
  // COD ACK (your missing piece)
  // Env: TWILIO_CONTENT_SID_COD_ACK
  // ─────────────────────────────────────────────────────────────
  COD_ACK_V1: {
    type: 'template',
    contentSid: () => process.env.TWILIO_CONTENT_SID_COD_ACK || '',
    contentVars: ({ orderNumber }) => ({ 1: orderNumber || '' }),
    fallbackText: ({ orderNumber }) =>
      `Thanks! Your COD order ${orderNumber || ''} is confirmed.`,
  },

  // ─────────────────────────────────────────────────────────────
  // WISMO
  // Env: TWILIO_CONTENT_SID_WISMO
  // ─────────────────────────────────────────────────────────────
  WISMO_V1: {
    type: 'template',
    contentSid: () => process.env.TWILIO_CONTENT_SID_WISMO || '',
    contentVars: ({ trackingUrl, eta, orderNumber }) => ({
      1: orderNumber || '',
      2: eta || '',
      3: trackingUrl || '',
    }),
    fallbackText: ({ orderNumber, trackingUrl, eta }) =>
      `Status for ${orderNumber || ''}: ${eta || 'On the way'}. Track: ${trackingUrl || ''}`,
  },
};

export { WhatsAppProvider };
