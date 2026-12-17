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
  for (const height of await dates.evaluateAll((cells) => cells.map((c) => c.getBoundingClientRect().height))) {
    expect(height).toBeLessThan(60); // one line in a row, never wrapped
  }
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

test('a chart card title is the Card title: same size, weight, colour and inset', async ({ page }, testInfo) => {
  await open(page, testInfo);
  const block = page.locator('[data-report-kit="chart-title"]');
  const look = (locator) => locator.evaluate((el) => { const s = getComputedStyle(el); return [s.fontSize, s.fontWeight, s.color, s.lineHeight].join(' '); });
  const cardTitle = block.locator('.uix-card .uix-card__title');
  const chartTitle = block.locator('.uix-chart-card__title');
  expect(await look(chartTitle)).toBe(await look(cardTitle));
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
