/* AsOf (HAUSx HAR-3718) — "data as of a date" line with relative age and stale attention pill.
 * Renders the BUILT dist — run `npm run build` first; CI does. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { AsOf, UixLabelsProvider } from '../dist/index.js';

const NOW = new Date('2027-03-17T12:00:00Z');

test('AsOf: fresh date renders formatted date and relative time with no stale pill', () => {
  const html = renderToStaticMarkup(h(AsOf, { date: '2027-03-13', now: NOW }));
  assert.ok(html.includes('Data as of 13.03.2027.'), html);
  assert.ok(html.includes('4 days ago'), html);
  assert.doesNotMatch(html, /uix-pill--attention/);
  assert.doesNotMatch(html, /Out of date/);
});

test('AsOf: date older than staleAfterDays shows the attention stale pill', () => {
  const html = renderToStaticMarkup(h(AsOf, { date: '2027-03-01', now: NOW }));
  assert.ok(html.includes('Data as of 01.03.2027.'), html);
  assert.match(html, /uix-pill--attention/);
  assert.ok(html.includes('Out of date'), html);
});

test('AsOf: custom staleAfterDays suppresses stale pill when within threshold', () => {
  const html = renderToStaticMarkup(h(AsOf, { date: '2027-03-01', staleAfterDays: 30, now: NOW }));
  assert.doesNotMatch(html, /uix-pill--attention/);
  assert.doesNotMatch(html, /Out of date/);
});

test('AsOf: null date renders the muted none label', () => {
  const html = renderToStaticMarkup(h(AsOf, { date: null, now: NOW }));
  assert.match(html, /uix-as-of--none/);
  assert.ok(html.includes('No data yet'), html);
});

test('AsOf: labels from UixLabelsProvider override the defaults', () => {
  const labels = {
    locale: 'bs',
    asOf: {
      prefix: 'Podaci banke do',
      none: 'Još nema podataka banke za ovaj račun',
      stale: 'Podaci su stari',
    },
  };
  const staleHtml = renderToStaticMarkup(h(UixLabelsProvider, { labels }, h(AsOf, { date: '2027-03-01', now: NOW })));
  assert.ok(staleHtml.includes('Podaci banke do 01.03.2027.'), staleHtml);
  assert.ok(staleHtml.includes('Podaci su stari'), staleHtml);

  const noneHtml = renderToStaticMarkup(h(UixLabelsProvider, { labels }, h(AsOf, { date: null, now: NOW })));
  assert.ok(noneHtml.includes('Još nema podataka banke za ovaj račun'), noneHtml);
});
