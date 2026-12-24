import path from 'node:path';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: {
    alias: {
      '@animation-graph/schema': path.resolve(__dirname, '../schema/src/index.ts'),
    },
  },
});