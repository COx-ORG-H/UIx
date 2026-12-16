import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { contrast, evaluate, over, scopeFor } from "./css-color.mjs";

/*
 * The quiet sidebar (data-sidebar-look="quiet", UIx 2.80): its text and icons on its own surface
 * (--uix-bg-chrome) and on its two row fills, in both themes. The mixes are read from sidebar.css,
 * so a changed percentage is measured here, not a copy of it.
 */
const css = readFileSync(new URL("../styles/components/sidebar.css", import.meta.url), "utf8");
const local = (name) => {
  const found = css.match(new RegExp(`--uix-nav-${name}: ([^;]+);`));
  assert.ok(found, `--uix-nav-${name} is declared in sidebar.css`);
  return found[1];
};

for (const [mode, dark] of [["light", false], ["dark", true]]) {
  const scope = scopeFor([], dark);
  const chrome = evaluate("var(--uix-bg-chrome)", scope);
  const hover = over(evaluate(local("hover"), scope), chrome);
  const selected = over(evaluate("var(--uix-nav-selected-bg)", scope), chrome);
  const on = (value, back) => contrast(over(evaluate(value, scope), back), back);
  const least = (value, back, floor, what) => assert.ok(on(value, back) >= floor, `${mode}: ${what} is ${on(value, back).toFixed(2)}:1, needs ${floor}`);

  test(`${mode}: rows, headings and badges are AA on the chrome, the hover and the selected fill`, () => {
    least(local("text"), chrome, 4.5, "row text");
    least("var(--uix-text)", hover, 4.5, "hovered row text");
    least("var(--uix-text)", selected, 4.5, "selected row text");
    for (const [back, where] of [[chrome, "chrome"], [hover, "hover"], [selected, "selected"]]) least("var(--uix-text-hushed)", back, 4.5, `heading or badge on ${where}`);
    least(local("icon"), chrome, 3, "row icon");
    least("var(--uix-accent-fg)", evaluate("var(--uix-accent)", scope), 4.5, "toolbar count");
  });

  test(`${mode}: the selected fill is told apart from a hovered row by eye`, () => {
    // The only mark of the selected row, so it has to read. The floor sits just under the fill the
    // operator approved in pictures (light measures 21); 8 levels apart read as nothing before.
    const distance = Math.hypot(...[0, 1, 2].map((i) => selected[i] - hover[i])) * 255;
    assert.ok(distance >= 20, `${mode}: selected and hover are ${distance.toFixed(1)} apart`);
  });
}
