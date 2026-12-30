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

  // FormGrid puts fields 1 and 2 side-by-side at 1280 px while preserving DOM tab order,
  // and clamps span={3} inside columns={2} to the 2-column track width (no implicit 3rd track).
  const b1 = await page.locator('#f-1').boundingBox();
  const b2 = await page.locator('#f-2').boundingBox();
  const b3 = await page.locator('#f-3').boundingBox();
  const b4 = await page.locator('#f-4').boundingBox();
  expect(Math.abs(b1.y - b2.y)).toBeLessThan(4);
  expect(b2.x).toBeGreaterThan(b1.x + b1.width);
  expect(Math.abs(b4.width - b3.width)).toBeLessThan(2);

  // TaskChecklist action buttons meet 44 px touch target height.
  const actionBox = await page.locator('#task-checklist .uix-task-checklist__action').first().boundingBox();
  expect(actionBox.height).toBeGreaterThanOrEqual(44);

  // NotificationCenter opens inside the viewport, takes initial focus, navigates with ArrowDown,
  // ignores Escape on an unrelated outside button, and closes on Escape restoring focus.
  const bell = page.locator('#notif-center .uix-notif-center__trigger');
  await bell.click();
  const dialog = page.locator('#notif-center [role="dialog"]');
  await expect(dialog).toBeVisible();
  await expect(dialog).toBeFocused();
  const panelBox = await dialog.boundingBox();
  expect(panelBox.x, 'panel must not open off the left edge').toBeGreaterThanOrEqual(0);
  expect(panelBox.x + panelBox.width, 'panel must not open off the right edge').toBeLessThanOrEqual(1280);
  expect(panelBox.y, 'panel must not open off the top edge').toBeGreaterThanOrEqual(0);
  await expectNoSeriousAxe(page);

  const outsideBtn = page.locator('#notif-toggle-error');
  await outsideBtn.focus();
  await page.keyboard.press('Escape');
  await expect(dialog).toBeVisible();
  await expect(outsideBtn).toBeFocused();

  const items = page.locator('#notif-center .uix-notif-center__item-control');
  await items.nth(0).focus();
  await page.keyboard.press('ArrowDown');
  await expect(items.nth(1)).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
  await expect(bell).toBeFocused();

  // Error -> Retry unmounts the focused Retry button; focus returns to dialog so Escape still closes.
  await outsideBtn.click();
  await bell.click();
  const retryBtn = page.locator('#notif-center .uix-notif-center__retry');
  await expect(retryBtn).toBeVisible();
  await retryBtn.focus();
  await page.keyboard.press('Enter');
  await expect(retryBtn).toHaveCount(0);
  await expect(dialog).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
  await expect(bell).toBeFocused();
});

test('360 x 640 and 200% zoom: FormGrid stacks in source order, no horizontal overflow or clipping, zero axe violations', async ({ page }, testInfo) => {
  await open(page, testInfo, { width: 360, height: 640 });
  const overflow360 = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow360).toBeLessThanOrEqual(0);

  // TaskChecklist must not clip long evidence metadata inside its overflow:hidden list at 360 px.
  const checklistClip = await page.evaluate(() => {
    const list = document.querySelector('#task-checklist .uix-task-checklist__list');
    const rows = [...document.querySelectorAll('#task-checklist .uix-task-checklist__row')];
    return {
      listOverflow: list ? list.scrollWidth - list.clientWidth : 0,
      maxRowOverflow: Math.max(0, ...rows.map((r) => r.scrollWidth - r.clientWidth)),
    };
  });
  expect(checklistClip.listOverflow).toBeLessThanOrEqual(1);
  expect(checklistClip.maxRowOverflow).toBeLessThanOrEqual(1);

  // NotificationCenter uses full-width phone layout inside viewport at 360 px.
  const bell = page.locator('#notif-center .uix-notif-center__trigger');
  await bell.click();
  const dialog = page.locator('#notif-center [role="dialog"]');
  await expect(dialog).toBeVisible();
  const phoneBox = await dialog.boundingBox();
  expect(phoneBox.x).toBeGreaterThanOrEqual(0);
  expect(phoneBox.x + phoneBox.width).toBeLessThanOrEqual(360.5);
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);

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

  // 200% zoom (WCAG 1.4.4: 1280 px viewport zoomed 200% = 640 px CSS width) keeps panel inside viewport and zero overflow.
  await page.setViewportSize({ width: 640, height: 640 });
  await page.evaluate(() => { document.documentElement.style.fontSize = '200%'; });
  const overflowZoom = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflowZoom).toBeLessThanOrEqual(0);
  await bell.click();
  await expect(dialog).toBeVisible();
  const zoomBox = await dialog.boundingBox();
  expect(zoomBox.x, 'panel stays inside viewport at 200% zoom').toBeGreaterThanOrEqual(0);
  expect(zoomBox.x + zoomBox.width, 'panel right edge stays inside viewport at 200% zoom').toBeLessThanOrEqual(640.5);
  await page.keyboard.press('Escape');
  await expectNoSeriousAxe(page);
});
