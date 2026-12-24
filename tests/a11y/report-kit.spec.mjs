/* The report-page kit gaps (TENSOR HAR-5577), measured where a cascade exists: in the browser, in
 * both themes, on the explorer's data-display route (packages/tokens/docs/report-kit-specimens.js).
 *
 *   1. a table that is the content of a section runs flush: no frame of its own, its header row on
 *      the section's rule, its first cell's text on the section title's edge;
 *   2. the wide tiers are 320 and 400 px wide;
 *   4. an unsorted header shows no arrow at rest, a faint one on hover and on keyboard focus; the
 *      active arrow is full;
 *   5. list rows with and without an action keep the same slot: buttons and chevrons line up;
 *   6. a two-column description list puts two pairs on one line, each term above its value's line;
 *   7. a chart card's title looks exactly like the Card title beside it.
 * The jsdom half (markup, classes, live regions) is packages/react/src/report-kit-dom.test.mjs. */
import { test, expect } from '@playwright/test';

const ROUTE = 'docs/explorer.html#examples-data-display';

const open = async (page, testInfo) => {
  await page.addInitScript((t) => {
    try { localStorage.setItem('uix-theme', t); } catch { /* private mode */ }
  }, testInfo.project.name);
  await page.goto(ROUTE, { waitUntil: 'networkidle' });
  await expect(page.locator('html')).toHaveAttribute('data-theme', testInfo.project.name);
  await page.evaluate(() => document.fonts.ready);
};
const box = async (locator) => {
  await locator.scrollIntoViewIfNeeded();
  const b = await locator.boundingBox();
  expect(b, 'laid out').not.toBeNull();
  return b;
};

test('a table in a section runs flush: no frame of its own, header on the rule, text on the title edge', async ({ page }, testInfo) => {
  await open(page, testInfo);
  const block = page.locator('[data-report-kit="flush"]');
  const section = block.locator('.uix-collapsible');
  const wrap = block.locator('.uix-table-wrap');
  const frame = await wrap.evaluate((el) => { const s = getComputedStyle(el); return { border: s.borderTopWidth, bg: s.backgroundColor }; });
  expect(frame).toEqual({ border: '0px', bg: 'rgba(0, 0, 0, 0)' });
  const s = await box(section);
  const w = await box(wrap);
  expect(Math.abs(w.x - (s.x + 1)), 'the wrap runs to the section border').toBeLessThanOrEqual(1);
  expect(Math.abs(w.x + w.width - (s.x + s.width - 1))).toBeLessThanOrEqual(1);
  const summary = await box(block.locator('.uix-collapsible__summary'));
  expect(Math.abs(w.y - (summary.y + summary.height)), 'the header row sits on the section rule').toBeLessThanOrEqual(1);
  const title = await box(block.locator('.uix-collapsible__title'));
  const firstHeader = await box(block.locator('thead th').first().locator('button'));
  const firstCell = await box(block.locator('tbody tr').first().locator('td').first().locator('a'));
  expect(Math.abs(firstHeader.x - title.x), 'the first header on the title edge').toBeLessThanOrEqual(1);
  expect(Math.abs(firstCell.x - title.x), 'the first cell on the title edge').toBeLessThanOrEqual(1);
  // the workspace's footer follows the table, so its last row keeps its rule above the footer
  const last = await block.locator('tbody tr:last-child td').first().evaluate((el) => getComputedStyle(el).borderBottomWidth);
  expect(last).toBe('1px');
  // a DataWorkspace that is the direct content of a Card body is flush there too
  const tiersWrap = page.locator('[data-report-kit="tiers"] .uix-table-wrap');
  expect(await tiersWrap.evaluate((el) => getComputedStyle(el).borderTopWidth)).toBe('0px');
  // and a table elsewhere on the page keeps its frame: the default is unchanged
  const framed = page.locator('[data-data-workspace-example] .uix-table-wrap').first();
  expect(await framed.evaluate((el) => getComputedStyle(el).borderTopWidth)).toBe('1px');
});

