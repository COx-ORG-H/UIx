/* Cross-portfolio 2.85.0 wave (HAUSx HAR-3718, HAR-3761; PERSOx HAR-4186, HAR-4196, HAR-4236):
 * AsOf, SaveStatus (queued), Fieldset + FormGrid, TaskChecklist, NotificationCenter.
 * Verifies 360 x 640 and 200% zoom, keyboard order, 44 px targets, and zero serious/critical axe
 * violations in both light and dark themes. */
import { test, expect } from '@playwright/test';
import AxeBuilder from './axe.mjs';

const HARNESS = '/tests/cross-portfolio/harness.html';
const GATED = new Set(['serious', 'critical']);

async function open(page, testInfo, viewport) {
  if (viewport) await page.setViewportSize(viewport);
  await page.addInitScript((t) => {
    try { localStorage.setItem('uix-theme', t); } catch { /* private mode */ }
  }, testInfo.project.name);
  await page.goto(HARNESS, { waitUntil: 'networkidle' });
  await expect(page.locator('html')).toHaveAttribute('data-theme', testInfo.project.name);
  await expect(page.locator('#asof-fresh')).toBeVisible();
}

async function expectNoSeriousAxe(page) {
  const results = await new AxeBuilder({ page })
    .include('#root')
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    .analyze();
  expect(results.passes.length).toBeGreaterThan(0);
  const gated = results.violations.filter((v) => GATED.has(v.impact));
  expect(gated, gated.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`).join('\n')).toEqual([]);
}

test('desktop: zero serious axe violations closed and with NotificationCenter open, FormGrid 2 columns', async ({ page }, testInfo) => {
  await open(page, testInfo, { width: 1280, height: 900 });
  await expectNoSeriousAxe(page);

  // FormGrid puts fields 1 and 2 side-by-side at 1280 px while preserving DOM tab order.
  const b1 = await page.locator('#f-1').boundingBox();
  const b2 = await page.locator('#f-2').boundingBox();
  expect(Math.abs(b1.y - b2.y)).toBeLessThan(4);
  expect(b2.x).toBeGreaterThan(b1.x + b1.width);

  // TaskChecklist action buttons meet 44 px touch target height.
  const actionBox = await page.locator('#task-checklist .uix-task-checklist__action').first().boundingBox();
  expect(actionBox.height).toBeGreaterThanOrEqual(44);

  // NotificationCenter opens, navigates with ArrowDown, closes on Escape restoring focus.
  const bell = page.locator('#notif-center .uix-notif-center__trigger');
  await bell.click();
  await expect(page.locator('#notif-center [role="dialog"]')).toBeVisible();
  await expectNoSeriousAxe(page);

  const items = page.locator('#notif-center .uix-notif-center__item-control');
  await items.nth(0).focus();
  await page.keyboard.press('ArrowDown');
  await expect(items.nth(1)).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(page.locator('#notif-center [role="dialog"]')).toHaveCount(0);
  await expect(bell).toBeFocused();
});

test('360 x 640 and 200% zoom: FormGrid stacks in source order, no horizontal overflow, zero axe violations', async ({ page }, testInfo) => {
  await open(page, testInfo, { width: 360, height: 640 });
  const overflow360 = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow360).toBeLessThanOrEqual(0);

  // FormGrid stacks to 1 column below 640 px and preserves tab order.
  const b1 = await page.locator('#f-1').boundingBox();
  const b2 = await page.locator('#f-2').boundingBox();
  expect(b2.y).toBeGreaterThan(b1.y + b1.height);
  await page.locator('#f-1').focus();
  await page.keyboard.press('Tab');
  await expect(page.locator('#f-2')).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(page.locator('#f-3')).toBeFocused();

  await expectNoSeriousAxe(page);

  // 200% zoom (WCAG 1.4.4: 1280 px viewport zoomed 200% = 640 px CSS width) has zero overflow and clean axe.
  await page.setViewportSize({ width: 640, height: 640 });
  await page.evaluate(() => { document.documentElement.style.fontSize = '200%'; });
  const overflowZoom = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflowZoom).toBeLessThanOrEqual(0);
  await expectNoSeriousAxe(page);
});
