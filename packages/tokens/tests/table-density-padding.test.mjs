import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

/*
 * A table's density is its rows' minimum height and the space around a taller cell. With the height
 * alone, a row of two or more lines was the same at every density and its text sat on the row lines
 * (TENSOR operator review 2026-12-24: the row-spacing control "does not work"). The rendered
 * heights are measured by tests/a11y/table-density.spec.mjs.
 */
const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8").replace(/\/\*[\s\S]*?\*\//g, " ").replace(/\s+/g, " ");
const table = read("styles/components/table.css");
const size = JSON.parse(readFileSync(new URL("../tokens/base/size.json", import.meta.url), "utf8")).uix ?? JSON.parse(readFileSync(new URL("../tokens/base/size.json", import.meta.url), "utf8"));
const px = (name) => parseFloat(size[name].$value);

test("a cell's block padding follows the density token, never zero", () => {
  assert.match(table, /\.uix-table td \{ padding: var\(--uix-row-pad\) var\(--uix-space-4\);/);
});

for (const density of ["compact", "standard", "comfortable"]) {
  test(`density "${density}" sets the row height and the row padding together`, () => {
    const rule = table.match(new RegExp(`\\[data-density="${density}"\\] td[^{]*\\{([^}]*)\\}`))?.[1] ?? "";
    assert.ok(rule.includes(`height: var(--uix-row-h-${density})`), "row height");
    assert.ok(rule.includes(`--uix-row-pad: var(--uix-row-pad-${density})`), "row padding");
  });
}

test("each step is roomier than the one before, and leaves a one-line row its height", () => {
  assert.ok(px("row-pad-compact") > 0);
  assert.ok(px("row-pad-compact") < px("row-pad-standard"));
  assert.ok(px("row-pad-standard") < px("row-pad-comfortable"));
  // 32 px holds one line, a status pill, an avatar and a small button; 1 px is the row line
  for (const d of ["compact", "standard", "comfortable"]) assert.ok(px(`row-h-${d}`) - 2 * px(`row-pad-${d}`) - 1 >= 32, d);
});

test("a pill of several lines keeps the corner of a one-line pill at every size and treatment, not a circle", () => {
  const css = read("styles/components/status-pill.css");
  const pill = css.match(/\.uix-pill \{([^}]*)\}/)?.[1] ?? "";
  assert.match(pill, /--_pill-py: var\(--uix-space-1\)/);
  assert.match(pill, /--_pill-bw: 0em/);
  assert.match(pill, /border-radius: min\(var\(--uix-radius-pill\), calc\(\.7em \+ var\(--_pill-py\) \+ var\(--_pill-bw\)\)\)/);
  assert.match(css, /\.uix-pill--sm \{[^}]*--_pill-py: 0em/);
  assert.match(css, /\.uix-pill--lg \{[^}]*--_pill-py: var\(--uix-space-2\)/);
  assert.match(css, /\.uix-pill--outline \{[^}]*--_pill-bw: calc\(var\(--uix-space-1\) \/ 4\)/);
});