test('the wide tiers are 320 and 400 px; the title cell link is the link colour', async ({ page }, testInfo) => {
  await open(page, testInfo);
  const heads = page.locator('[data-report-kit="tiers"] thead th');
  // a fixed table fills its card: the few spare pixels are shared out, so each tier is its width or a hair more
  const [w2xl, w3xl] = [(await box(heads.nth(0))).width, (await box(heads.nth(1))).width];
  expect(w2xl).toBeGreaterThanOrEqual(320);
  expect(w3xl).toBeGreaterThanOrEqual(400);
  expect(w3xl / w2xl).toBeCloseTo(400 / 320, 1);
  const link = page.locator('[data-report-kit="flush"] a.uix-cell-link--link').first();
  const [linkColour, token] = await link.evaluate((el) => {
    const probe = document.createElement('span');
    probe.style.color = 'var(--uix-link)';
    el.parentElement.append(probe);
    const want = getComputedStyle(probe).color;
    probe.remove();
    return [getComputedStyle(el).color, want];
  });
  expect(linkColour).toBe(token);
  // the grow column takes the spare width; the fit columns hug their content on one line
  const flushHeads = page.locator('[data-report-kit="flush"] thead th');
  const grow = await box(flushHeads.nth(0));
  const fit = await box(flushHeads.nth(3));
  expect(grow.width).toBeGreaterThan(fit.width * 2);
  const dates = page.locator('[data-report-kit="flush"] tbody td.uix-col--fit:last-child');
  // measured on the text itself: the cell is as tall as its row, which also holds the padding and a two-line title
  const lines = await dates.evaluateAll((cells) => cells.map((c) => {
    const range = document.createRange();
    range.selectNodeContents(c);
    return range.getBoundingClientRect().height / parseFloat(getComputedStyle(c).fontSize);
  }));
  expect(lines.length).toBeGreaterThan(0);
  for (const line of lines) expect(line).toBeLessThan(2); // one line, never wrapped
});

test('the sort glyph: none at rest on an unsorted header, faint on hover and keyboard focus, full when active', async ({ page }, testInfo) => {
  await open(page, testInfo);
  const heads = page.locator('[data-report-kit="flush"] thead th');
  const glyph = (th) => th.evaluate((el) => Number(getComputedStyle(el, '::after').opacity));
  await page.mouse.move(0, 0);
  expect(await glyph(heads.nth(0)), 'the active column').toBe(1);
  await expect.poll(() => glyph(heads.nth(1))).toBe(0);
  await heads.nth(1).hover();
  await expect.poll(() => glyph(heads.nth(1))).toBeCloseTo(0.6, 2);
  await page.mouse.move(0, 0);
  await expect.poll(() => glyph(heads.nth(1))).toBe(0);
  await heads.nth(2).locator('button').focus();
  await expect.poll(() => glyph(heads.nth(2))).toBeCloseTo(0.6, 2);
  // the hit area is the header, unchanged: the sort button still fills it
  expect((await box(heads.nth(2).locator('button'))).height).toBeGreaterThanOrEqual(24);
});

test('list rows keep one action slot: buttons, empty slots and chevrons line up', async ({ page }, testInfo) => {
  await open(page, testInfo);
  const rows = page.locator('[data-report-kit="list"] .uix-list__item');
  await expect(rows).toHaveCount(3);
  const slots = [];
  const chevrons = [];
  for (let i = 0; i < 3; i += 1) {
    slots.push(await box(rows.nth(i).locator('.uix-list__action')));
    chevrons.push(await box(rows.nth(i).locator('.uix-list__chevron')));
  }
  for (const slot of slots) {
    expect(Math.abs(slot.x - slots[0].x), 'the slot starts at one x').toBeLessThanOrEqual(1);
    expect(Math.abs(slot.x + slot.width - (slots[0].x + slots[0].width))).toBeLessThanOrEqual(1);
  }
  for (const chevron of chevrons) expect(Math.abs(chevron.x - chevrons[0].x)).toBeLessThanOrEqual(1);
  // the row is the link, the action button stays its own target above it
  const button = rows.nth(0).locator('.uix-list__action button');
  const b = await box(button);
  const hit = await page.evaluate(([x, y]) => document.elementFromPoint(x, y)?.closest('button, a')?.tagName, [b.x + b.width / 2, b.y + b.height / 2]);
  expect(hit).toBe('BUTTON');
  const meta = await box(rows.nth(0).locator('.uix-list__meta'));
  const under = await page.evaluate(([x, y]) => document.elementFromPoint(x, y)?.closest('a')?.className, [meta.x + 4, meta.y + meta.height / 2]);
  expect(under).toBe('uix-list__link');
});

