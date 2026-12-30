import { test, expect } from '@playwright/test';

/* One tab style for both kinds of tab: role="tab" buttons (aria-selected) and route links in a
 * <nav> (aria-current="page"). Link tabs had no mark, so apps drew their own in another colour
 * (TENSOR operator review 2026-12-24). */

const VARIANTS = ['line', 'enclosed', 'pill'];

test('a chosen link tab looks the same as a chosen role="tab" tab, in every variant', async ({ page }) => {
  await page.goto('tables.html');
  await page.evaluate((variants) => {
    document.body.innerHTML = variants.map((v) => `
      <div role="tablist" id="${v}-tab" class="uix-tabs uix-tabs--${v}"><button type="button" role="tab" class="uix-tab" aria-selected="true">Details</button><button type="button" role="tab" class="uix-tab" aria-selected="false">Details</button></div>
      <nav id="${v}-link" class="uix-tabs uix-tabs--${v}"><a href="#a" class="uix-tab" aria-current="page">Details</a><a href="#b" class="uix-tab">Details</a></nav>`).join('');
  }, VARIANTS);
  await page.waitForTimeout(400); // the line's own transition
  const look = (id, i) => page.locator(`#${id} > .uix-tab`).nth(i).evaluate((el) => {
    const s = getComputedStyle(el);
    const line = getComputedStyle(el, '::after');
    const box = el.getBoundingClientRect();
    return {
      height: Math.round(box.height), width: Math.round(box.width), color: s.color, background: s.backgroundColor,
      border: s.borderTopColor, shadow: s.boxShadow, weight: s.fontWeight, decoration: s.textDecorationLine,
      line: `${line.content} ${line.backgroundColor} ${line.transform} ${line.height}`,
    };
  });
  for (const v of VARIANTS) {
    for (const i of [0, 1]) expect(await look(`${v}-link`, i), `${v} tab ${i}`).toEqual(await look(`${v}-tab`, i));
    expect(await look(`${v}-link`, 0), `${v}: chosen differs from not chosen`).not.toEqual(await look(`${v}-link`, 1));
  }
});

test('chosen tabs keep a forced-colors mark across line, enclosed, pill and variantless rows', async ({ page }) => {
  await page.emulateMedia({ forcedColors: 'active' });
  await page.goto('tables.html');
  const rows = [...VARIANTS, 'plain'];
  await page.evaluate((list) => {
    document.body.innerHTML = list.map((v) => {
      const cls = v === 'plain' ? 'uix-tabs' : `uix-tabs uix-tabs--${v}`;
      return `
        <div role="tablist" id="${v}-tab" class="${cls}"><button type="button" role="tab" class="uix-tab" aria-selected="true">Details</button><button type="button" role="tab" class="uix-tab" aria-selected="false">Details</button></div>
        <nav id="${v}-link" class="${cls}"><a href="#a" class="uix-tab" aria-current="page">Details</a><a href="#b" class="uix-tab">Details</a></nav>`;
    }).join('');
  }, rows);
  for (const v of rows) {
    for (const kind of ['tab', 'link']) {
      const [chosen, idle] = await page.locator(`#${v}-${kind} > .uix-tab`).evaluateAll((els) => els.map((el) => {
        const s = getComputedStyle(el);
        const after = getComputedStyle(el, '::after');
        return {
          outlineStyle: s.outlineStyle,
          outlineWidth: parseFloat(s.outlineWidth),
          afterTransform: after.transform,
          afterBg: after.backgroundColor,
        };
      }));
      if (v === 'line') {
        expect(chosen.afterTransform, `${v}-${kind} line underline`).not.toBe(idle.afterTransform);
      } else {
        expect(chosen.outlineStyle, `${v}-${kind} chosen outline`).not.toBe('none');
        expect(chosen.outlineWidth, `${v}-${kind} chosen outline width`).toBeGreaterThanOrEqual(2);
        expect(idle.outlineStyle, `${v}-${kind} unselected has no outline`).toBe('none');
      }
    }
  }
});
