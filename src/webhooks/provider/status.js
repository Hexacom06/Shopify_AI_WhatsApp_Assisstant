// src/webhooks/provider/status.js
import { getProvider } from '../../providers/index.js';
import { handleProviderStatus } from '../../controllers/statusController.js';

const VERIFY_TWILIO = String(process.env.TWILIO_VERIFY_SIGNATURE || 'false') === 'true';
const allowInsecure = process.env.ALLOW_INSECURE_WEBHOOKS === 'true';

/**
 * POST /webhook/provider/status  (x-www-form-urlencoded)
 * Twilio message status → queued/sent/delivered/read/undelivered/failed
 */
export const providerStatus = async (req, res) => {
  try {
    const p = await getProvider();

    if (!allowInsecure && VERIFY_TWILIO) {
      const ok = await p.verifyInbound(req);
      if (!ok) return res.status(401).send('bad signature');
    }

    const evt = typeof p.parseStatusCallback === 'function' ? p.parseStatusCallback(req) : null;
    if (!evt) {
      console.warn('[providerStatus] No parseStatusCallback on provider');
      return res.send('OK');
    }

    await handleProviderStatus(evt);
    return res.send('OK');
  } catch (e) {
    console.error('providerStatus error:', e);
    return res.send('OK');
  }
};