test('a two-column description list: two pairs on a line, the second term after the first value', async ({ page }, testInfo) => {
  await open(page, testInfo);
  const dl = page.locator('[data-report-kit="dl"] dl');
  const [t1, d1, t2, d2] = await Promise.all([dl.locator('dt').nth(0), dl.locator('dd').nth(0), dl.locator('dt').nth(1), dl.locator('dd').nth(1)].map(box));
  expect(Math.abs(t1.y - t2.y), 'one line').toBeLessThanOrEqual(1);
  expect(t2.x).toBeGreaterThan(d1.x);
  expect(d2.x).toBeGreaterThan(t2.x);
  const t3 = await box(dl.locator('dt').nth(2));
  expect(Math.abs(t3.x - t1.x), 'the third pair starts the next line').toBeLessThanOrEqual(1);
  expect(t3.y).toBeGreaterThan(t1.y);
});

test('a chart card title is the default Card title: same family, size, weight, tracking, line height, colour and inset', async ({ page }, testInfo) => {
  await open(page, testInfo);
  const block = page.locator('[data-report-kit="chart-title"]');
  // against a DEFAULT Card title (a <div>): family, size, weight, tracking, line height and colour
  const look = (locator) => locator.evaluate((el) => { const s = getComputedStyle(el); return { family: s.fontFamily, size: s.fontSize, weight: s.fontWeight, tracking: s.letterSpacing, leading: s.lineHeight, colour: s.color }; });
  const cardTitle = block.locator('.uix-card div.uix-card__title');
  const chartTitle = block.locator('.uix-chart-card__title');
  expect(await look(chartTitle)).toEqual(await look(cardTitle));
  const card = await box(block.locator('.uix-card'));
  const chart = await box(block.locator('.uix-chart-card'));
  const ct = await box(cardTitle);
  const ht = await box(chartTitle);
  expect(Math.abs((ct.x - card.x) - (ht.x - chart.x)), 'the same inset from the panel edge').toBeLessThanOrEqual(1);
  expect(Math.abs((ct.y - card.y) - (ht.y - chart.y))).toBeLessThanOrEqual(2);
});

test('the attention alert: a neutral box, only the icon in the attention colour', async ({ page }, testInfo) => {
  await open(page, testInfo);
  const alert = page.locator('[data-report-kit="alert"] .uix-alert--attention');
  const [icon, title, want] = await alert.evaluate((el) => {
    const probe = document.createElement('span');
    probe.style.color = 'var(--uix-attention-text)';
    el.append(probe);
    const colour = getComputedStyle(probe).color;
    probe.remove();
    return [getComputedStyle(el.querySelector('.uix-alert__icon')).color, getComputedStyle(el.querySelector('.uix-alert__title') ?? el).color, colour];
  });
  expect(icon).toBe(want);
  expect(title).not.toBe(want);
});

/* ── The review's cases (UIx #372), on hand-written markup the components render, in the page's own
   stylesheet: where flush must not happen, card layout, touch, a narrow two-column list. ───────── */

