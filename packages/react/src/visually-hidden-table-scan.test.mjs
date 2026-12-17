/* No kit <table> carries `uix-visually-hidden` itself (TENSOR HAR-5574).
 *
 * The class hides a box with `position: absolute; width: 1px; height: 1px; overflow: hidden`. A
 * table ignores all three limits: its height is a minimum, `overflow` does not apply to it, and its
 * rows keep their full height. ChartCore put the class on its screen-reader data table, and the
 * invisible rows (112 px for eight weeks) made every dashboard card around a chart scroll into an
 * empty area. Hide a table by wrapping it: `<div className="uix-visually-hidden"><table>…`.
 *
 * This scans each React source, and the docs specimens a consumer copies markup from, for an
 * opening `<table` tag whose attributes name the class (or Tailwind's `sr-only`, which has the same
 * shape). The scan is calibrated against known snippets so a parser that finds nothing cannot pass.
 * Run: node --test (from packages/react). */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));

/** Opening `<table …>` tags (JSX, braces balanced) that hide the table itself. Comments are skipped. */
export const hiddenTables = (code) => {
  const source = code.replace(/\/\*[\s\S]*?\*\//g, (c) => c.replace(/[^\n]/g, ' ')).replace(/(^|[^:])\/\/.*$/gm, '$1');
  const found = [];
  for (const match of source.matchAll(/<table\b/g)) {
    let i = match.index + match[0].length;
    let depth = 0;
    for (; i < source.length; i += 1) {
      const c = source[i];
      if (c === '{') depth += 1;
      else if (c === '}') depth -= 1;
      else if (c === '>' && depth === 0) break;
    }
    const tag = source.slice(match.index, i + 1);
    if (/\buix-visually-hidden\b|\bsr-only\b/.test(tag)) {
      found.push({ line: source.slice(0, match.index).split('\n').length, tag: tag.replace(/\s+/g, ' ').slice(0, 100) });
    }
  }
  return found;
};

const docs = join(here, '..', '..', 'tokens', 'docs');
const sources = (dir, pattern) =>
  readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return sources(path, pattern);
    return pattern.test(entry.name) && !/\.test\./.test(entry.name) ? [path] : [];
  });

test('the scan finds a hidden <table> and passes a wrapped one (calibration)', () => {
  assert.equal(hiddenTables('<table id={id} className="uix-visually-hidden" aria-label={`${a} — b`}>').length, 1);
  assert.equal(hiddenTables("<table className={cx('x', 'sr-only')}>").length, 1);
  assert.equal(hiddenTables('<table\n  key={i}\n  className="uix-visually-hidden"\n>').length, 1);
  assert.equal(hiddenTables('<div className="uix-visually-hidden"><table id={id} aria-label="x">').length, 0);
  assert.equal(hiddenTables('  <table class="uix-visually-hidden">…values…</table>').length, 1);
  assert.equal(hiddenTables('<table className="uix-table">').length, 0);
  assert.equal(hiddenTables('/* <table className="uix-visually-hidden"> */').length, 0);
});

test('no kit <table> carries uix-visually-hidden or sr-only itself', () => {
  const files = [...sources(here, /\.tsx?$/), ...sources(docs, /\.(?:js|html)$/)];
  assert.ok(files.some((file) => file.endsWith(join('components', 'ChartCore.tsx'))), 'the scan reads ChartCore.tsx');
  assert.ok(files.some((file) => file.endsWith(join('docs', 'docs.js'))), 'the scan reads the docs specimens');
  const offenders = files.flatMap((file) =>
    hiddenTables(readFileSync(file, 'utf8')).map((hit) => `${relative(here, file)}:${hit.line} ${hit.tag}`),
  );
  assert.deepEqual(
    offenders,
    [],
    'A table ignores the 1px box and overflow of uix-visually-hidden, so its rows still add scroll height ' +
      'to the container. Wrap it instead: <div className="uix-visually-hidden"><table …>.',
  );
});
