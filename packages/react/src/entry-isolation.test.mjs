/* Strict subpath isolation & sideEffects hygiene (RTE-01 / bundle audit).
 * Walks the built ESM import graph (per-file dist) and scans the CJS bundles.
 * Run after `npm run build`: node --test (from packages/react). */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const dist = resolve(dirname(fileURLToPath(import.meta.url)), '../dist');
const HEAVY = /^(@tiptap\/|marked$|emojibase-data(\/|$)|prosemirror-|echarts(\/|$)|zrender(\/|$))/;
const STATIC_IMPORT_RE = /(?:import|export)\s*(?:[^'"]*?\sfrom\s*)?['"]([^'"]+)['"]/g;
const DYNAMIC_IMPORT_RE = /import\(\s*['"]([^'"]+)['"]\s*\)/g;

/** Bare specifiers reachable from an ESM file, following relative imports. */
function reachable(entry, { includeDynamic = true } = {}) {
  const seen = new Set();
  const bare = new Set();
  const dynamicSpecs = new Set();
  const walk = (file) => {
    if (seen.has(file)) return;
    seen.add(file);
    const source = readFileSync(file, 'utf8');
    for (const match of source.matchAll(STATIC_IMPORT_RE)) {
      const spec = match[1];
      if (spec.startsWith('.')) walk(join(dirname(file), spec));
      else bare.add(spec);
    }
    for (const match of source.matchAll(DYNAMIC_IMPORT_RE)) {
      const spec = match[1];
      dynamicSpecs.add(spec);
      if (includeDynamic) {
        if (spec.startsWith('.')) walk(join(dirname(file), spec));
        else bare.add(spec);
      }
    }
  };
  walk(join(dist, entry));
  return { files: seen, bare: [...bare], dynamicSpecs: [...dynamicSpecs] };
}

function allJsFiles(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const abs = join(dir, entry.name);
    if (entry.isDirectory()) return allJsFiles(abs);
    return /\.(?:js|cjs)$/.test(entry.name) ? [abs] : [];
  });
}

test('the root entry imports neither Tiptap, marked, ECharts nor emoji data', () => {
  const { files, bare } = reachable('index.js');
  assert.ok(files.size > 20, `walked ${files.size} files`);
  assert.deepEqual(bare.filter((s) => HEAVY.test(s)), []);
  for (const file of files) {
    const rel = file.slice(dist.length);
    assert.ok(!/RichTextEditor|EmojiPicker|ReactionBar|ReactionPills|emoji-model|rich-text|ChartCore/.test(rel), rel);
  }
});

test('core primitives never transitively import heavy widget modules (kanban, scheduling, diff, rich-text, chart, emoji)', () => {
  const CORE_PRIMITIVES = [
    'components/Button.js',
    'components/Input.js',
    'components/Textarea.js',
    'components/Select.js',
    'components/Checkbox.js',
    'components/Radio.js',
    'components/Switch.js',
    'components/Field.js',
    'components/Modal.js',
    'components/Drawer.js',
    'components/Popover.js',
    'components/Tooltip.js',
    'components/Card.js',
    'components/Table.js',
    'components/Tabs.js',
    'components/Avatar.js',
    'components/StatusPill.js',
    'components/Alert.js',
    'components/Toast.js',
    'components/AppShell.js',
    'components/Sidebar.js',
    'components/PageHeader.js',
    'components/Breadcrumbs.js',
  ];
  const HEAVY_WIDGET_RE = /(?:Kanban|Scheduling|DiffViewer|TextDiff|RichTextEditor|EmojiPicker|ReactionBar|ChartCore)/;
  for (const relEntry of CORE_PRIMITIVES) {
    const { files, bare } = reachable(relEntry);
    assert.deepEqual(bare.filter((s) => HEAVY.test(s)), [], `${relEntry} pulled heavy peer`);
    for (const file of files) {
      const rel = file.slice(dist.length);
      assert.ok(!HEAVY_WIDGET_RE.test(rel), `${relEntry} transitively imported ${rel}`);
    }
  }
});