/** Puts markup on the explorer page, above everything, at a known width. */
const fixture = (page, markup, width = 900) => page.evaluate(([html, w]) => {
  document.getElementById('rk-fixture')?.remove();
  const host = document.createElement('div');
  host.id = 'rk-fixture';
  host.style.cssText = `position:absolute;top:0;left:0;z-index:1000;box-sizing:border-box;width:${w}px;padding:16px;background:var(--uix-bg-app)`;
  host.innerHTML = html;
  document.body.prepend(host);
  // instant: the explorer scrolls smoothly, and a test reads positions at once
  window.scrollTo({ top: 0, behavior: 'instant' });
}, [markup, width]);
const rectOf = (page, selector) => page.locator(selector).first().evaluate((el) => { const r = el.getBoundingClientRect(); return { left: r.left, right: r.right, top: r.top, width: r.width }; });
const styleOf = (page, selector, props) => page.locator(selector).first().evaluate((el, names) => { const s = getComputedStyle(el); return Object.fromEntries(names.map((n) => [n, s[n]])); }, props);
const TABLE = '<div class="uix-table-wrap"><table class="uix-table"><thead><tr><th>Name</th><th>Wert</th></tr></thead><tbody><tr><td>Rolle</td><td>12</td></tr></tbody></table></div>';
const compact = (inner = TABLE) => `<details class="uix-collapsible uix-collapsible--compact" open><summary class="uix-collapsible__summary"><span class="uix-collapsible__title">Abschnitt</span></summary><div class="uix-collapsible__body">${inner}</div></details>`;
const card = (inner) => `<div class="uix-card"><div class="uix-card__body">${inner}</div></div>`;

test('flush: a compact section straight in a card body runs to the card; in a well it stays inside it', async ({ page }, testInfo) => {
  await open(page, testInfo);
  // the compact section is the card body's direct content: the card draws the frame, the table runs to it
  await fixture(page, card(compact()));
  const c = await rectOf(page, '#rk-fixture .uix-card');
  const w = await rectOf(page, '#rk-fixture .uix-table-wrap');
  expect(await styleOf(page, '#rk-fixture .uix-table-wrap', ['borderTopWidth'])).toEqual({ borderTopWidth: '0px' });
  expect(Math.abs(w.left - (c.left + 1)), 'to the card border').toBeLessThanOrEqual(1);
  expect(Math.abs(w.right - (c.right - 1))).toBeLessThanOrEqual(1);
  const title = await rectOf(page, '#rk-fixture .uix-collapsible__title');
  const th = await page.locator('#rk-fixture thead th').first().evaluate((el) => el.getBoundingClientRect().left + parseFloat(getComputedStyle(el).paddingLeft));
  expect(Math.abs(th - title.left), 'the first header\'s text on the section title\'s edge').toBeLessThanOrEqual(1);
  // the reviewer's case: card body > .uix-inset > compact section > table. No inset from the card: framed, inside the well
  await fixture(page, card(`<div class="uix-inset">${compact()}</div>`));
  const inset = await rectOf(page, '#rk-fixture .uix-inset');
  const inner = await rectOf(page, '#rk-fixture .uix-table-wrap');
  expect(await styleOf(page, '#rk-fixture .uix-table-wrap', ['borderTopWidth', 'marginLeft'])).toEqual({ borderTopWidth: '1px', marginLeft: '0px' });
  expect(inner.left, 'no overflow on the start side').toBeGreaterThanOrEqual(inset.left + 1);
  expect(inner.right, 'no overflow on the end side').toBeLessThanOrEqual(inset.right - 1);
});

test('flush: two compact sections in a grid inside a card keep their frames and never overlap', async ({ page }, testInfo) => {
  await open(page, testInfo);
  await fixture(page, card(`<div style="display:grid;grid-template-columns:1fr 1fr;gap:24px">${compact()}${compact()}</div>`));
  const [a, b] = await page.locator('#rk-fixture .uix-table-wrap').evaluateAll((els) => els.map((el) => { const r = el.getBoundingClientRect(); return { left: r.left, right: r.right, border: getComputedStyle(el).borderTopWidth }; }));
  expect(a.border).toBe('1px');
  expect(b.border).toBe('1px');
  expect(a.right, 'the first ends before the second starts').toBeLessThan(b.left);
});

