/* Visual goldens for the notices (TENSOR HAR-5541): Alert, Note, ErrorSummary and ConflictNotice in
 * every tone, wide and at 320 px, in both themes. A tinted box would move far more than 1 % of the
 * pixels. Rendered from tests/notices/harness.tsx (bundled in globalSetup). Goldens are Linux-only,
 * see playwright.config.mjs. */
import { test, expect } from '@playwright/test';

const HARNESS = '/tests/notices/harness.html';

for (const [name, width] of [['notices', 960], ['notices-320', 320]]) {
  test(name, async ({ page }, testInfo) => {
    await page.setViewportSize({ width, height: 900 });
    const theme = testInfo.project.name;
    await page.addInitScript((t) => {
      try { localStorage.setItem('uix-theme', t); } catch { /* private mode */ }
    }, theme);
    await page.goto(HARNESS, { waitUntil: 'networkidle' });
    await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
    await page.evaluate(() => document.fonts.ready);
    await page.mouse.move(0, 0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);
    await expect(page.locator('#root')).toHaveScreenshot(`${name}.png`);
  });
}
