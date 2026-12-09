#!/usr/bin/env node
/* Consumer-visible budgets for all tree-shaken ECharts entries. entry-size.mjs externalizes
 * peer dependencies for the core surface, so this explicit esbuild check bundles ECharts while
 * keeping only React external, matching a real application bundle.
 *   chart           ≤ 185 kB Brotli (bar, line, pie, scatter + standard components on echarts/core, SVG)
 *   chart/preset    ≤ 170 kB Brotli (line, bar, pie, SVG)
 *   chart/analytic  ≤ 185 kB Brotli (line, bar, scatter + marks, visual map, zoom, axis pointer — HAR-1553)
 * Also verifies that with browser `typeof Buffer === "undefined"`, dead-code elimination removes
 * zrender's SSR base64 Buffer fallback so zero `Buffer` references remain in client bundles. */
import { build } from 'esbuild';
import { brotliCompressSync, gzipSync, constants } from 'node:zlib';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const packageRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const BUDGETS = [
  { name: 'chart', file: 'dist/chart.js', limit: 185_000 },
  { name: 'chart preset', file: 'dist/chart-preset.js', limit: 170_000 },
  { name: 'chart analytic', file: 'dist/chart-analytic.js', limit: 185_000 },
];

let failed = false;
for (const { name, file, limit } of BUDGETS) {
  const result = await build({
    entryPoints: [resolve(packageRoot, file)],
    bundle: true,
    minify: true,
    write: false,
    platform: 'browser',
    format: 'esm',
    charset: 'utf8',
    define: {
      'process.env.NODE_ENV': '"production"',
      Buffer: 'undefined',
    },
    external: ['react', 'react-dom', 'react/jsx-runtime'],
  });
  const contents = result.outputFiles[0].contents;
  const gzip = gzipSync(contents, { level: constants.Z_BEST_COMPRESSION }).length;
  const size = brotliCompressSync(contents, {
    params: {
      [constants.BROTLI_PARAM_QUALITY]: 11,
      [constants.BROTLI_PARAM_MODE]: constants.BROTLI_MODE_TEXT,
    },
  }).length;
  const line = `${name} is ${(contents.length / 1000).toFixed(2)} kB min / ${(gzip / 1000).toFixed(2)} kB gzip / ${(size / 1000).toFixed(2)} kB Brotli; limit is ${limit / 1000} kB`;
  if (size > limit) {
    console.error(`✗ ${line}`);
    failed = true;
  } else {
    console.log(`✓ ${line}`);
  }
  if (/\bBuffer\b/.test(result.outputFiles[0].text)) {
    console.error(`✗ ${name} still references Node Buffer even with browser DefinePlugin`);
    failed = true;
  }
}
if (failed) process.exit(1);
