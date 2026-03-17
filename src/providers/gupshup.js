// src/services/gupshup.js
import fetch from 'node-fetch';

const PARTNER_BASE =
  process.env.GUPSHUP_PARTNER_BASE || 'https://partner.gupshup.io';
const API_BASE = process.env.GUPSHUP_API_BASE || 'https://api.gupshup.io';

let cachedPartnerToken = process.env.GUPSHUP_PARTNER_TOKEN || null;

/** Get or fetch Partner JWT (Bearer) */
async function partnerLogin() {
  if (cachedPartnerToken) return cachedPartnerToken;

  const email = process.env.GUPSHUP_PARTNER_EMAIL;
  const password = process.env.GUPSHUP_PARTNER_PASSWORD;

  if (!email || !password) {
    throw new Error(
      'Missing GUPSHUP_PARTNER_EMAIL / GUPSHUP_PARTNER_PASSWORD and no GUPSHUP_PARTNER_TOKEN'
    );
  }

  const encodedParams = new URLSearchParams();
  encodedParams.set('password', 'Anindya@9415');
  encodedParams.set('email', 'admin@thetraveldelight.com');

  const r = await fetch(`${PARTNER_BASE}/partner/account/login`, {
    method: 'POST',
    headers: {
      accept: 'application/json',
      'content-type': 'application/x-www-form-urlencoded',
    },
    body: encodedParams,
  });
  const json = await r.json().catch(() => (
    console.log('Failed to parse login response')
  ));
  if (!r.ok || !json?.token) {
    throw new Error(
      `Partner login failed ${r.status}: ${JSON.stringify(json)}`
    );
  }
  cachedPartnerToken = json.token;
  return cachedPartnerToken;
}

async function partnerGET(path, query = {}) {
  const token = await partnerLogin();
  const qs = new URLSearchParams(query).toString();
  const resp = await fetch(`${PARTNER_BASE}${path}${qs ? `?${qs}` : ''}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  const json = await resp.json().catch(() => ({}));
  if (!resp.ok)
    throw new Error(
      `Gupshup GET ${path} ${resp.status}: ${JSON.stringify(json)}`
    );
  return json;
}

async function partnerPOST(path, payload) {
  const token = await partnerLogin();
  const resp = await fetch(`${PARTNER_BASE}${path}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(payload || {}),
  });
  const json = await resp.json().catch(() => ({}));
  if (!resp.ok)
    throw new Error(
      `Gupshup POST ${path} ${resp.status}: ${JSON.stringify(json)}`
    );
  return json;
}

async function partnerPUT(path, payload) {
  const token = await partnerLogin();
  const resp = await fetch(`${PARTNER_BASE}${path}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(payload || {}),
  });
  const json = await resp.json().catch(() => ({}));
  if (!resp.ok)
    throw new Error(
      `Gupshup PUT ${path} ${resp.status}: ${JSON.stringify(json)}`
    );
  return json;
}

/** Start onboarding: Create Partner App → get Embed Link (popup) */
export async function startPartnerOnboarding({ shop, callbackUrl }) {
  const solutionId = process.env.GUPSHUP_SOLUTION_ID; // include only if your tenant needs it
  const host = process.env.HOST; // e.g. https://rohit.localdevelopment.online
  if (!host) throw new Error('HOST env missing');

  // 1) Create App
  const createPayload = {
    ...(solutionId ? { solutionId } : {}),
    displayName: shop?.name || shop?.domain || 'My Store',
    callbackUrl: callbackUrl || `${host}/api/gupshup/psp/callback`,
  };
  const created = await partnerPOST('/partner/app', createPayload);
  const appId = created?.appId || created?.data?.appId;
  if (!appId)
    throw new Error(
      `Create App did not return appId: ${JSON.stringify(created)}`
    );

  // 2) (Optional) set contact details now or later
  // await partnerPUT(`/partner/app/${appId}/onboarding/contact`, {
  //   contactEmail: shop?.email || 'admin@example.com',
  //   contactName: shop?.name || 'Owner',
  //   contactNumber: shop?.phoneNumber || '+911234567890',
  // });

  // 3) Get embed link
  const embed = await partnerGET(
    `/partner/app/${encodeURIComponent(appId)}/onboarding/embed-link`,
    {
      regenerate: 'false',
      user: 'merchant',
      lang: 'en',
    }
  );
  const popupUrl = embed?.embedUrl || embed?.url || embed?.data?.embedUrl;
  if (!popupUrl)
    throw new Error(`Embed link not returned: ${JSON.stringify(embed)}`);

  return { appId, popupUrl };
}

/** Poll onboarding status. If your tenant exposes a details endpoint, use that. */
export async function appDetails(appId) {
  return partnerGET(`/partner/app/${encodeURIComponent(appId)}/details`);
}

/** Messaging (kept as-is): use apikey on api.gupshup.io */
export async function sendTemplateMessage({
  apiKey,
  to,
  template,
  params,
  language = 'en',
}) {
  const res = await fetch(`${API_BASE}/wa/api/v1/template/msg`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', apikey: apiKey },
    body: JSON.stringify({ to, template, language, params }),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok)
    throw new Error(
      `Template send failed: ${res.status} ${JSON.stringify(json)}`
    );
  return json;
}

export async function sendSessionMessage({ apiKey, to, text }) {
  const res = await fetch(`${API_BASE}/wa/api/v1/msg`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', apikey: apiKey },
    body: JSON.stringify({ to, type: 'text', text }),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok)
    throw new Error(
      `Session send failed: ${res.status} ${JSON.stringify(json)}`
    );
  return json;
}
