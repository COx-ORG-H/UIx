#!/usr/bin/env node
/* Bundle budget for `@tensor_1/react` entries (roadmap #22 + bundle audit).
 * The chart entries have hard limits with ECharts bundled in check-chart-preset-size.mjs;
 * every other entry and tree-shaking probe is gated here against `etc/entry-size.baseline.json`
 * (max(2%, 512 B) tolerance) plus structural checks ensuring lazy/zero-data subpaths never
 * pull heavy peer payloads into initial chunks.
 *
 * Modes:
 *   (default)  print the table.
 *   --check    fail when any metric grew past max(2% of its baseline, 512 B), an entry was
 *              added or removed without --update, or a subpath isolation invariant broke.
 *   --update   rewrite only the entries that moved past tolerance, new or gone.
 *   --json     print measurements as JSON.
 *
 * Baseline: packages/react/etc/entry-size.baseline.json.   npm run size / npm run size:update */
import { build } from 'esbuild';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { brotliCompressSync, constants as zlib, gzipSync } from 'node:zlib';

const PKG = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const BASELINE_REL = 'etc/entry-size.baseline.json';
const BASELINE_PATH = join(PKG, BASELINE_REL);
export const METRICS = ['min', 'gzip', 'brotli'];
export const TOLERANCE_PCT = 0.02;
export const TOLERANCE_MIN_BYTES = 512;
export const tolerance = (baseline) => Math.max(Math.ceil(baseline * TOLERANCE_PCT), TOLERANCE_MIN_BYTES);

const distFile = (rel) => join(PKG, 'dist', rel).replaceAll('\\', '/');
const INDEX = distFile('index.js');
const EMOJI = distFile('emoji.js');
const REACTION_BAR = distFile('components/ReactionBar.js');
const RICH_TEXT = distFile('rich-text.js');
const MARKDOWN = distFile('markdown.js');
const ICONS = distFile('icons.js');
const ICONS_INTRINSIC = distFile('icons-intrinsic.js');

const REACT_ONLY_EXTERNAL = ['react', 'react-dom', 'react/jsx-runtime'];

const ENTRIES = {
  'main (everything)': { input: { entryPoints: [INDEX] }, peersExternal: true },
  'main → Button only': { input: { stdin: { contents: `export { Button } from ${JSON.stringify(INDEX)};`, resolveDir: PKG, loader: 'js' } }, peersExternal: true },
  'main → Avatar only': { input: { stdin: { contents: `export { Avatar } from ${JSON.stringify(INDEX)};`, resolveDir: PKG, loader: 'js' } }, peersExternal: true },
  'emoji → ReactionPills only': {
    input: { stdin: { contents: `export { ReactionPills } from ${JSON.stringify(EMOJI)};`, resolveDir: PKG, loader: 'js' } },
    peersExternal: false,
    forbidInitialInputs: [/emojibase-data/, /[\\/]EmojiPicker\.js$/, /[\\/]emoji-model\.js$/],
  },
  'emoji → ReactionBar (initial)': {
    input: { entryPoints: [REACTION_BAR] },
    peersExternal: false,
    splitting: true,
    forbidInitialInputs: [/emojibase-data/, /[\\/]EmojiPicker\.js$/, /[\\/]emoji-model\.js$/],
  },
  'rich-text → Fallback only': {
    input: { stdin: { contents: `export { RichTextEditorFallback } from ${JSON.stringify(RICH_TEXT)};`, resolveDir: PKG, loader: 'js' } },
    peersExternal: false,
    forbidInitialInputs: [/@tiptap/, /prosemirror/, /emojibase-data/, /[\\/]marked[\\/]/, /[\\/]EmojiPicker\.js$/],
  },
  'rich-text (initial, peers bundled)': {
    input: { entryPoints: [RICH_TEXT] },
    peersExternal: false,
    splitting: true,
    forbidInitialInputs: [/@tiptap[\\/]extension-emoji/, /[\\/]emoji-items\.js$/, /emojibase-data/, /[\\/]EmojiPicker\.js$/],
  },
  'markdown': { input: { entryPoints: [MARKDOWN] }, peersExternal: false },
  'icons': { input: { entryPoints: [ICONS] }, peersExternal: true },
  'icons/intrinsic': { input: { entryPoints: [ICONS_INTRINSIC] }, peersExternal: true },
};

