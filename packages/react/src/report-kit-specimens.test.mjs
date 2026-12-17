/* The docs specimens for the report-page kit gaps (TENSOR HAR-5577) are the React components' own
 * markup (packages/tokens/docs/report-kit-specimens.js, generated). Renders them again from the BUILT
 * dist and fails when the committed module differs. To update:
 * node packages/react/scripts/render-report-kit-specimens.mjs
 * Run: node --test (from packages/react), after the build. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { SPECIMEN_MODULE, reportKitSpecimenModule, renderReportKitSpecimens } from '../scripts/render-report-kit-specimens.mjs';

const committed = readFileSync(SPECIMEN_MODULE, 'utf8').replace(/\r\n/g, '\n');
const specimens = await renderReportKitSpecimens();
const page = specimens['examples-data-display'];
const block = (name) => {
  const start = page.indexOf(`data-report-kit="${name}"`);
  assert.ok(start > -1, `the ${name} specimen is on the page`);
  const next = page.indexOf('data-report-kit="', start + 1);
  return page.slice(start, next === -1 ? undefined : next);
};

test('the committed report-kit specimens are exactly what the components render today', () => {
  const rendered = reportKitSpecimenModule(specimens);
  const at = [...rendered].findIndex((char, i) => char !== committed[i]);
  const where = at === -1 ? '' : ` First difference at ${at}: rendered …${rendered.slice(Math.max(0, at - 80), at + 80)}…`;
  assert.ok(rendered === committed, `packages/tokens/docs/report-kit-specimens.js is out of date — run node packages/react/scripts/render-report-kit-specimens.mjs.${where}`);
});

test('each gap has its specimen, showing the piece it is about', () => {
  const flush = block('flush');
  assert.match(flush, /<div class="uix-collapsible__body"[^>]*><section class="uix-data-workspace"/, 'the workspace is the direct content of the section body');
  assert.ok(flush.includes('uix-cell-link uix-cell-link--link'), 'a title cell in the link tone');
  assert.ok(flush.includes('uix-col--grow') && flush.includes('uix-col--fit'), 'a grow and a fit column');
  assert.ok(flush.includes('aria-sort="ascending"'), 'one active sort, the others quiet');
  assert.match(flush, /<span class="uix-data-workspace__range">1–3 von 7<\/span>/, 'the visible range is plain text');
  assert.match(flush, /<span class="uix-visually-hidden" role="status" aria-live="polite" aria-atomic="true" data-uix-range=""><\/span>/, 'the live region, empty until a page changes');
  const tiers = block('tiers');
  assert.ok(tiers.includes('uix-col--w-3xl') && tiers.includes('uix-col--w-2xl'));
  const list = block('list');
  assert.equal((list.match(/class="uix-list__chevron"/g) ?? []).length, 3);
  assert.equal((list.match(/class="uix-list__action"/g) ?? []).length, 3, 'every row keeps the slot, one of them empty');
  assert.ok(block('dl').includes('uix-dl uix-dl--cols-2'));
  const chart = block('chart-title');
  assert.ok(chart.includes('uix-card__title uix-chart-card__title'));
  assert.match(chart, /<div class="uix-card__title">/, 'beside a default Card, so the two titles can be compared');
  assert.ok(block('alert').includes('uix-alert uix-alert--attention'));
});
