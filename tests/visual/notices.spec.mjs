/* Visual goldens for the notices (TENSOR HAR-5541): Alert, Note, ErrorSummary and ConflictNotice in
 * every tone, wide and at 320 px, in both themes. The picture comparison forgives a pale tint (its
 * per-pixel threshold), so the paint of every box and part is measured first. Rendered from tests/notices/harness.tsx (bundled in globalSetup). Goldens are Linux-only,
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
    const painted = await page.evaluate(() => {
      const probe = document.createElement('i');
      probe.style.background = 'var(--uix-surface)';
      document.body.append(probe);
      const neutral = new Set(['rgba(0, 0, 0, 0)', getComputedStyle(probe).backgroundColor]);
      probe.remove();
      const parts = [...document.querySelectorAll('[class*="uix-alert"], [class*="uix-note"], [class*="uix-validation-summary"], [class*="uix-conflict-notice"]')];
      return {
        count: parts.length,
        tinted: parts.map((el) => [el.className, getComputedStyle(el).backgroundColor]).filter(([, colour]) => !neutral.has(colour)),
      };
    });
    expect(painted.count).toBeGreaterThan(30);
    expect(painted.tinted, 'a notice paints its box or a part of it').toEqual([]);
    await expect(page.locator('#root')).toHaveScreenshot(`${name}.png`);
  });
}
