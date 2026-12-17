/* The report-page kit gaps (TENSOR HAR-5577), in jsdom and in the stylesheets: the flush table, the
 * wide tiers and grow / fit columns, CellLink's link tone, the quiet sort glyph, the list row's
 * chevron and action slot, DescriptionList columns, the ChartCard title, Alert attention and the
 * pager's live range. The browser half (alignment, the glyph on hover) is
 * tests/a11y/report-kit.spec.mjs. Renders the BUILT dist: run `npm run build` first. */
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';
import { createElement as h, act } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

const css = (file) => readFileSync(new URL(`../../tokens/styles/components/${file}`, import.meta.url), 'utf8');
const TABLE_CSS = css('table.css');
const CARD_CSS = css('card.css');
const LINK_CSS = css('link.css');
const LIST_CSS = css('list.css');
const DL_CSS = css('description-list.css');
const CHART_CARD_CSS = css('chart-card.css');
const ALERT_CSS = css('alert.css');

let dom;
let createRoot;
let ui;
let icons;
const EXPOSED = ['window', 'document', 'navigator', 'getComputedStyle', 'requestAnimationFrame', 'cancelAnimationFrame', 'ResizeObserver', 'MutationObserver', 'HTMLElement', 'Node', 'IS_REACT_ACT_ENVIRONMENT'];
const expose = (name, value) => Object.defineProperty(globalThis, name, { value, configurable: true, writable: true });

before(async () => {
  dom = new JSDOM('<!doctype html><html><body></body></html>', { pretendToBeVisual: true, url: 'http://localhost/' });
  const { window } = dom;
  expose('window', window);
  expose('document', window.document);
  expose('navigator', window.navigator);
  expose('getComputedStyle', window.getComputedStyle.bind(window));
  expose('requestAnimationFrame', window.requestAnimationFrame.bind(window));
  expose('cancelAnimationFrame', window.cancelAnimationFrame.bind(window));
  expose('ResizeObserver', class { observe() {} unobserve() {} disconnect() {} });
  expose('MutationObserver', window.MutationObserver);
  expose('HTMLElement', window.HTMLElement);
  expose('Node', window.Node);
  expose('IS_REACT_ACT_ENVIRONMENT', true);
  ({ createRoot } = await import('react-dom/client'));
  ui = await import('../dist/index.js');
  icons = await import('../dist/icons.js');
});

after(() => {
  dom.window.close();
  for (const name of EXPOSED) delete globalThis[name];
});

const mount = (element) => {
  const host = document.createElement('div');
  document.body.append(host);
  const root = createRoot(host);
  act(() => root.render(element));
  return { host, rerender: (next) => act(() => root.render(next)), unmount: () => { act(() => root.unmount()); host.remove(); } };
};

const ROWS = [
  { id: 'a', name: 'Änderungsmanagerin für Kernbankanwendungen', product: 'SAP S/4HANA', users: 12 },
  { id: 'b', name: 'Revision', product: 'Kernbank-API', users: 4 },
];
const workspace = (props = {}) => h(ui.DataWorkspace, {
  label: 'Rollen', rows: ROWS, getRowId: (r) => r.id,
  columns: [
    { id: 'name', header: 'Rolle', cell: (r) => r.name },
    { id: 'product', header: 'Produkt', cell: (r) => r.product },
    { id: 'users', header: 'Benutzer', cell: (r) => String(r.users), align: 'end' },
  ],
  ...props,
});
const withColumns = (columns, props = {}) => workspace({ columns, ...props });

/* ── 1 · flush table ─────────────────────────────────────────────────────────────────────── */

test('TableWrap flush: true flushes, false keeps the frame, unset renders as before', () => {
  assert.match(renderToStaticMarkup(h(ui.TableWrap, null)), /^<div class="uix-table-wrap">/);
  assert.match(renderToStaticMarkup(h(ui.TableWrap, { flush: true })), /^<div class="uix-table-wrap uix-table-wrap--flush">/);
  assert.match(renderToStaticMarkup(h(ui.TableWrap, { flush: false })), /^<div class="uix-table-wrap uix-table-wrap--framed">/);
});

