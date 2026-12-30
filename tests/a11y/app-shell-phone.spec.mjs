/* HAR-3719 (HAUSx S44b): verify AppShell layout="viewport" with phoneNav="drawer" at 360 x 640
 * and at 200% zoom — drawer opens via the navigation button, every navigation link is reachable
 * by keyboard, nothing scrolls sideways, and axe reports zero serious or critical violations. */
import { test, expect } from '@playwright/test';
import AxeBuilder from './axe.mjs';

const HARNESS = '/tests/staff-shell/harness.html?view=nav';
const GATED = new Set(['serious', 'critical']);

async function open(page, testInfo, viewport) {
  await page.setViewportSize(viewport);
  await page.addInitScript((t) => {
    try { localStorage.setItem('uix-theme', t); } catch { /* private mode */ }
  }, testInfo.project.name);
  await page.goto(HARNESS, { waitUntil: 'networkidle' });
  await expect(page.locator('html')).toHaveAttribute('data-theme', testInfo.project.name);
}

test('at 360 x 640 the navigation button opens the drawer and every link is reachable by keyboard', async ({ page }, testInfo) => {
  await open(page, testInfo, { width: 360, height: 640 });
  const trigger = page.getByRole('button', { name: 'Otvori navigaciju' });
  await expect(trigger).toBeVisible();
  await trigger.click();

  const dialog = page.getByRole('dialog', { name: 'Navigacija' });
  await expect(dialog).toBeVisible();

  const expectedLinks = ['Pregled', 'Katalog', 'Članovi'];
  const reached = new Set();
  for (let i = 0; i < 20 && reached.size < expectedLinks.length; i += 1) {
    await page.keyboard.press('Tab');
    const text = await page.evaluate(() => document.activeElement?.textContent?.trim() ?? '');
    if (expectedLinks.includes(text)) reached.add(text);
  }
  expect([...reached].sort()).toEqual([...expectedLinks].sort());

  await page.keyboard.press('Escape');
  await expect(dialog).not.toBeVisible();
});

test('at 360 x 640 and at 200% zoom documentElement.scrollWidth <= clientWidth with zero serious axe violations', async ({ page }, testInfo) => {
  await open(page, testInfo, { width: 360, height: 640 });
  const overflow360 = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow360).toBeLessThanOrEqual(0);

  const axe360 = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    .analyze();
  const gated360 = axe360.violations.filter((v) => GATED.has(v.impact));
  expect(gated360, gated360.map((v) => v.id).join(', ')).toEqual([]);

  // 200% zoom (WCAG 1.4.4 / 1.4.10): 640 px viewport at 200% root text size.
  await page.setViewportSize({ width: 640, height: 640 });
  await page.evaluate(() => { document.documentElement.style.fontSize = '200%'; });
  const overflow200 = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow200).toBeLessThanOrEqual(0);

  const axe200 = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    .analyze();
  const gated200 = axe200.violations.filter((v) => GATED.has(v.impact));
  expect(gated200, gated200.map((v) => v.id).join(', ')).toEqual([]);
});
