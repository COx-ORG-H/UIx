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

test('AsOf: date-only ISO strings format RelativeTime in UTC (never shifted to previous day)', () => {
  const html = renderToStaticMarkup(h(AsOf, { date: '2027-03-01', now: NOW }));
  assert.ok(html.includes('Data as of 01.03.2027.'), html);
  assert.doesNotMatch(html, /28\s+Feb|Feb\s+28|28\.02/i, `RelativeTime shifted date to previous day: ${html}`);
  assert.match(html, /Mar\s+1,\s+2027|1\s+Mar\s+2027|01\.03\.2027/i, html);
});

test('AsOf: invalid calendar date falls back to none label with data-invalid and does not print bogus date', () => {
  const html = renderToStaticMarkup(h(AsOf, { date: '2027-02-30', now: NOW }));
  assert.match(html, /uix-as-of--none/);
  assert.match(html, /data-invalid="true"/);
  assert.ok(html.includes('No data yet'), html);
  assert.ok(!html.includes('30.02.2027.'), html);
});

test('AsOf: omitting now refreshes relative age and staleness when the shared clock ticks', async () => {
  const { JSDOM } = await import('jsdom');
  const { act } = await import('react');
  const { createRoot } = await import('react-dom/client');
  const dom = new JSDOM('<!doctype html><html><body></body></html>', { pretendToBeVisual: true });
  const prev = {};
  for (const [k, v] of [['window', dom.window], ['document', dom.window.document], ['navigator', dom.window.navigator], ['IS_REACT_ACT_ENVIRONMENT', true]]) {
    prev[k] = Object.getOwnPropertyDescriptor(globalThis, k);
    Object.defineProperty(globalThis, k, { value: v, configurable: true, writable: true });
  }
  const origDateNow = Date.now;
  const origSetInterval = dom.window.setInterval;
  const origClearInterval = dom.window.clearInterval;
  let fakeNow = Date.UTC(2027, 2, 10, 12, 0, 0); // 9.5 days after 2027-03-01 (fresh)
  const ticks = new Set();
  Date.now = () => fakeNow;
  dom.window.setInterval = (fn) => { ticks.add(fn); return fn; };
  dom.window.clearInterval = (id) => { ticks.delete(id); };
  const host = dom.window.document.createElement('div');
  dom.window.document.body.append(host);
  const root = createRoot(host);
  try {
    act(() => { root.render(h(AsOf, { date: '2027-03-01', staleAfterDays: 10 })); });
    assert.equal(host.querySelector('.uix-as-of__pill'), null, 'fresh at 9.5 days');
    assert.ok(ticks.size > 0, 'subscribed to shared relative clock');

    fakeNow = Date.UTC(2027, 2, 13, 12, 0, 0); // 12.5 days -> stale
    act(() => { for (const fn of [...ticks]) fn(); });
    assert.ok(host.querySelector('.uix-as-of__pill'), 'becomes stale after clock ticks');
  } finally {
    act(() => root.unmount());
    host.remove();
    Date.now = origDateNow;
    dom.window.setInterval = origSetInterval;
    dom.window.clearInterval = origClearInterval;
    dom.window.close();
    for (const [k, desc] of Object.entries(prev)) {
      if (desc) Object.defineProperty(globalThis, k, desc);
      else delete globalThis[k];
    }
  }
});