function peerExternals() {
  const pkg = JSON.parse(readFileSync(join(PKG, 'package.json'), 'utf8'));
  return Object.keys(pkg.peerDependencies ?? {}).flatMap((name) => [name, `${name}/*`]);
}

export function compress(bytes) {
  return {
    min: bytes.length,
    gzip: gzipSync(bytes, { level: zlib.Z_BEST_COMPRESSION }).length,
    brotli: brotliCompressSync(bytes, {
      params: {
        [zlib.BROTLI_PARAM_QUALITY]: zlib.BROTLI_MAX_QUALITY,
        [zlib.BROTLI_PARAM_MODE]: zlib.BROTLI_MODE_TEXT,
        [zlib.BROTLI_PARAM_SIZE_HINT]: bytes.length,
      },
    }).length,
  };
}

/** Collect every output chunk statically reachable from the entry chunk (excluding dynamic import() chunks). */
function initialOutputGraph(metafile, outputFiles) {
  const outs = Object.entries(metafile.outputs);
  const entryOut = outs.find(([, o]) => o.entryPoint) ?? outs[0];
  const staticPaths = new Set([entryOut[0]]);
  const queue = [entryOut[0]];
  while (queue.length) {
    const cur = queue.shift();
    for (const imp of metafile.outputs[cur]?.imports ?? []) {
      if (imp.external || imp.kind === 'dynamic-import') continue;
      if (!staticPaths.has(imp.path)) {
        staticPaths.add(imp.path);
        queue.push(imp.path);
      }
    }
  }
  const buffers = [];
  const inputs = new Set();
  for (const rel of staticPaths) {
    const file = outputFiles.find((f) => f.path.replaceAll('\\', '/').endsWith(rel));
    if (file) buffers.push(Buffer.from(file.contents));
    for (const inp of Object.keys(metafile.outputs[rel]?.inputs ?? {})) inputs.add(inp);
  }
  return { bytes: Buffer.concat(buffers), inputs: [...inputs] };
}

async function measureAll() {
  if (!existsSync(INDEX)) {
    throw new Error('packages/react/dist/index.js is missing — run `npm run build:react` (or `npm run build -w @tensor_1/react`) first.');
  }
  const allPeers = peerExternals();
  const out = {};
  const invariants = [];
  for (const [name, spec] of Object.entries(ENTRIES)) {
    const result = await build({
      ...spec.input,
      bundle: true,
      minify: true,
      splitting: Boolean(spec.splitting),
      outdir: 'out',
      write: false,
      metafile: true,
      platform: 'browser',
      format: 'esm',
      target: 'es2020',
      charset: 'utf8',
      external: spec.peersExternal ? allPeers : REACT_ONLY_EXTERNAL,
      logLevel: 'silent',
      define: { 'process.env.NODE_ENV': '"production"' },
    });
    const { bytes, inputs } = initialOutputGraph(result.metafile, result.outputFiles);
    out[name] = compress(bytes);
    for (const pattern of spec.forbidInitialInputs ?? []) {
      const hit = inputs.find((file) => pattern.test(file));
      if (hit) invariants.push(`${name}: forbidden module ${hit} leaked into initial chunk (matched ${pattern})`);
    }
  }
  return { sizes: out, invariants };
}

/** The problems --check reports, as lines; empty when everything is within tolerance. */
export function compare(baseline, current) {
  const problems = [];
  for (const name of Object.keys(baseline)) {
    if (!(name in current)) problems.push(`${name}: in the baseline but no longer measured (run --update if intentional).`);
  }
  for (const [name, cur] of Object.entries(current)) {
    const base = baseline[name];
    if (!base) { problems.push(`${name}: NEW entry not in the baseline (run --update to adopt it).`); continue; }
    for (const metric of METRICS) {
      const delta = cur[metric] - base[metric];
      const tol = tolerance(base[metric]);
      if (delta > tol) problems.push(`${name}: ${metric} grew ${kb(base[metric])} → ${kb(cur[metric])} (+${delta} B), over the tolerance of ${tol} B.`);
    }
  }
  return problems;
}

