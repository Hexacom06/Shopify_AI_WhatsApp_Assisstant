
/// <reference types="vite/client" />

export const ENV = {
  API_BASE_URL: import.meta.env.VITE_API_BASE_URL ?? '/api',
  API_DRIVER: (import.meta.env.VITE_API_DRIVER ?? 'real') as 'real' | 'mock',
  API_VERSION: import.meta.env.VITE_API_VERSION ?? '2025-09-01',
};
