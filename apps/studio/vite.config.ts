import { resolve } from 'node:path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      // Dev against live source for instant HMR while preserving clean package boundary
      '@mobistage/3d': resolve(__dirname, '../../packages/phone-3d/src/index.ts'),
    },
  },
  server: {
    port: 5173,
    host: true,
  },
});
