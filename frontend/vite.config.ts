import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath, URL } from 'node:url';

const VENDOR = /node_modules\/(react|react-dom|react-router|react-router-dom|scheduler)\//;

// Routes du back NestJS (docs/plan.md, section 3) relayées vers lui en dev : pas de CORS.
const BACK = process.env.BACK_URL ?? 'http://localhost:3000';
const API_ROUTES = ['/kaspa', '/stats', '/traces', '/audit', '/invoice', '/ai-call', '/verify', '/models', '/budget', '/documents', '/demo'];

export default defineConfig({
  plugins: [react()],
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  server: { port: 5173, proxy: Object.fromEntries(API_ROUTES.map((r) => [r, BACK])) },
  build: {
    target: ['es2020', 'safari13'], // old Safari/iOS
    cssTarget: 'safari13',
    rollupOptions: { output: { manualChunks: (id: string) => (VENDOR.test(id) ? 'vendor' : undefined) } },
  },
});
