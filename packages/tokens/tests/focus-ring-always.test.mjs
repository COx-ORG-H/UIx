/* HAR-5619 — root switch `data-focus-ring="always"`:
 * UIx styles `:root[data-focus-ring="always"]` so every focused control shows a
 * 2 px `--uix-ring` outline after a pointer click as well as keyboard focus, in
 * both themes, while leaving programmatic `tabindex="-1"` targets alone. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const PKG = join(dirname(fileURLToPath(import.meta.url)), '..');

test('display-preferences.css styles :root[data-focus-ring="always"] with --uix-ring and excludes tabindex=-1', () => {
  const css = readFileSync(join(PKG, 'styles/components/display-preferences.css'), 'utf8');
  assert.match(
    css,
    /:root\[data-focus-ring="always"\]\s*:is\(:focus-visible,\s*:focus:not\(\[tabindex="-1"\]\)\)/,
  );
  assert.match(css, /outline:\s*2px\s+solid\s+var\(--uix-ring\)/);
  assert.match(css, /outline-offset:\s*2px/);
});

test('the built CSS bundle ships the [data-focus-ring=always] focus-ring rule', () => {
  const bundle = readFileSync(join(PKG, 'build/css/styles.css'), 'utf8').replace(/"/g, '');
  assert.ok(
    bundle.includes('[data-focus-ring=always]'),
    'built bundle must include [data-focus-ring=always]',
  );
  assert.match(bundle, /\[data-focus-ring=always\][^}]*outline:2px solid var\(--uix-ring\)/);
});