/** The next baseline: out-of-tolerance (either way), new and gone entries change; the rest stay as recorded. */
export function nextBaseline(baseline, current) {
  const next = {};
  const changed = [];
  for (const [name, cur] of Object.entries(current)) {
    const base = baseline[name];
    if (!base) { next[name] = cur; changed.push(`+ ${name} (new)`); }
    else if (METRICS.some((m) => Math.abs(cur[m] - base[m]) > tolerance(base[m]))) { next[name] = cur; changed.push(`~ ${name} (brotli ${kb(base.brotli)} → ${kb(cur.brotli)})`); }
    else next[name] = base;
  }
  for (const name of Object.keys(baseline)) if (!(name in current)) changed.push(`- ${name} (gone)`);
  return { next, changed };
}

const kb = (n) => `${(n / 1000).toFixed(2)} kB`;

function printTable(sizes, baseline) {
  const w = Math.max(...Object.keys(sizes).map((n) => n.length));
  console.log(`\n@tensor_1/react entry sizes (esbuild, minified; gzip 9, brotli 11):\n`);
  console.log(`  ${'entry'.padEnd(w)}  ${'min'.padStart(10)}  ${'gzip'.padStart(10)}  ${'brotli'.padStart(10)}  vs baseline (brotli)`);
  for (const [name, s] of Object.entries(sizes)) {
    const base = baseline?.[name];
    const vs = base ? `${s.brotli - base.brotli >= 0 ? '+' : ''}${s.brotli - base.brotli} B (tolerance ${tolerance(base.brotli)} B)` : '—';
    console.log(`  ${name.padEnd(w)}  ${kb(s.min).padStart(10)}  ${kb(s.gzip).padStart(10)}  ${kb(s.brotli).padStart(10)}  ${vs}`);
  }
  console.log('');
}

function loadBaseline() {
  return existsSync(BASELINE_PATH) ? JSON.parse(readFileSync(BASELINE_PATH, 'utf8')).sizes : null;
}

function serialize(sizes) {
  return JSON.stringify({
    _note:
      'Bundle budget for @tensor_1/react entries (roadmap #22 + bundle audit). Written by `npm run size:update -w @tensor_1/react` ' +
      '(scripts/entry-size.mjs --update). Bytes of an esbuild bundle of dist/, minified; gzip level 9, brotli quality 11. ' +
      `\`npm run size\` fails when a metric grows past max(${TOLERANCE_PCT * 100}%, ${TOLERANCE_MIN_BYTES} B) of these numbers ` +
      'or when a lazy/zero-data subpath leaks heavy peer modules into its initial chunk.',
    sizes,
  }, null, 2) + '\n';
}

async function main(args) {
  const { sizes: current, invariants } = await measureAll();
  const baseline = loadBaseline();
  if (args.includes('--update')) {
    const { next, changed } = nextBaseline(baseline ?? {}, current);
    writeFileSync(BASELINE_PATH, serialize(next));
    console.log(`✓ wrote ${BASELINE_REL} — ${changed.length} entr${changed.length === 1 ? 'y' : 'ies'} changed.`);
    for (const line of changed) console.log(`  ${line}`);
    return 0;
  }
  if (args.includes('--check')) {
    if (!baseline) { console.error(`✗ entry-size baseline not found: ${BASELINE_REL} — run \`npm run size:update -w @tensor_1/react\`.`); return 1; }
    printTable(current, baseline);
    const problems = [...invariants, ...compare(baseline, current)];
    if (problems.length) {
      console.error(`✗ entry-size FAILED — ${problems.length} problem(s):`);
      for (const p of problems) console.error(`  • ${p}`);
      console.error('\n  A deliberate growth (a new component): run `npm run size:update -w @tensor_1/react` and commit the baseline with the change.');
      console.error('  Unexpected growth or leaked module: check sideEffects hygiene and dynamic import boundaries.');
      return 1;
    }
    console.log(`✓ entry-size OK — every entry within max(${TOLERANCE_PCT * 100}%, ${TOLERANCE_MIN_BYTES} B) of ${BASELINE_REL} and all subpath isolation invariants passed.`);
    return 0;
  }
  if (args.includes('--json')) console.log(JSON.stringify(current, null, 2));
  else printTable(current, baseline);
  return 0;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  process.exitCode = await main(process.argv.slice(2));
}