test('flush: a compact section with no card, a table behind a wrapper, and a card-layout table keep their frame', async ({ page }, testInfo) => {
  await open(page, testInfo);
  // a compact section on its own draws no frame, so the table keeps its own
  await fixture(page, compact());
  expect(await styleOf(page, '#rk-fixture .uix-table-wrap', ['borderTopWidth', 'marginLeft'])).toEqual({ borderTopWidth: '1px', marginLeft: '0px' });
  // a table behind a wrapper inside a framed section is not its direct content
  await fixture(page, `<details class="uix-collapsible" open><summary class="uix-collapsible__summary"><span class="uix-collapsible__title">Abschnitt</span></summary><div class="uix-collapsible__body"><div class="wrapper">${TABLE}</div></div></details>`);
  expect(await styleOf(page, '#rk-fixture .uix-table-wrap', ['borderTopWidth', 'marginLeft'])).toEqual({ borderTopWidth: '1px', marginLeft: '0px' });
  // a plain TableWrap holding a card-layout table, straight in a card body: its row cards keep their gap
  await fixture(page, card('<div class="uix-table-wrap"><table class="uix-table uix-table--cards"><tbody><tr><td data-label="Name">Rolle</td><td data-label="Wert">12</td></tr></tbody></table></div>'), 420);
  expect(await styleOf(page, '#rk-fixture .uix-table-wrap', ['borderTopWidth', 'marginLeft'])).toEqual({ borderTopWidth: '1px', marginLeft: '0px' });
  const body = await rectOf(page, '#rk-fixture .uix-card__body');
  const row = await rectOf(page, '#rk-fixture tbody tr');
  expect(row.left, 'the row card is inside the card body\'s padding').toBeGreaterThan(body.left + 16);
});

test('flush with selection: the checkbox column is as wide as the frozen id column\'s offset (no overlap when scrolled)', async ({ page }, testInfo) => {
  await open(page, testInfo);
  const head = '<tr><th class="uix-table__selcol"><input type="checkbox" aria-label="Alle"></th><th>ID</th><th>Name</th><th>Produkt</th></tr>';
  const row = '<tr><td class="uix-table__selcell"><input type="checkbox" aria-label="Zeile"></td><td>CHG-1042</td><td>Änderungsmanagerin für Kernbankanwendungen</td><td>SAP S/4HANA Finanzbuchhaltung</td></tr>';
  await fixture(page, card(`<section class="uix-data-workspace"><div class="uix-table-wrap uix-data-workspace__table"><table class="uix-table uix-table--fixed uix-table--pinned-col uix-data-workspace__grid--pin-id" style="min-width:1200px"><colgroup><col style="width:var(--uix-selcol-w)"><col style="width:132px"><col><col></colgroup><thead>${head}</thead><tbody>${row}</tbody></table></div></section>`), 600);
  expect(await styleOf(page, '#rk-fixture .uix-table-wrap', ['borderTopWidth'])).toEqual({ borderTopWidth: '0px' });
  await page.locator('#rk-fixture .uix-table-wrap').evaluate((el) => { el.scrollLeft = 300; });
  const sel = await rectOf(page, '#rk-fixture tbody td:nth-child(1)');
  const id = await rectOf(page, '#rk-fixture tbody td:nth-child(2)');
  expect(Math.abs(id.left - sel.right), `the id column starts where the checkbox column ends (${sel.right} / ${id.left})`).toBeLessThanOrEqual(1);
});

test('card layout: fit and grow columns lay out as every other card cell (label beside value, full width)', async ({ page }, testInfo) => {
  await open(page, testInfo);
  await fixture(page, `<section class="uix-data-workspace"><div class="uix-table-wrap uix-data-workspace__table uix-data-workspace__table--cards"><table class="uix-table uix-table--cards"><tbody><tr><td class="uix-col--grow" data-label="Rolle">Änderungsmanagerin für Kernbankanwendungen</td><td class="uix-col--num uix-col--fit" data-label="Benutzer">12</td><td data-label="Produkt">SAP S/4HANA</td></tr></tbody></table></div></section>`, 390);
  const widths = await page.locator('#rk-fixture tbody td').evaluateAll((cells) => cells.map((c) => c.getBoundingClientRect().width));
  for (const w of widths) expect(Math.abs(w - widths[2]), `every cell is the card\'s width (${widths.join(', ')})`).toBeLessThanOrEqual(1);
  expect(await styleOf(page, '#rk-fixture td.uix-col--fit', ['whiteSpace'])).toEqual({ whiteSpace: 'normal' });
});

