/* HAR-3760 (HAUSx S63d): confirm the existing QrCode symbol printed at 25 mm (295 px at 300 dpi)
 * decodes cleanly with jsQR for a 30-character URL at error-correction level M. */
import { test, expect } from '@playwright/test';
import { createRequire } from 'node:module';

const HARNESS = '/tests/cross-portfolio/harness.html?case=qr-print';
const URL_30 = 'https://hausx.ba/n/abc12345678';
const JSQR = createRequire(import.meta.url).resolve('jsqr');

// 25 mm at 96 CSS px/in is ~94.5 px; 300 dpi / 96 dpi = 3.125 -> 25 mm = 295.3 px.
test.use({ deviceScaleFactor: 300 / 96 });

test('a 30-character URL at level M printed at size 25mm decodes', async ({ page }, testInfo) => {
  expect(URL_30.length).toBe(30);
  await page.addInitScript((t) => {
    try { localStorage.setItem('uix-theme', t); } catch { /* private mode */ }
  }, testInfo.project.name);
  await page.goto(HARNESS, { waitUntil: 'networkidle' });
  await page.emulateMedia({ media: 'print' });
  await expect(page.locator('#qr-25mm')).toBeVisible();
  await page.addScriptTag({ path: JSQR });

  const png = await page.locator('#qr-25mm').screenshot({ animations: 'disabled' });
  const decoded = await page.evaluate(async (data) => {
    const image = new Image();
    image.src = `data:image/png;base64,${data}`;
    await image.decode();
    const canvas = document.createElement('canvas');
    canvas.width = image.naturalWidth;
    canvas.height = image.naturalHeight;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(image, 0, 0);
    const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height);
    return {
      width: canvas.width,
      height: canvas.height,
      data: window.jsQR(pixels.data, pixels.width, pixels.height, { inversionAttempts: 'dontInvert' })?.data ?? null,
    };
  }, png.toString('base64'));

  expect(decoded.width).toBeGreaterThanOrEqual(290);
  expect(decoded.width).toBeLessThanOrEqual(300);
  expect(decoded.data).toBe(URL_30);
});
