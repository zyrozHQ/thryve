/// <reference types="vitest/config" />
import { fileURLToPath, URL } from 'node:url';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'vite';

// Story 13-02 — runs only on the owner's laptop. Each instance the admin can
// switch between has its own dev-proxy prefix, `/instance/<name>/api`, which
// is rewritten to that backend's `/api` — so the backend needs no CORS.
const instanceTargets: Record<string, string> = {
  local: process.env.ADMIN_LOCAL_API ?? 'http://localhost:3000',
  production: process.env.ADMIN_PRODUCTION_API ?? 'https://thryve.zyrozhq.com',
};

export default defineConfig({
  root: fileURLToPath(new URL('.', import.meta.url)),
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
      '@shared-types': fileURLToPath(new URL('../../packages/shared-types/src/index.ts', import.meta.url)),
    },
  },
  server: {
    port: 4300,
    proxy: Object.fromEntries(
      Object.entries(instanceTargets).map(([name, target]) => [
        `/instance/${name}/api`,
        { target, changeOrigin: true, rewrite: (path: string) => path.replace(`/instance/${name}`, '') },
      ]),
    ),
  },
  build: {
    outDir: '../../dist/admin',
    emptyOutDir: true,
  },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./src/test/setup.ts'],
  },
});
