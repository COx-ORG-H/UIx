/* The quiet sidebar look (2.80) in Chromium, light and dark, German labels, 240 px and the rail.
 * Harness: tests/staff-shell/harness.tsx (?view=quiet, quiet-rail).
 *   - the selected row has one mark: a flat fill, as wide as every other row;
 *   - a favourite's options menu is whole and on top, also near the foot of the sidebar;
 *   - section headings stay in view, and keyboard focus is never under one;
 *   - the toolbar count leaves the bell visible; icons sit on their label's middle;
 *   - the account menu says who is signed in, with nothing cut off;
 *   - axe is clean in each state. */
import { test, expect } from '@playwright/test';
import AxeBuilder from './axe.mjs';
import { settleOverlay } from './settle.mjs';

async function open(page, theme, view = 'quiet', viewport = { width: 900, height: 620 }) {
  await page.setViewportSize(viewport);
  await page.addInitScript((t) => { try { localStorage.setItem('uix-theme', t); } catch { /* private */ } }, theme);
  await page.goto(`/tests/staff-shell/harness.html?view=${view}`, { waitUntil: 'networkidle' });
  await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
  await expect(page.locator('#chrome')).toBeVisible();
}
const axe = async (page) => {
  const { violations } = await new AxeBuilder({ page }).include('#chrome').withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
  return violations.filter((v) => ['serious', 'critical'].includes(v.impact)).map((v) => `${v.id}: ${v.nodes[0]?.target}`);
};
const shoot = (page, info, name) => (process.env.UIX_SHOTS ? page.screenshot({ path: `${process.env.UIX_SHOTS}/${info.project.name}-${name}.png`, clip: { x: 0, y: 0, width: 520, height: 620 } }) : undefined);

test('the selected row is one flat fill, as wide as every other row', async ({ page }, info) => {
  await open(page, info.project.name);
  const row = page.locator('#sidebar [aria-current="page"]');
  await expect(row).toHaveCount(1);
  const seen = await row.evaluate((el) => {
    const s = getComputedStyle(el);
    const other = document.querySelector('#sidebar .uix-navgroup .uix-navitem[href="#kalender"]').getBoundingClientRect();
    const probe = document.createElement('i');
    probe.style.background = 'var(--uix-nav-selected-bg)';
    el.append(probe);
    const fill = getComputedStyle(probe).backgroundColor;
    probe.remove();
    const own = el.getBoundingClientRect();
    return { same: s.backgroundColor === fill, shadow: s.boxShadow, border: s.borderTopWidth, before: getComputedStyle(el, '::before').content, dw: own.width - other.width, dx: own.left - other.left };
  });
  expect(seen).toEqual({ same: true, shadow: 'none', border: '0px', before: 'none', dw: 0, dx: 0 });
  await shoot(page, info, 'rest');
  expect(await axe(page)).toEqual([]);
});

test('a favourite\'s options menu is whole and on top', async ({ page }, info) => {
  // a low window puts the last favourite near the foot
  await open(page, info.project.name, 'quiet', { width: 900, height: 300 });
  const trigger = page.getByRole('button', { name: /^Optionen für Berechtigungskonzept/ });
  await trigger.focus();
  await trigger.click();
  const menu = page.getByRole('menu', { name: /^Optionen für/ });
  await expect(menu).toBeVisible();
  await settleOverlay(menu);
  const items = await menu.getByRole('menuitem').evaluateAll((rows) => rows.map((el) => {
    const r = el.getBoundingClientRect();
    const onTop = [[r.left + 4, r.top + r.height / 2], [r.right - 4, r.top + r.height / 2]].every(([x, y]) => el.contains(document.elementFromPoint(x, y)));
    return onTop && r.top >= 0 && r.bottom <= innerHeight && r.left >= 0 && r.right <= innerWidth;
  }));
  expect(items).toEqual([true, true]);
  await page.keyboard.press('Escape');
  await expect(trigger).toBeFocused();
});

test('headings stay in view and focus is never under one', async ({ page }, info) => {
  await open(page, info.project.name);
  await page.locator('[href="#g17"]').focus();
  for (let i = 0; i < 14; i += 1) {
    await page.keyboard.press('Shift+Tab');
    const clear = await page.evaluate(() => {
      const r = document.activeElement.getBoundingClientRect();
      return document.activeElement.contains(document.elementFromPoint(r.left + 20, r.top + 3));
    });
    expect(clear, `focus step ${i + 1}`).toBe(true);
  }
  await page.locator('#sidebar').evaluate((el) => { el.scrollTop = 420; });
  const gap = await page.evaluate(() => [...document.querySelectorAll('#sidebar .uix-navgroup__trigger')].at(-1).getBoundingClientRect().top - document.querySelector('#sidebar').getBoundingClientRect().top);
  expect(Math.abs(gap)).toBeLessThanOrEqual(1);
  // the fade at the top would wash over the pinned heading
  expect(await page.locator('#sidebar').evaluate((el) => getComputedStyle(el).getPropertyValue('--uix-edge-start'))).toBe('0px');
  await shoot(page, info, 'scrolled');
});

for (const view of ['quiet', 'quiet-rail']) {
  test(`${view}: the count leaves the bell visible, and icons sit on the middle`, async ({ page }, info) => {
    await open(page, info.project.name, view);
    const seen = await page.evaluate(() => {
      const box = (el) => el.getBoundingClientRect();
      const bell = box(document.querySelector('#bell svg'));
      const count = box(document.querySelector('#bell .uix-sidebar__toolbar-badge'));
      const over = Math.max(0, Math.min(bell.right, count.right) - Math.max(bell.left, count.left)) * Math.max(0, Math.min(bell.bottom, count.bottom) - Math.max(bell.top, count.top));
      const row = document.querySelector('#sidebar [aria-current="page"]');
      const iconRow = row.querySelector('svg') ? row : document.querySelector('#sidebar .uix-navgroup .uix-navitem[href="#stoerungen"]');
      const r = box(iconRow); const i = box(iconRow.querySelector('svg'));
      return { covered: over / (bell.width * bell.height), off: Math.abs((r.top + r.height / 2) - (i.top + i.height / 2)) };
    });
    expect(seen.covered).toBeLessThan(0.4);
    expect(seen.off).toBeLessThanOrEqual(1);
  });

  test(`${view}: the account menu names the person in full and marks the open page`, async ({ page }, info) => {
    await open(page, info.project.name, view);
    const trigger = page.getByRole('button', { name: 'Maximiliane Schwarzenberger-Hohenfels' });
    await trigger.click();
    const menu = page.getByRole('menu', { name: 'Konto' });
    await settleOverlay(menu);
    await expect(menu).toHaveAccessibleDescription(/Hohenfels.*@example\.org/);
    expect(await menu.evaluate((el) => { const r = el.getBoundingClientRect(); return el.scrollWidth <= el.clientWidth && r.top >= 0 && r.bottom <= innerHeight; })).toBe(true);
    await shoot(page, info, `${view}-account`);
    expect(await axe(page)).toEqual([]);
    await page.getByRole('menuitem', { name: 'Einstellungen öffnen' }).click();
    await expect(trigger).toBeFocused();
    await expect(trigger).toHaveAttribute('aria-current', 'true');
    await trigger.click();
    await expect(menu.locator('[aria-current="page"]')).toHaveText('Einstellungen');
    await settleOverlay(menu);
    await shoot(page, info, `${view}-account-current`);
    expect(await axe(page)).toEqual([]);
  });
}