test('touch: an unsorted header keeps its resting arrow (no hover to reveal it)', async ({ browser }, testInfo) => {
  const { baseURL, colorScheme } = testInfo.project.use;
  expect(baseURL, 'the base URL of the project').toBeTruthy();
  const context = await browser.newContext({ baseURL, colorScheme, hasTouch: true, isMobile: true, viewport: { width: 1280, height: 900 }, deviceScaleFactor: 1 });
  const page = await context.newPage();
  try {
    await open(page, testInfo);
    expect(await page.evaluate(() => matchMedia('(hover: hover) and (pointer: fine)').matches)).toBe(false);
    const heads = page.locator('[data-report-kit="flush"] thead th');
    const glyph = (th) => th.evaluate((el) => Number(getComputedStyle(el, '::after').opacity));
    expect(await glyph(heads.nth(1))).toBeCloseTo(0.35, 2);
    expect(await glyph(heads.nth(0)), 'the active one stays full').toBe(1);
  } finally {
    await context.close();
  }
});

test('keyboard focus on a sortable header darkens it as hover does (the revealed arrow reads)', async ({ page }, testInfo) => {
  await open(page, testInfo);
  const th = page.locator('[data-report-kit="flush"] thead th').nth(1);
  await page.mouse.move(0, 0);
  const rest = await th.evaluate((el) => getComputedStyle(el).color);
  await th.hover();
  const hovered = await th.evaluate((el) => getComputedStyle(el).color);
  await page.mouse.move(0, 0);
  await th.locator('button').focus();
  await expect.poll(() => th.evaluate((el) => getComputedStyle(el).color)).toBe(hovered);
  expect(hovered).not.toBe(rest);
});

test('link tone under the pointer: the link colour stays and it underlines', async ({ page }, testInfo) => {
  await open(page, testInfo);
  const link = page.locator('[data-report-kit="flush"] a.uix-cell-link--link').first();
  const token = await link.evaluate((el) => { const p = document.createElement('span'); p.style.color = 'var(--uix-link)'; el.parentElement.append(p); const c = getComputedStyle(p).color; p.remove(); return c; });
  await link.hover();
  await expect.poll(() => link.evaluate((el) => getComputedStyle(el).textDecorationLine)).toBe('underline');
  expect(await link.evaluate((el) => getComputedStyle(el).color)).toBe(token);
});

test('a two-column description list below 40rem keeps the one-column term width', async ({ page }, testInfo) => {
  await open(page, testInfo);
  const list = (width) => `<dl class="uix-dl uix-dl--cols-2" style="width:${width}"><dt>Zuletzt geändert am</dt><dd>14.12.2026, 09:40</dd><dt>Erstellt</dt><dd>02.12.2026</dd><dt>Verantwortlich</dt><dd>Mara Lindqvist</dd></dl>`;
  await fixture(page, list('26rem'));
  const [long, short] = await page.locator('#rk-fixture dt').evaluateAll((dts) => dts.slice(0, 2).map((d) => d.getBoundingClientRect().height));
  expect(Math.abs(long - short), '"Zuletzt geändert am" stays on one line at 26rem').toBeLessThanOrEqual(1);
  const dl = await rectOf(page, '#rk-fixture dl');
  const dt = await rectOf(page, '#rk-fixture dt');
  expect(dt.width).toBeGreaterThan(dl.width * 0.25);
  expect(dt.width).toBeLessThanOrEqual(dl.width * 0.5 + 1);
  // at 42rem: two pairs a line again, the terms capped at a quarter each
  await fixture(page, list('42rem'));
  const [t1, t2] = await page.locator('#rk-fixture dt').evaluateAll((dts) => dts.slice(0, 2).map((d) => { const r = d.getBoundingClientRect(); return { top: r.top, width: r.width }; }));
  expect(Math.abs(t1.top - t2.top)).toBeLessThanOrEqual(1);
  const wide = await rectOf(page, '#rk-fixture dl');
  expect(t1.width).toBeLessThanOrEqual(wide.width * 0.25 + 1);
});

