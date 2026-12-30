import { test, expect } from '@playwright/test';

/* A table's density changes every row, not only one-line rows. The row height is a minimum, so a
 * row of three lines was the same at every density and its text touched the row lines (TENSOR
 * operator review 2026-12-24). The built CSS is measured: a one-line row keeps its token height. */

const row = (lines) => `<tr><td>${Array.from({ length: lines }, (_, i) => `<div>Zeile ${i + 1}</div>`).join('')}</td><td><span class="uix-pill uix-pill--warning">Offen</span></td></tr>`;
const HEIGHT = { compact: 44, standard: 56, comfortable: 68 };
const PAD = { compact: 4, standard: 8, comfortable: 12 };

const PILL_VARIANTS = [
  { id: 'md', cls: 'uix-pill uix-pill--warning' },
  { id: 'sm', cls: 'uix-pill uix-pill--warning uix-pill--sm' },
  { id: 'lg', cls: 'uix-pill uix-pill--warning uix-pill--lg' },
  { id: 'outline', cls: 'uix-pill uix-pill--warning uix-pill--outline' },
];

async function open(page) {
  await page.goto('tables.html');
  await page.evaluate(({ html, pills }) => {
    document.body.innerHTML = html + pills.map(({ id, cls }) =>
      `<div style="width:9rem"><span id="long-${id}" class="${cls}">Nordlicht Cloud Workplace Ltd. US Rang 1</span></div><span id="short-${id}" class="${cls}">US</span>`).join('');
  }, {
    html: Object.keys(HEIGHT).map((d) =>
      `<div class="uix-table-wrap"><table class="uix-table" data-density="${d}"><tbody>${row(1)}${row(3)}</tbody></table></div>`).join(''),
    pills: PILL_VARIANTS,
  });
}

test('every density spaces a tall row, and a one-line row keeps its token height', async ({ page }) => {
  await open(page);
  const heights = {};
  for (const density of Object.keys(HEIGHT)) {
    const rows = await page.locator(`table[data-density="${density}"] tr`).evaluateAll((trs) => trs.map((tr) => {
      const cell = tr.cells[0].getBoundingClientRect();
      return { height: tr.getBoundingClientRect().height, above: tr.cells[0].firstElementChild.getBoundingClientRect().top - cell.top };
    }));
    expect(rows[0].height, `${density}: one line`).toBeCloseTo(HEIGHT[density], 0);
    expect(rows[1].above, `${density}: space above three lines`).toBeGreaterThanOrEqual(PAD[density] - 0.5);
    heights[density] = rows[1].height;
  }
  expect(heights.standard - heights.compact).toBeCloseTo(8, 0);
  expect(heights.comfortable - heights.standard).toBeCloseTo(8, 0);
});

test('a pill that wraps is a rounded box, and a one-line pill is still a full pill in every size and treatment', async ({ page }) => {
  await open(page);
  const pill = (id) => page.locator(id).evaluate((el) => ({ height: el.getBoundingClientRect().height, radius: parseFloat(getComputedStyle(el).borderTopLeftRadius) }));
  for (const { id } of PILL_VARIANTS) {
    const short = await pill(`#short-${id}`);
    const long = await pill(`#long-${id}`);
    expect(short.radius, `${id}: one-line full pill`).toBeGreaterThanOrEqual(short.height / 2 - 0.5);
    expect(long.height, `${id}: long label wraps`).toBeGreaterThan(short.height * 1.5);
    expect(long.radius, `${id}: wrapped pill keeps one-line corner`).toBeCloseTo(short.radius, 1);
  }
});
