import path from 'node:path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@animation-graph/schema': path.resolve(__dirname, '../schema/src/index.ts'),
      '@animation-graph/runtime': path.resolve(__dirname, '../runtime/src/index.ts'),
    },
  },
  server: {
    port: 5173,
    open: true,
  },
});