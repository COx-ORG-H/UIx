import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import { defineConfig } from 'tsup';

// Every .ts/.tsx under src/, in one sorted order. The declaration build hands these to one
// TypeScript program in this order, and the order the checker meets files in decides how it
// prints inferred unions (MotionList's intersected HTML attributes, NavItem's ref types). A
// glob lists files in directory order, which on a fresh Linux runner differs from run to run,
// so the API report flipped between two CI runs of the same code (merge queue, #322, 2026-11-20).
// Sorting makes the .d.ts output, and with it the API report, the same on every machine.
const sourceFiles = (dir: string): string[] => readdirSync(dir, { withFileTypes: true })
  .flatMap((e) => (e.isDirectory() ? sourceFiles(join(dir, e.name)) : /\.tsx?$/.test(e.name) ? [join(dir, e.name).split('\\').join('/')] : []));

// Optional peers stay external in both formats: Tiptap, marked and the emoji dataset
// belong to the consumer's install (and the emoji JSON is loaded on demand).
const external = ['react', 'react/jsx-runtime', 'react-dom', /^echarts(\/|$)/, /^@tiptap\//, 'marked', /^emojibase-data\//];

// Dual build (ADR-0016, Decision 5 — "emit use client from the build, per-file").
//
// ESM is emitted per-file (bundle: false) so every module keeps its own directive:
// the interactive components carry "use client" and the pure presentational ones do
// not, leaving them server-renderable in React Server Component graphs. A single
// bundle cannot express this — esbuild hoists the directive to the top and the whole
// library becomes client-only (exactly what the old consumer post-patch did).
//
// CJS is bundled. esbuild does not rewrite relative import extensions in no-bundle
// mode, so a per-file CJS build emits require("./X.js") pointing at the ESM file
// (ERR_REQUIRE_ESM). Bundling sidesteps that, and CJS consumers are not RSC, so the
// per-file directive split is irrelevant for this format.
//
// Neither config cleans. tsup runs the configs of an array in parallel and `clean` is
// per config: it lists outDir, then unlinks what it listed, whenever that config gets
// there. Both write to dist/, so `clean: true` on the ESM config deleted the CJS bundles
// in every build where the CJS config had written them first, and tsup still exited 0
// (about one build in five on Windows, 2026-10-08). dist/ is removed once, before tsup
// starts, by scripts/clean-dist.mjs (see the build and dev scripts), and
// scripts/check-dist.mjs fails the build when an `exports` target is missing.
export default defineConfig([
  {
    entry: sourceFiles('src').sort(),
    format: ['esm'],
    dts: true,
    bundle: false,
    external,
    target: 'es2020',
    outDir: 'dist',
    clean: false,
    esbuildOptions(opts) {
      opts.charset = 'utf8';
    },
  },
  {
    entry: {
      index: 'src/index.ts',
      chart: 'src/chart.ts',
      'chart-preset': 'src/chart-preset.tsx',
      'chart-analytic': 'src/chart-analytic.tsx',
      'rich-text': 'src/rich-text.ts',
      markdown: 'src/markdown.ts',
      emoji: 'src/emoji.ts',
      icons: 'src/icons.ts',
      'icons-intrinsic': 'src/icons-intrinsic.ts',
      'locales/en': 'src/locales/en.ts',
      'locales/de': 'src/locales/de.ts',
      'locales/bs': 'src/locales/bs.ts',
      'locales/hr': 'src/locales/hr.ts',
      'locales/sr-Latn': 'src/locales/sr-Latn.ts',
      'locales/sr-Cyrl': 'src/locales/sr-Cyrl.ts',
    },
    format: ['cjs'],
    dts: true,
    bundle: true,
    external,
    target: 'es2020',
    outDir: 'dist',
    clean: false,
    esbuildOptions(opts) {
      opts.charset = 'utf8';
    },
  },
]);
