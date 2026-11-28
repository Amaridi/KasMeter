import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath, URL } from 'node:url';

const VENDOR = /node_modules\/(react|react-dom|react-router|react-router-dom|scheduler)\//;

export default defineConfig({
  plugins: [react()],
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  build: {
    target: ['es2020', 'safari13'], // old Safari/iOS
    cssTarget: 'safari13',
    rollupOptions: { output: { manualChunks: (id: string) => (VENDOR.test(id) ? 'vendor' : undefined) } },
  },
});
