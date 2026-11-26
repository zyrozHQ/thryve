/// <reference types="vitest/config" />
import { fileURLToPath, URL } from 'node:url';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// The PWA calls a same-origin `/api`. Locally the Vite dev server proxies it
// to a backend (THRYVE_API, default the local `nx serve backend`); on Vercel
// a rewrite in vercel.json proxies it to production. So the backend needs no
// CORS, and the API key never ships in the bundle — it's typed in on the
// device (see src/core/storage.ts).
const apiTarget = process.env.THRYVE_API ?? 'http://localhost:3000';

export default defineConfig({
  root: fileURLToPath(new URL('.', import.meta.url)),
  plugins: [react()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
      '@shared-types': fileURLToPath(new URL('../../packages/shared-types/src/index.ts', import.meta.url)),
    },
  },
  server: {
    port: 4400,
    host: true,
    // Phone testing goes through an HTTPS dev tunnel (service workers and push
    // need a secure origin); allow those hostnames.
    allowedHosts: ['.devtunnels.ms', '.ngrok-free.app', '.trycloudflare.com', 'localhost'],
    proxy: {
      '/api': { target: apiTarget, changeOrigin: true },
    },
  },
  preview: {
    port: 4400,
    host: true,
    allowedHosts: ['.devtunnels.ms', '.ngrok-free.app', '.trycloudflare.com', 'localhost'],
    proxy: {
      '/api': { target: apiTarget, changeOrigin: true },
    },
  },
  build: {
    outDir: '../../dist/pwa',
    emptyOutDir: true,
  },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./src/test/setup.ts'],
  },
});