test('a linked list row: a button in leading and a link in meta stay usable; the rest of the row opens the row link', async ({ page }, testInfo) => {
  await open(page, testInfo);
  await fixture(page, '<div class="uix-list"><div class="uix-list__item uix-list__item--link"><button type="button" class="uix-btn uix-btn--ghost uix-btn--sm" id="rk-lead">★</button><div style="min-width:0"><div class="uix-list__title"><a href="#row" class="uix-list__link">Änderungen nach Produkt</a></div><div class="uix-list__meta">Monatlich, <a href="#owner" id="rk-meta">Mara Lindqvist</a></div></div><div class="uix-list__action"></div><span class="uix-list__chevron" aria-hidden="true">›</span></div></div>', 640);
  const hitAt = (selector) => page.locator(selector).evaluate((el) => { el.scrollIntoView({ block: 'center', behavior: 'instant' }); const r = el.getBoundingClientRect(); const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return hit?.closest('a, button')?.id || hit?.closest('a, button')?.className; });
  expect(await hitAt('#rk-lead')).toBe('rk-lead');
  expect(await hitAt('#rk-meta')).toBe('rk-meta');
  // the meta's text, the empty action slot and the chevron still open the row
  expect(await page.locator('#rk-fixture .uix-list__meta').evaluate((el) => { el.scrollIntoView({ block: 'center', behavior: 'instant' }); const r = el.getBoundingClientRect(); return document.elementFromPoint(r.left + 2, r.top + r.height / 2)?.closest('a')?.className; })).toBe('uix-list__link');
  expect(await hitAt('#rk-fixture .uix-list__action')).toBe('uix-list__link');
});

/* ── Explicit flush through a product wrapper (UIx #372 re-check, S-new): TENSOR's DataTable puts a
   <div> between the section body and its DataWorkspace, so it can only use the explicit prop. ──── */
const WS_FLUSH = `<section class="uix-data-workspace"><div class="uix-table-wrap uix-data-workspace__table uix-table-wrap--flush">${TABLE.replace('<div class="uix-table-wrap">', '').replace(/<\/div>$/, '')}</div></section>`;
const framedSection = (inner) => `<details class="uix-collapsible" open><summary class="uix-collapsible__summary"><span class="uix-collapsible__title">Abschnitt</span></summary><div class="uix-collapsible__body">${inner}</div></details>`;
const textX = (page, selector) => page.locator(selector).first().evaluate((el) => el.getBoundingClientRect().left + parseFloat(getComputedStyle(el).paddingLeft));

test('explicit flush behind a wrapper in a section: the table spans the section\'s inner edges, its first cell\'s text on the title', async ({ page }, testInfo) => {
  await open(page, testInfo);
  await fixture(page, framedSection(`<div class="product-wrapper">${WS_FLUSH}</div>`), 676);
  const s = await rectOf(page, '#rk-fixture .uix-collapsible');
  const w = await rectOf(page, '#rk-fixture .uix-table-wrap');
  expect(await styleOf(page, '#rk-fixture .uix-table-wrap', ['borderTopWidth'])).toEqual({ borderTopWidth: '0px' });
  expect(Math.abs(w.left - (s.left + 1)), `to the section border (${s.left} / ${w.left})`).toBeLessThanOrEqual(1);
  expect(Math.abs(w.right - (s.right - 1)), `(${s.right} / ${w.right})`).toBeLessThanOrEqual(1);
  const title = await rectOf(page, '#rk-fixture .uix-collapsible__title');
  expect(Math.abs((await textX(page, '#rk-fixture thead th')) - title.left), 'the first header\'s text on the title').toBeLessThanOrEqual(1);
  expect(Math.abs((await textX(page, '#rk-fixture tbody td')) - title.left), 'the first cell\'s text on the title').toBeLessThanOrEqual(1);
  // the same behind a wrapper in a Card body: the card's inset
  await fixture(page, card(`<div>${WS_FLUSH}</div>`), 676);
  const c = await rectOf(page, '#rk-fixture .uix-card');
  const cw = await rectOf(page, '#rk-fixture .uix-table-wrap');
  expect(Math.abs(cw.left - (c.left + 1))).toBeLessThanOrEqual(1);
  expect(Math.abs(cw.right - (c.right - 1))).toBeLessThanOrEqual(1);
  // automatic stays direct-child only: the same wrapper without the prop keeps the frame
  await fixture(page, framedSection(`<div>${TABLE}</div>`), 676);
  expect(await styleOf(page, '#rk-fixture .uix-table-wrap', ['borderTopWidth', 'marginLeft'])).toEqual({ borderTopWidth: '1px', marginLeft: '0px' });
  // and a well between the card and the table hands it no inset: it stays inside the well
  await fixture(page, card(`<div class="uix-inset">${WS_FLUSH}</div>`), 676);
  const inset = await rectOf(page, '#rk-fixture .uix-inset');
  const iw = await rectOf(page, '#rk-fixture .uix-table-wrap');
  expect(iw.left).toBeGreaterThanOrEqual(inset.left + 1);
  expect(iw.right).toBeLessThanOrEqual(inset.right - 1);
});

