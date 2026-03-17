import { TEMPLATES } from './registry.js';

/**
 * Decides how to send: hardcoded text (today) vs Content SID (future).
 * Returns one of:
 *  - { mode: 'content', contentSid, contentVariables }
 *  - { mode: 'text', body }
 */
export function renderTemplateForProvider(
  templateKey,
  vars = {},
  provider = 'twilio'
) {
  const spec = TEMPLATES[templateKey];
  if (!spec) throw new Error(`Unknown template key: ${templateKey}`);

  // FUTURE PATH: If an env var is present, we assume the provider supports templates
  const contentSid = process.env[spec.envKey];
  if (contentSid) {
    // Provider: Twilio Content requires numeric string keys; we already map that.
    const contentVariables = JSON.stringify(spec.toContentVars(vars));
    return { mode: 'content', contentSid, contentVariables };
  }

  // TODAY PATH: Hardcoded approved text (no variables used right now)
  return { mode: 'text', body: spec.textFallback(vars) };
}