test('DataWorkspace flush reaches its wrap; a maximized workspace never flushes', () => {
  const plain = mount(workspace());
  assert.equal(plain.host.querySelector('.uix-table-wrap').className, 'uix-table-wrap uix-data-workspace__table');
  plain.unmount();
  const flush = mount(workspace({ flush: true }));
  assert.ok(flush.host.querySelector('.uix-table-wrap').classList.contains('uix-table-wrap--flush'));
  flush.unmount();
  const framed = mount(workspace({ flush: false }));
  assert.ok(framed.host.querySelector('.uix-table-wrap').classList.contains('uix-table-wrap--framed'));
  framed.unmount();
  const max = mount(workspace({ flush: true, maximized: true }));
  const wrap = document.querySelector('.uix-data-workspace--maximized .uix-table-wrap');
  assert.ok(wrap, 'the maximized workspace renders its table');
  assert.ok(!wrap.classList.contains('uix-table-wrap--flush'));
  max.unmount();
});

test('flush CSS: automatic only for the direct content of a section body, never cards or maximized, and the sections publish their inset', () => {
  const flushRule = TABLE_CSS.slice(TABLE_CSS.indexOf('/* ── flush table'));
  assert.ok(flushRule.length > 0, 'the flush block is in table.css');
  for (const selector of [
    '.uix-table-wrap--flush',
    ':is(.uix-collapsible__body, .uix-card__body) > .uix-table-wrap',
    ':is(.uix-collapsible__body, .uix-card__body) > .uix-data-workspace:not(.uix-data-workspace--maximized) > .uix-table-wrap',
  ]) assert.ok(flushRule.includes(selector), selector);
  assert.match(flushRule, /:not\(\.uix-table-wrap--framed, \.uix-data-workspace__table--cards\) \{\s*border: 0; border-radius: 0; background: transparent;\s*margin-inline: calc\(-1 \* var\(--uix-flush-inline\)\);\s*--uix-table-edge: var\(--uix-flush-inline, var\(--uix-space-4\)\);/);
  assert.doesNotMatch(flushRule, /0px|calc\(var\(--uix-radius/, 'no raw fallback, no hand-computed corner');
  assert.match(flushRule, /> tr > :first-child \{ padding-inline-start: var\(--uix-table-edge\); \}/);
  assert.match(flushRule, /> tr > :last-child \{ padding-inline-end: var\(--uix-table-edge\); \}/);
  // the default wrap keeps its frame
  assert.match(TABLE_CSS, /\.uix-table-wrap \{ position: relative; overflow: auto; border: 1px solid var\(--uix-border\); border-radius: var\(--uix-radius-lg\); background: var\(--uix-surface\); \}/);
  assert.match(CARD_CSS, /\.uix-card__body \{ --uix-flush-inline: var\(--uix-space-6\); --uix-flush-start: var\(--uix-space-6\); --uix-flush-end: var\(--uix-space-6\); \}/);
  assert.match(CARD_CSS, /\.uix-collapsible__body \{ --uix-flush-inline: var\(--uix-space-5\); --uix-flush-start: var\(--uix-space-4\); --uix-flush-end: var\(--uix-space-5\); \}/);
  assert.match(CARD_CSS, /\.uix-collapsible--compact > \.uix-collapsible__body \{ --uix-flush-inline: inherit; --uix-flush-start: initial; --uix-flush-end: initial; \}/);
  // and the insets are the bodies' own padding
  assert.match(CARD_CSS, /\.uix-card__body \{ padding: var\(--uix-space-6\); \}/);
  assert.match(CARD_CSS, /\.uix-collapsible__body \{ padding: 0 var\(--uix-space-5\) var\(--uix-space-5\); \}/);
  assert.match(CARD_CSS, /\.uix-collapsible:not\(\.uix-collapsible--compact\) > \.uix-collapsible__body \{ padding-top: var\(--uix-space-4\); \}/);
});

/* ── 2 · column widths ──────────────────────────────────────────────────────────────────── */

test('wide tiers: tokens, classes and COLUMN_WIDE_TIERS agree; a fixed table sizes the <col> and counts the floor', () => {
  const size = JSON.parse(readFileSync(new URL('../../tokens/tokens/base/size.json', import.meta.url), 'utf8'));
  const flat = size.size ?? size;
  assert.equal(flat['col-w-2xl'].$value, `${ui.COLUMN_WIDE_TIERS['2xl']}px`);
  assert.equal(flat['col-w-3xl'].$value, `${ui.COLUMN_WIDE_TIERS['3xl']}px`);
  assert.match(TABLE_CSS, /\.uix-col--w-2xl \{ width: var\(--uix-col-w-2xl\); \}/);
  assert.match(TABLE_CSS, /\.uix-col--w-3xl \{ width: var\(--uix-col-w-3xl\); \}/);
  // not resize stops: the scale is what it was
  assert.deepEqual([...ui.COLUMN_WIDTH_SCALE], [92, 112, 132, 176, 208, 240, 340]);
  const { host, unmount } = mount(withColumns([
    { id: 'name', header: 'Rolle', className: 'uix-col--w-3xl', cell: (r) => r.name },
    { id: 'product', header: 'Produkt', className: 'uix-col--w-2xl', cell: (r) => r.product },
  ]));
  const cols = [...host.querySelectorAll('colgroup col')];
  assert.deepEqual(cols.map((c) => c.className), ['uix-col--w-3xl', 'uix-col--w-2xl']);
  assert.deepEqual(cols.map((c) => c.style.width), ['var(--uix-col-w-3xl)', 'var(--uix-col-w-2xl)']);
  assert.equal(host.querySelector('table').style.minWidth, 'calc(var(--uix-col-w-3xl) + var(--uix-col-w-2xl))');
  unmount();
});

test('size grow: no width of its own in a fixed layout, it takes the slack, and its class is on <col> and cells', () => {
  const { host, unmount } = mount(withColumns([
    { id: 'name', header: 'Rolle', size: 'grow', cell: (r) => r.name },
    { id: 'product', header: 'Produkt', className: 'uix-col--w-md', cell: (r) => r.product },
  ]));
  const [growCol, mdCol] = host.querySelectorAll('colgroup col');
  assert.equal(growCol.className, 'uix-col--grow');
  assert.equal(growCol.style.width, '', 'a grow column has no width in the colgroup');
  assert.equal(mdCol.style.width, 'var(--uix-col-w-md)');
  assert.equal(host.querySelector('thead th').className, 'uix-col--grow');
  assert.equal(host.querySelector('tbody td').className, 'uix-col--grow');
  unmount();
  // the class form works the same (TENSOR maps meta.uixCol to className)
  const viaClass = mount(withColumns([
    { id: 'name', header: 'Rolle', className: 'uix-col--grow', cell: (r) => r.name },
    { id: 'product', header: 'Produkt', className: 'uix-col--w-md', cell: (r) => r.product },
  ]));
  const col = viaClass.host.querySelector('colgroup col');
  assert.equal(col.className, 'uix-col--grow');
  assert.equal(col.style.width, '');
  assert.equal(viaClass.host.querySelector('thead th').className, 'uix-col--grow', 'no doubled class');
  viaClass.unmount();
});

test('size grow in an auto layout: the columns that say nothing about wrapping keep one line; a table without grow renders as before', () => {
  const before = mount(workspace());
  assert.deepEqual([...before.host.querySelectorAll('thead th')].map((th) => th.className), ['', '', 'uix-col--num']);
  before.unmount();
  const { host, unmount } = mount(withColumns([
    { id: 'name', header: 'Rolle', size: 'grow', cell: (r) => r.name },
    { id: 'product', header: 'Produkt', cell: (r) => r.product },
    { id: 'desc', header: 'Beschreibung', textWrap: 'wrap', cell: () => 'lang' },
    { id: 'users', header: 'Benutzer', size: 'fit', align: 'end', cell: (r) => String(r.users) },
  ]));
  assert.equal(host.querySelector('table').classList.contains('uix-table--fixed'), false, 'size alone does not switch the layout');
  assert.deepEqual([...host.querySelectorAll('thead th')].map((th) => th.className), ['uix-col--grow', 'uix-col--nowrap', 'uix-col--wrap', 'uix-col--num uix-col--fit']);
  assert.deepEqual([...host.querySelectorAll('tbody tr:first-child td')].map((td) => td.className), ['uix-col--grow', 'uix-col--nowrap', 'uix-col--wrap', 'uix-col--num uix-col--fit']);
  unmount();
  assert.match(TABLE_CSS, /\.uix-table:not\(\.uix-table--fixed\) \.uix-col--grow \{ width: 100%; \}/);
  assert.match(TABLE_CSS, /\.uix-col--fit \{ white-space: nowrap; \}/);
  assert.match(TABLE_CSS, /\.uix-table:not\(\.uix-table--fixed\) \.uix-col--fit \{ width: 1%; \}/);
});

test('size fit in a fixed layout: measured from the header and the cells, and without layout it keeps its floor', () => {
  const columns = [
    { id: 'name', header: 'Rolle', className: 'uix-col--flex', cell: (r) => r.name },
    { id: 'users', header: 'Benutzer', size: 'fit', cell: (r) => String(r.users) },
  ];
  // jsdom has no layout: the fit column keeps the floor of a plain column
  const flat = mount(withColumns(columns));
  const th = flat.host.querySelector('thead th[data-uix-fit="users"]');
  assert.ok(th, 'the fit header is marked for measuring');
  assert.equal(flat.host.querySelectorAll('colgroup col')[1].style.width, 'var(--uix-col-w-sm)');
  flat.unmount();
  // a laid-out page: 7 px per character for elements and text runs
  const { HTMLElement: El, Range } = window;
  const rect = El.prototype.getBoundingClientRect;
  const rangeRect = Range.prototype.getBoundingClientRect;
  El.prototype.getBoundingClientRect = function measured() { return { width: (this.textContent ?? '').length * 7, height: 20, top: 0, left: 0, right: 0, bottom: 0, x: 0, y: 0 }; };
  Range.prototype.getBoundingClientRect = function measured() { return { width: this.toString().length * 7, height: 20, top: 0, left: 0, right: 0, bottom: 0, x: 0, y: 0 }; };
  try {
    const laid = mount(withColumns(columns));
    // "Benutzer" (8 characters, 56 px) is wider than "12" and "4"; the cell padding rides on top
    const px = () => parseFloat(laid.host.querySelectorAll('colgroup col')[1].style.width);
    const header = px();
    assert.ok(header >= 56 && header < 70, `measured ${header}px`);
    assert.match(laid.host.querySelector('table').style.minWidth, new RegExp(`${header}px`));
    laid.rerender(withColumns(columns, { rows: [...ROWS, { id: 'c', name: 'x', product: 'y', users: 1234567890123 }] }));
    assert.equal(px() - header, 91 - 56, 'new rows are measured again: 13 characters now set the width');
    laid.unmount();
  } finally {
    El.prototype.getBoundingClientRect = rect;
    Range.prototype.getBoundingClientRect = rangeRect;
  }
});

/* ── 3 · CellLink ───────────────────────────────────────────────────────────────────────── */

test('CellLink: quiet by default, tone="link" adds the link class, renderLink renders it', () => {
  assert.equal(renderToStaticMarkup(h(ui.CellLink, { href: '/r/1' }, 'Rolle')), '<a href="/r/1" class="uix-cell-link">Rolle</a>');
  assert.equal(renderToStaticMarkup(h(ui.CellLink, { href: '/r/1', tone: 'link' }, 'Rolle')), '<a href="/r/1" class="uix-cell-link uix-cell-link--link">Rolle</a>');
  const routed = renderToStaticMarkup(h(ui.CellLink, { href: '/r/1', tone: 'link', renderLink: (p) => h('a', { ...p, 'data-router': '' }) }, 'Rolle'));
  assert.match(routed, /^<a href="\/r\/1" class="uix-cell-link uix-cell-link--link" data-router="">Rolle<\/a>$/);
});

test('link tone CSS: the link colour at rest and under the pointer, outranking the calm row links, underline on hover', () => {
  assert.match(LINK_CSS, /a\.uix-cell-link--link,\s*a\.uix-cell-link--link:is\(:hover, :focus-visible\),\s*\.uix-table tbody a\.uix-cell-link--link:is\(:hover, :focus-visible\) \{ color: var\(--uix-link\); \}/);
  assert.match(LINK_CSS, /\.uix-table tbody a\.uix-cell-link--link:is\(:hover, :focus-visible\) \{ text-decoration: underline;/);
  // the quiet form keeps its contract (quiet-link.test.mjs pins the rest)
  assert.match(LINK_CSS, /\.uix-cell-link:is\(:hover, :focus-visible\) \{ color: inherit; text-decoration: none; \}/);
});

/* ── 4 · sort glyph ─────────────────────────────────────────────────────────────────────── */

test('sort glyph: hidden at rest on an unsorted header, shown on hover (hover devices) and keyboard focus; the active arrow untouched', () => {
  const NOT_ACTIVE = 'th[data-sort]:not([aria-sort="ascending"], [aria-sort="descending"])';
  assert.ok(TABLE_CSS.includes(`.uix-table ${NOT_ACTIVE}::after { opacity: 0; }`));
  assert.ok(TABLE_CSS.includes(`.uix-table ${NOT_ACTIVE}:focus-within::after { opacity: .6; }`));
  assert.ok(TABLE_CSS.includes(`@media (hover: hover) { .uix-table ${NOT_ACTIVE}:hover::after { opacity: .6; } }`));
  assert.match(TABLE_CSS, /\.uix-table th\[aria-sort="ascending"\]::after \{ opacity: 1; color: var\(--uix-accent\);/);
  // the header keeps its sort button and aria-sort
  const { host, unmount } = mount(workspace({ columns: [
    { id: 'name', header: 'Rolle', sortable: true, cell: (r) => r.name },
    { id: 'users', header: 'Benutzer', sortable: true, cell: (r) => String(r.users) },
  ], sort: { columnId: 'name', direction: 'ascending' }, onSortChange() {} }));
  const [sorted, other] = host.querySelectorAll('thead th');
  assert.equal(sorted.getAttribute('aria-sort'), 'ascending');
  assert.equal(other.getAttribute('aria-sort'), null);
  assert.equal(other.querySelector('button.uix-th__sortbtn')?.textContent, 'Benutzer');
  unmount();
});

/* ── 5 · list rows ──────────────────────────────────────────────────────────────────────── */

test('ListItem: href makes the title the row link with a chevron; action keeps a slot, null an empty one, unset none', () => {
  const linked = renderToStaticMarkup(h(ui.ListItem, { href: '/b/1', title: 'Änderungen', meta: 'Monatlich', action: h('button', { type: 'button' }, 'Erstellen') }));
  assert.match(linked, /^<div class="uix-list__item uix-list__item--link">/);
  assert.match(linked, /<div class="uix-list__title"><a href="\/b\/1" class="uix-list__link">Änderungen<\/a><\/div>/);
  assert.match(linked, /<div class="uix-list__action"><button type="button">Erstellen<\/button><\/div><span class="uix-list__chevron" aria-hidden="true"><svg/);
  const empty = renderToStaticMarkup(h(ui.ListItem, { href: '/b/2', title: 'Rollen', action: null }));
  assert.match(empty, /<div class="uix-list__action"><\/div><span class="uix-list__chevron"/);
  const off = renderToStaticMarkup(h(ui.ListItem, { href: '/b/3', title: 'SLA', action: false, chevron: false }));
  assert.match(off, /<div class="uix-list__action"><\/div><\/div>$/);
  assert.doesNotMatch(off, /uix-list__chevron/);
  // without the new props a row renders exactly as before
  assert.equal(renderToStaticMarkup(h(ui.ListItem, { title: 'A', meta: 'B', trail: 'C' })),
    '<div class="uix-list__item"><div style="min-width:0"><div class="uix-list__title">A</div><div class="uix-list__meta">B</div></div><div class="uix-list__trail">C</div></div>');
  assert.match(renderToStaticMarkup(h(ui.ListItem, { title: 'A', chevron: true })), /uix-list__chevron/);
  const routed = renderToStaticMarkup(h(ui.ListItem, { href: '/b/1', title: 'X', renderLink: (p) => h('a', { ...p, 'data-router': '' }) }));
  assert.match(routed, /<a href="\/b\/1" class="uix-list__link" data-router="">X<\/a>/);
});

test('List actionWidth sets the slot width; the slot CSS has a fixed minimum and sits above the row link', () => {
  assert.match(renderToStaticMarkup(h(ui.List, { actionWidth: '8rem' })), /^<div class="uix-list" style="--uix-list-action-w:8rem">/);
  assert.equal(renderToStaticMarkup(h(ui.List, null)), '<div class="uix-list"></div>');
  assert.match(LIST_CSS, /\.uix-list__action \{ position: relative; z-index: var\(--uix-z-raised\); display: flex; justify-content: flex-end; align-items: center; gap: var\(--uix-space-2\); min-inline-size: var\(--uix-list-action-w, 6rem\); \}/);
  assert.match(LIST_CSS, /\.uix-list__link::after \{ content: ""; position: absolute; inset: 0; \}/);
  // the anchor itself owns a 24 px target (target-size.spec.mjs measures the element, not its ::after)
  assert.match(LINK_CSS, /\.uix-cell-link, \.uix-list__link,\s*:is\(\.uix-table td, \.uix-dl dd\) a:not\(\[class\]\) \{ padding-block: max\(var\(--uix-space-1\), calc\(\(24px - 1em\) \/ 2\)\);/);
  assert.match(LIST_CSS, /:is\(\.uix-list__trail, \.uix-list__action\) ~ :is\(\.uix-list__action, \.uix-list__chevron\) \{ margin-inline-start: 0; \}/);
});

/* ── 6 · DescriptionList columns ───────────────────────────────────────────────────────── */

test('DescriptionList columns={2}: one four-track grid, a quarter for terms, one column below 40rem', () => {
  const two = renderToStaticMarkup(h(ui.DescriptionList, { columns: 2, termWidth: '10rem', items: [{ term: 'A', description: '1' }, { term: 'B', description: '2' }] }));
  assert.match(two, /^<dl class="uix-dl uix-dl--cols-2" style="--uix-dl-terms:min\(10rem, 25%\)"><dt>A<\/dt><dd>1<\/dd><dt>B<\/dt><dd>2<\/dd><\/dl>$/);
  assert.equal(renderToStaticMarkup(h(ui.DescriptionList, { items: [{ term: 'A', description: '1' }] })), '<dl class="uix-dl"><dt>A</dt><dd>1</dd></dl>');
  assert.match(renderToStaticMarkup(h(ui.DescriptionList, { termWidth: '10rem' })), /--uix-dl-terms:min\(10rem, 50%\)/);
  assert.match(DL_CSS, /\.uix-dl--cols-2 \{ grid-template-columns: var\(--uix-dl-terms, fit-content\(25%\)\) minmax\(0, 1fr\) var\(--uix-dl-terms, fit-content\(25%\)\) minmax\(0, 1fr\); \}/);
  assert.match(DL_CSS, /@container uix-dl \(max-width: 40rem\) \{\s*\.uix-dl--cols-2 > dt, \.uix-dl--cols-2 > div > dt \{ grid-column: 1; \}\s*\.uix-dl--cols-2 > dd, \.uix-dl--cols-2 > div > dd \{ grid-column: 2 \/ -1; \}/);
  // the 22rem stack comes after, so it wins at the narrowest widths
  assert.ok(DL_CSS.indexOf('(max-width: 40rem)') < DL_CSS.indexOf('(max-width: 22rem)'));
});

/* ── 7 · ChartCard title ───────────────────────────────────────────────────────────────── */

test('ChartCard title: the Card title class in the heading element, naming the card; the question under it', () => {
  const titled = renderToStaticMarkup(h(ui.ChartCard, { title: 'Änderungen pro Woche', question: 'Wie hat sich die Aktivität entwickelt?', headingLevel: 2 }));
  const id = /aria-labelledby="([^"]+)"/.exec(titled)?.[1];
  assert.ok(id);
  assert.match(titled, /^<section class="uix-chart-card uix-chart-card--titled"/);
  assert.ok(titled.includes(`<h2 class="uix-card__title uix-chart-card__title" id="${id}">Änderungen pro Woche</h2>`));
  assert.match(titled, /<\/div><p class="uix-chart-card__question">Wie hat sich die Aktivität entwickelt\?<\/p>/);
  // without a title: the glance card, unchanged
  const glance = renderToStaticMarkup(h(ui.ChartCard, { question: 'Wächst der Rückstand?' }));
  assert.match(glance, /^<section class="uix-chart-card" aria-labelledby="([^"]+)"><div class="uix-chart-card__head"><h3 class="uix-chart-card__question" id="\1">Wächst der Rückstand\?<\/h3><\/div><\/section>$/);
  // the look is the Card title's: chart-card.css only resets the heading's margin
  assert.match(CHART_CARD_CSS, /\.uix-chart-card__title \{ margin: 0; min-width: 0; \}/);
  assert.match(CARD_CSS, /\.uix-card__title \{ font-size: var\(--uix-text-h3\); font-weight: 600; overflow-wrap: anywhere; \}/);
  assert.doesNotMatch(CHART_CARD_CSS, /\.uix-chart-card__title[^{]*\{[^}]*(font|color)/, 'no look of its own');
});

/* ── 8 · Alert attention ───────────────────────────────────────────────────────────────── */

test('Alert attention: its class, the flag icon, a polite status; the box stays neutral', () => {
  const html = renderToStaticMarkup(h(ui.Alert, { tone: 'attention', title: 'Zuweisen' }, 'Zwei Rollen'));
  assert.match(html, /^<div class="uix-alert uix-alert--attention" role="status">/);
  const flag = renderToStaticMarkup(h(icons.FlagIcon));
  assert.ok(html.includes(`<div class="uix-alert__icon">${flag}</div>`), 'the flag is the attention icon');
  const warning = renderToStaticMarkup(h(ui.Alert, { tone: 'warning' }, 'x'));
  assert.ok(!warning.includes(flag), 'warning keeps its own icon');
  assert.match(ALERT_CSS, /\.uix-alert--attention \{ --tone-fg: var\(--uix-attention-text\); \}/);
});

/* ── 9 · pager live region ─────────────────────────────────────────────────────────────── */

test('the pager range is a polite live region and says the new range when the page changes', () => {
  const paged = (page) => workspace({ pagination: { mode: 'offset', page, pageSize: 1, total: 2, onPageChange() {} } });
  const { host, rerender, unmount } = mount(paged(1));
  const range = host.querySelector('.uix-data-workspace__range');
  assert.equal(range.getAttribute('role'), 'status');
  assert.equal(range.getAttribute('aria-live'), 'polite');
  assert.equal(range.getAttribute('aria-atomic'), 'true');
  assert.equal(range.textContent, '1–2 of 2');
  rerender(paged(2));
  assert.equal(host.querySelector('.uix-data-workspace__range'), range, 'the same region stays, so the change is announced');
  unmount();
  const cursor = renderToStaticMarkup(h(ui.Pagination, { mode: 'cursor', summary: '21–40', hasNext: true }));
  assert.match(cursor, /<span class="uix-pagination__summary" role="status" aria-live="polite" aria-atomic="true">21–40<\/span>/);
});