test('the root CJS bundle requires neither Tiptap, marked, ECharts nor emoji data', () => {
  const cjs = readFileSync(join(dist, 'index.cjs'), 'utf8');
  assert.ok(!/require\(["'](@tiptap\/|marked["']|emojibase-data|echarts)/.test(cjs));
  assert.ok(!cjs.includes('emojibase'));
});

test('the markdown entry is server-safe and dependency-free', () => {
  const { files, bare } = reachable('markdown.js');
  assert.deepEqual(bare.filter((s) => s !== 'react/jsx-runtime'), []);
  for (const file of files) {
    const source = readFileSync(file, 'utf8');
    assert.ok(!/^\s*["']use client["']/.test(source), `${file} has a client directive`);
    assert.ok(!/\buse(State|Effect|LayoutEffect|Ref|Memo|Callback|Id|Context|Reducer)\b/.test(source), `${file} uses a hook`);
    assert.ok(!source.includes('dangerouslySetInnerHTML'), `${file} has an HTML sink`);
  }
  const cjs = readFileSync(join(dist, 'markdown.cjs'), 'utf8');
  assert.ok(!/require\(["'](?!react)/.test(cjs), 'markdown.cjs requires only react');
});

test('ReactionPills is zero-data and never imports EmojiPicker, emoji-model or emojibase-data', () => {
  const { files, bare } = reachable('components/ReactionPills.js', { includeDynamic: true });
  assert.deepEqual(bare.filter((s) => HEAVY.test(s)), []);
  for (const file of files) {
    const rel = file.slice(dist.length);
    assert.ok(!/EmojiPicker|LazyEmojiPicker|emoji-model/.test(rel), rel);
  }
});

test('ReactionBar loads EmojiPicker and emojibase-data only dynamically on open', () => {
  const staticGraph = reachable('components/ReactionBar.js', { includeDynamic: false });
  assert.deepEqual(staticGraph.bare.filter((s) => HEAVY.test(s)), []);
  for (const file of staticGraph.files) {
    const rel = file.slice(dist.length);
    assert.ok(!/[\\/]EmojiPicker\.js$|[\\/]emoji-model\.js$/.test(rel), `static import leaked into ReactionBar: ${rel}`);
  }
  const fullGraph = reachable('emoji.js', { includeDynamic: true });
  assert.deepEqual(
    fullGraph.bare.filter((s) => HEAVY.test(s)).sort(),
    ['emojibase-data/de/compact.json', 'emojibase-data/de/messages.json', 'emojibase-data/en/compact.json', 'emojibase-data/en/messages.json'],
  );
  const model = readFileSync(join(dist, 'emoji-model.js'), 'utf8');
  assert.ok(!/^import[^(]*emojibase/m.test(model), 'no static emojibase import');
});

test('RichTextEditorFallback is lightweight and imports no Tiptap, marked or emoji data', () => {
  const { files, bare } = reachable('components/RichTextEditorFallback.js', { includeDynamic: true });
  assert.deepEqual(bare.filter((s) => HEAVY.test(s)), []);
  for (const file of files) {
    const rel = file.slice(dist.length);
    assert.ok(!/RichTextEditor\.js$|EmojiPicker|emoji-model|pipeline\.js$/.test(rel), rel);
  }
});

test('RichTextEditor never statically imports @tiptap/extension-emoji, EmojiPicker or emojibase-data', () => {
  const staticGraph = reachable('components/RichTextEditor.js', { includeDynamic: false });
  assert.ok(!staticGraph.bare.includes('@tiptap/extension-emoji'), '@tiptap/extension-emoji must be dynamically imported');
  assert.ok(!staticGraph.bare.some((s) => s.startsWith('emojibase-data')), 'emojibase-data must be dynamically imported');
  for (const file of staticGraph.files) {
    const rel = file.slice(dist.length);
    assert.ok(!/[\\/]EmojiPicker\.js$|[\\/]emoji-items\.js$|[\\/]emoji-model\.js$/.test(rel), `static import leaked into RichTextEditor: ${rel}`);
  }
});

test('@tensor_1/react/chart uses echarts/core, never monolithic echarts', () => {
  const { bare } = reachable('chart.js', { includeDynamic: true });
  assert.ok(bare.includes('echarts/core'), 'chart.js must import echarts/core');
  assert.ok(!bare.includes('echarts'), 'chart.js must not import monolithic echarts');
  const cjs = readFileSync(join(dist, 'chart.cjs'), 'utf8');
  assert.ok(!/require\(["']echarts["']\)/.test(cjs), 'chart.cjs must not require monolithic echarts');
});

test('no built @tensor_1/react dist file references Node Buffer or node:* built-ins', () => {
  for (const file of allJsFiles(dist)) {
    const src = readFileSync(file, 'utf8');
    assert.ok(!/\bBuffer\b/.test(src), `${file} references Node Buffer`);
    assert.ok(!/['"]node:/.test(src), `${file} imports a node:* built-in`);
  }
});
