import assert from "node:assert/strict";
import test from "node:test";
import { contrast, evaluate, over, scopeFor } from "./css-color.mjs";

/*
 * Area orientation palette (UIx 2.79) — six fixed place-marking slots (`--uix-area-1..6`),
 * completely decoupled from `--uix-chart-1..8` and independent of `--uix-brand`:
 *   - Contrast: >= 4.5:1 on --uix-bg-subtle, --uix-surface, --uix-bg-app, and over its own -bg tint.
 *   - Separation: adjacent pairs >= 10 OKLab dE normal vision, >= 8 under protanopia & deuteranopia.
 *   - Status reservation: stays clear of --uix-danger, --uix-danger-solid, --uix-warning,
 *     --uix-attention, and --uix-success so place marks never impersonate status or urgency.
 */

const MACHADO = {
  protan: [[0.152286, 1.052583, -0.204868], [0.114503, 0.786281, 0.099216], [-0.003882, -0.048116, 1.051998]],
  deutan: [[0.367322, 0.860646, -0.227968], [0.280085, 0.672501, 0.047413], [-0.01182, 0.04294, 0.968881]],
};
const linear = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const encode = (c) => (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055);
function simulate(rgb, kind) {
  const lin = rgb.slice(0, 3).map(linear);
  const M = MACHADO[kind];
  return M.map((row) => encode(Math.max(0, Math.min(1, row[0] * lin[0] + row[1] * lin[1] + row[2] * lin[2])))).concat(1);
}
function lab(rgb) {
  const [r, g, b] = rgb.slice(0, 3).map(linear);
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ];
}
const dE = (a, b) => {
  const [x, y] = [lab(a), lab(b)];
  return 100 * Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]);
};

const MODES = {
  light: { scope: scopeFor([], false) },
  dark: { scope: scopeFor([], true) },
};

for (const [mode, { scope }] of Object.entries(MODES)) {
  const slots = [1, 2, 3, 4, 5, 6].map((i) => ({
    slot: i,
    color: evaluate(`var(--uix-area-${i})`, scope),
    bg: evaluate(`var(--uix-area-${i}-bg)`, scope),
  }));
  const subtle = evaluate("var(--uix-bg-subtle)", scope);
  const surface = evaluate("var(--uix-surface)", scope);
  const app = evaluate("var(--uix-bg-app)", scope);

  test(`${mode}: every --uix-area-1..6 clears 4.5:1 on subtle, surface, app, and its own tile tint`, () => {
    for (const { slot, color, bg } of slots) {
      assert.ok(contrast(color, subtle) >= 4.5, `area-${slot} on bg-subtle: ${contrast(color, subtle).toFixed(2)}`);
      assert.ok(contrast(color, surface) >= 4.5, `area-${slot} on surface: ${contrast(color, surface).toFixed(2)}`);
      assert.ok(contrast(color, app) >= 4.5, `area-${slot} on bg-app: ${contrast(color, app).toFixed(2)}`);
      const onTileSurface = over(bg, surface);
      assert.ok(
        contrast(color, onTileSurface) >= 4.5,
        `area-${slot} on area-${slot}-bg over surface: ${contrast(color, onTileSurface).toFixed(2)}`,
      );
    }
  });

  test(`${mode}: adjacent area slots stay distinguishable in normal vision (dE >= 10) and CVD (dE >= 8)`, () => {
    for (let i = 0; i < slots.length - 1; i++) {
      const a = slots[i].color;
      const b = slots[i + 1].color;
      assert.ok(dE(a, b) >= 10, `area-${i + 1}/area-${i + 2} normal dE ${dE(a, b).toFixed(1)}`);
      for (const kind of ["protan", "deutan"]) {
        const d = dE(simulate(a, kind), simulate(b, kind));
        assert.ok(d >= 8, `area-${i + 1}/area-${i + 2} ${kind} dE ${d.toFixed(1)}`);
      }
    }
  });

  test(`${mode}: no area slot collides with reserved danger, warning, attention, or success tones`, () => {
    const reserved = [
      ["danger", evaluate("var(--uix-danger)", scope), 10],
      ["danger-solid", evaluate("var(--uix-danger-solid)", scope), 10],
      ["warning", evaluate("var(--uix-warning)", scope), 9.5],
      ["attention", evaluate("var(--uix-attention)", scope), 10],
      ["success", evaluate("var(--uix-success)", scope), 6.5],
    ];
    for (const { slot, color } of slots) {
      for (const [name, target, floor] of reserved) {
        const dist = dE(color, target);
        assert.ok(dist >= floor, `area-${slot} too close to --uix-${name}: dE ${dist.toFixed(1)} < ${floor}`);
      }
    }
  });
}