test('a product that pads card bodies 16 px (a phone rule) through the knob: automatic and explicit flush still reach the card edges', async ({ page }, testInfo) => {
  await open(page, testInfo);
  const phoneCard = (inner) => `<div class="uix-card" style="--uix-card-body-padding-inline:16px"><div class="uix-card__body">${inner}</div></div>`;
  for (const [name, markup] of [['automatic', phoneCard(TABLE)], ['explicit behind a wrapper', phoneCard(`<div>${WS_FLUSH}</div>`)]]) {
    await fixture(page, markup, 390);
    const c = await rectOf(page, '#rk-fixture .uix-card');
    const body = await page.locator('#rk-fixture .uix-card__body').evaluate((el) => el.getBoundingClientRect().left + parseFloat(getComputedStyle(el).paddingLeft));
    const w = await rectOf(page, '#rk-fixture .uix-table-wrap');
    expect(await styleOf(page, '#rk-fixture .uix-card__body', ['paddingLeft'])).toEqual({ paddingLeft: '16px' });
    expect(Math.abs(w.left - (c.left + 1)), `${name}: no overflow, to the card border (${c.left} / ${w.left})`).toBeLessThanOrEqual(1);
    expect(Math.abs(w.right - (c.right - 1)), `${name}: (${c.right} / ${w.right})`).toBeLessThanOrEqual(1);
    expect(Math.abs((await textX(page, '#rk-fixture tbody td')) - body), `${name}: the first cell's text on the body's content edge`).toBeLessThanOrEqual(1);
  }
});

test('a linked list row: the trail and anything with a title keep their hover; plain meta text still opens the row', async ({ page }, testInfo) => {
  await open(page, testInfo);
  await fixture(page, '<div class="uix-list"><div class="uix-list__item uix-list__item--link"><span id="rk-lead" title="Favorit">★</span><div style="min-width:0"><div class="uix-list__title"><a href="#row" class="uix-list__link">Änderungen nach Produkt</a></div><div class="uix-list__meta">Monatlich, <span id="rk-tip" title="14.12.2026, 09:40">vor 2 Tagen</span></div></div><div class="uix-list__trail"><span id="rk-trail">Aktiv</span></div><span class="uix-list__chevron" aria-hidden="true">›</span></div></div>', 640);
  const hitId = (selector) => page.locator(selector).evaluate((el) => { el.scrollIntoView({ block: 'center', behavior: 'instant' }); const r = el.getBoundingClientRect(); const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return hit?.id || hit?.closest('a')?.className; });
  expect(await hitId('#rk-trail'), 'the trail is hoverable').toBe('rk-trail');
  expect(await hitId('#rk-lead'), 'a titled element in leading').toBe('rk-lead');
  expect(await hitId('#rk-tip'), 'a titled element in meta').toBe('rk-tip');
  expect(await page.locator('#rk-fixture .uix-list__meta').evaluate((el) => { const r = el.getBoundingClientRect(); return document.elementFromPoint(r.left + 2, r.top + r.height / 2)?.closest('a')?.className; })).toBe('uix-list__link');
});
