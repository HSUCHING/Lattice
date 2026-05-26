import { defineConfig } from 'tsdown';

export default defineConfig({
  entry: ['./src/index.ts'],
  format: 'esm',
  dts: true,
  fixedExtension: false,
  target: 'node22',
  banner: {
    js: '#!/usr/bin/env node',
  },
  deps: {
    onlyBundle: [],
  },
});
