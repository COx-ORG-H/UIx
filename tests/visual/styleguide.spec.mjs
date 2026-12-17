/* Full-page visual snapshots of representative canonical docs routes in both themes.
 * The page set is the safety net the S7 tokenization migrated against: a wrong token
 * map changes rendering, and these goldens catch it. The showcase JS is deterministic
 * (no Math.random / Date / timers — checked), so full-page captures are stable once
 * animations are frozen (config: animations:'disabled') and webfonts have loaded.
 *
 * Theme = project (light | dark). All pages share a no-flash inline script that
 * reads localStorage['uix-theme'] (else OS pref) and sets [data-theme] before first
 * paint; we seed that key via addInitScript (runs before page scripts) so theming is
 * deterministic regardless of the runner's OS color scheme.
 */
import { test, expect } from '@playwright/test';

// The component showcase is intentionally a long full-page specimen. Rendering
// its lazy charts and encoding the complete Linux golden can exceed Playwright's
// 30-second per-test default on a cold container.
test.setTimeout(60_000);

const PAGES = [
  { name: 'docs-foundations', path: 'docs/explorer.html#examples-foundations' },
  { name: 'tables', path: 'tables.html' },
  { name: 'docs-workspace', path: 'docs/explorer.html#examples-workspace' },
  { name: 'docs-rule-builder-wide', path: 'docs/explorer.html#examples-rule-builder' },
  { name: 'docs-color-picker-narrow', path: 'docs/explorer.html#color-picker', viewport: { width: 390, height: 844 }, openColorPicker: true },
  { name: 'docs-tag-input-narrow', path: 'docs/explorer.html#tag-input', viewport: { width: 390, height: 844 } },
  { name: 'docs-file-upload-narrow', path: 'docs/explorer.html#file-upload', viewport: { width: 390, height: 844 } },
  // HAR-1573: the field must read as a plain label over the control, with no tag band. Captured as
  // the specimen's preview only, so prose changes on the reference page do not move this golden.
  { name: 'docs-filter-popover', path: 'docs/explorer.html#filter-popover', element: '.uix-docs__page .uix-filter-popover' },
  // HAR-1570: start/end circles, the band between them and today's ring.
  { name: 'docs-date-range-picker', path: 'docs/explorer.html#examples-date-range-picker', pickRangeEnd: '2026-09-12' },
  // Select draws its own list (HAR-1572): every state at desktop width and at 320 px.
  { name: 'docs-select', path: 'docs/explorer.html#select' },
  { name: 'docs-select-320', path: 'docs/explorer.html#select', viewport: { width: 320, height: 844 } },
  // HAR-1506: the calendar page is the React component's own markup (month, the consumer-owned
  // month and an empty week), with the timeline specimen below it.
  { name: 'docs-scheduling-calendar', path: 'docs/explorer.html#examples-scheduling-calendar' },
  // HAR-1509: the Week view of the same specimen is the time grid. Captured as that panel only.
  { name: 'docs-scheduling-calendar-week', path: 'docs/explorer.html#examples-scheduling-calendar', calendarView: 'week', element: '.uix-docs__page [data-calendar-panel="week"]' },
  // TENSOR HAR-5577 (UIx #372): a table that is the section's content runs flush (no frame of its own,
  // the header row on the section's rule); only the active sort draws its arrow at rest.
  { name: 'docs-report-flush-table', path: 'docs/explorer.html#examples-data-display', element: '[data-report-kit="flush"]' },
  // ...and an unsorted header with keyboard focus: the faint arrow and the header darkened as on hover.
  { name: 'docs-report-sort-focus', path: 'docs/explorer.html#examples-data-display', element: '[data-report-kit="flush"] thead', focus: '[data-report-kit="flush"] thead th:nth-child(2) button' },
];

for (const pg of PAGES) {
  test(pg.name, async ({ page }, testInfo) => {
    const theme = testInfo.project.name; // 'light' | 'dark'
    await page.addInitScript((t) => {
      try { localStorage.setItem('uix-theme', t); } catch { /* private mode */ }
    }, theme);

    if (pg.viewport) await page.setViewportSize(pg.viewport);
    await page.goto(pg.path, { waitUntil: 'networkidle' });
    // theme seeded correctly + webfonts resolved before we snapshot
    await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
    await page.evaluate(() => document.fonts.ready);

    // Charts initialize near the viewport to keep their renderer out of the critical
    // path. Exercise that real user path before the full-page capture so the lazy
    // optimization does not turn the existing chart goldens into empty containers.
    const firstChart = page.locator('[data-uix-chart]').first();
    if (await firstChart.count()) {
      await firstChart.scrollIntoViewIfNeeded();
      // ECharts is intentionally fetched only when the chart section nears the
      // viewport. Allow the pinned Linux container enough time to resolve the CDN
      // asset before treating the renderer as missing.
      await expect(firstChart.locator('svg')).toBeVisible({ timeout: 15_000 });
      await page.evaluate(() => window.scrollTo(0, 0));
    }

    // Capture the full ColorPicker surface rather than only its trigger on the
    // dedicated ColorPicker example route.
    if (pg.openColorPicker) {
      await page.locator('[data-color-trigger]').click();
      await expect(page.locator('[data-color-dialog]')).toBeVisible();
      await page.evaluate(() => window.scrollTo(0, 0));
    }

    // The date-range specimen starts with only a start date; pick an end so the band shows.
    if (pg.pickRangeEnd) {
      await page.locator(`[data-range-date="${pg.pickRangeEnd}"]`).click();
      await page.locator(`[data-range-date="${pg.pickRangeEnd}"]`).blur();
      await page.evaluate(() => window.scrollTo(0, 0));
    }

    // The calendar specimen starts on Month; its view switch shows the other pre-rendered views.
    if (pg.calendarView) {
      await page.locator(`.uix-docs__page [data-calendar-panel="month"] [data-calendar-view="${pg.calendarView}"]`).click();
      await expect(page.locator(`.uix-docs__page [data-calendar-panel="${pg.calendarView}"]`)).toBeVisible();
      await page.locator(`.uix-docs__page [data-calendar-panel="${pg.calendarView}"] [data-calendar-view="${pg.calendarView}"]`).blur();
      await page.evaluate(() => window.scrollTo(0, 0));
    }

    // a control with keyboard focus (a :focus-within or :focus-visible state in the golden)
    if (pg.focus) {
      await page.mouse.move(0, 0);
      await page.locator(pg.focus).focus();
    }

    if (pg.element) {
      await expect(page.locator(pg.element)).toHaveScreenshot(`${pg.name}.png`, { timeout: 20_000 });
      return;
    }

    await expect(page).toHaveScreenshot(`${pg.name}.png`, { fullPage: true, timeout: 20_000 });
  });
}
