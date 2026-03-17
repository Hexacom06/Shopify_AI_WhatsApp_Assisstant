type Options = RequestInit & { idempotencyKey?: string };

// A resolver function we can inject at app startup
let _tokenResolver: null | (() => Promise<string>) = null;
let shopDomain: string | null = null;

/**
 * Call this once at app startup (see AppBootstrapper).
 * Example: setTokenResolver(() => getSessionToken(app));
 */
export function setTokenResolver(fn: () => Promise<string>) {
  _tokenResolver = fn;
}

export function setShopDomain(domain: string) {
  shopDomain = domain;
}
export async function http(path: string, opts: RequestInit = {}) {
  const url = path.startsWith('/api') ? path : `/api${path.startsWith('/') ? '' : '/'}${path}`;

  async function doFetch(forceFreshToken = false) {
    const headers = new Headers(opts.headers || {});
    const hasBody = opts.body != null && !(opts.body instanceof FormData);
    if (hasBody && !headers.has('Content-Type')) headers.set('Content-Type', 'application/json');

    // attach shop domain if you wired setShopDomain() earlier
    if ((window as any).__SHOP_DOMAIN && !headers.has('X-Shopify-Shop-Domain')) {
      headers.set('X-Shopify-Shop-Domain', (window as any).__SHOP_DOMAIN);
    }

    // attach/refresh App Bridge session token via your resolver
    if (forceFreshToken || !headers.has('Authorization')) {
      try {
        // replace getFreshToken() with your actual token resolver if named differently
        const token = await getFreshToken();
        if (token) headers.set('Authorization', `Bearer ${token}`);
      } catch {}
    }

    const res = await fetch(url, { ...opts, headers }); // << use 'res'

    // one auto-retry on 401 with a fresh token
    if (res.status === 401 && !forceFreshToken) {
      return doFetch(true);
    }

    const isJson = (res.headers.get('content-type') || '').includes('application/json');
    const data = isJson ? await res.json().catch(() => null) : await res.text();

    if (!res.ok) {
      const message =
        (data && (data.message || data.error || data.errors)) ||
        res.statusText ||
        'Request failed';
      const err: any = new Error(message);
      err.status = res.status;
      err.data = data;
      throw err;
    }

    return { data, headers: res.headers };
  }

  // make sure this exists in your module (token resolver you set from App.jsx)
  async function getFreshToken(): Promise<string | null> {
    try {
      // @ts-ignore
      return (await (_tokenResolver?.() ?? null)) || null;
    } catch {
      return null;
    }
  }

  return doFetch(false);
}


