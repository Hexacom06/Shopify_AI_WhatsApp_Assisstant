import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from 'tailwindcss';
import autoprefixer from 'autoprefixer';
import svgr from 'vite-plugin-svgr';

export default defineConfig({
  plugins: [react(), svgr()],
  css: { postcss: { plugins: [tailwindcss, autoprefixer] } },
  base: '/',
  server: {
    https: false,
    host: '0.0.0.0',
    port: 5173,
    cors: true,
    headers: {
      'Content-Security-Policy':
        'frame-ancestors https://*.myshopify.com https://admin.shopify.com;',
    },
    allowedHosts: ['rohit.localdevelopment.online', 'ani.localdevelopment.online', 'localhost'],
    hmr: {
      protocol: 'wss',
      clientPort: 443,
      // remove 'host' here to avoid EADDRNOTAVAIL; the client will use window.location.host
    },
  },
  build: {
    outDir: 'dist',
    assetsDir: 'assets',
    rollupOptions: { output: { manualChunks: undefined } },
  },
});
