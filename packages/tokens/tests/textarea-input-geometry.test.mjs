import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";

/*
 * HAR-4955: products wrote <textarea className="uix-input">, which took the single-line input's
 * fixed height and zero block padding — a squashed one-line box with its placeholder against the
 * top edge. textarea.uix-input must carry the same geometry as .uix-textarea.
 */
const read = (file) => readFileSync(new URL(`../styles/components/${file}`, import.meta.url), "utf8");

function declarationsOf(css, selector) {
  const at = css.indexOf(`${selector} {`);
  assert.ok(at >= 0, `${selector} not found`);
  const body = css.slice(css.indexOf("{", at) + 1, css.indexOf("}", at));
  const out = {};
  for (const part of body.split(";")) {
    const i = part.indexOf(":");
    if (i > 0) out[part.slice(0, i).trim()] = part.slice(i + 1).trim();
  }
  return out;
}

test("a textarea wearing .uix-input grows with its rows and pads its text on every side", () => {
  const input = read("input.css");
  const textareaInput = declarationsOf(input, "textarea.uix-input");
  assert.equal(textareaInput.height, "auto", "the single-line height must not apply to a textarea");
  assert.ok(textareaInput.padding && !/^0\b/.test(textareaInput.padding), "block padding must not be zero");
});

test("textarea.uix-input matches the kit Textarea's floor, padding and leading", () => {
  const kit = declarationsOf(read("textarea.css"), ".uix-textarea");
  const textareaInput = declarationsOf(read("input.css"), "textarea.uix-input");
  assert.equal(textareaInput["min-height"], kit["min-height"]);
  assert.equal(textareaInput["line-height"], kit["line-height"]);
  const kitPad = kit.padding.split(/\s+/);
  assert.ok(kitPad.every((p) => p === textareaInput.padding), `padding ${textareaInput.padding} vs ${kit.padding}`);
});

test("a large textarea wearing .uix-input keeps the large side padding, like Textarea lg", () => {
  const kitLg = declarationsOf(read("textarea.css"), ".uix-textarea--lg");
  const lg = declarationsOf(read("input.css"), "textarea.uix-input--lg");
  assert.equal(lg.padding, kitLg.padding);
});
