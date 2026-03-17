// src/providers/index.js
// Safe re-export shim over ./base.js that tolerates missing named helpers.

import * as base from './base.js';

// Re-export what's present in base.js (without causing named-export crashes)
export const getProvider = base.getProvider;
export const sendUsingProvider = base.sendUsingProvider;
export const templateRegistry = base.templateRegistry;

// Back-compat: expose sendTemplateUsingProvider even if base.js doesn't implement it.
export async function sendTemplateUsingProvider(...args) {
  if (typeof base.sendTemplateUsingProvider === 'function') {
    return base.sendTemplateUsingProvider(...args);
  }
  if (typeof base.sendUsingProvider === 'function') {
    // Support both object-style and positional args
    if (args.length === 1 && typeof args[0] === 'object') {
      const payload = { ...args[0], kind: 'template' };
      return base.sendUsingProvider(payload);
    }
    const [providerName, to, templateName, variables, options] = args;
    return base.sendUsingProvider({
      providerName,
      to,
      templateName,
      variables,
      kind: 'template',
      ...(options || {}),
    });
  }
  throw new Error(
    '[providers/index] Neither sendTemplateUsingProvider nor sendUsingProvider are available in base.js'
  );
}
