import { build } from 'esbuild';
import { mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../../..');
const outfile = resolve(root, 'preview/cocos/runtime/performance-runtime.js');

mkdirSync(dirname(outfile), { recursive: true });

await build({
  entryPoints: [resolve(root, 'preview/cocos/runtime-entry.ts')],
  outfile,
  bundle: true,
  format: 'esm',
  platform: 'neutral',
  target: 'es2020',
  sourcemap: true,
  alias: {
    '@animation-graph/schema': resolve(root, 'packages/schema/src/index.ts'),
  },
});

console.log(`wrote ${outfile}`);
