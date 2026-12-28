import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

/*
 * HAR-5819 — Card header wraps at 320 px (WCAG 1.4.10), matching .uix-card__footer.
 * Without flex-wrap: wrap on .uix-card__header, a trailing badge or button beside a card title
 * on a 320 px phone viewport squeezes the title down to ~28 px wide (1 letter per line).
 */

const card = readFileSync(new URL("../styles/components/card.css", import.meta.url), "utf8").replace(/\s+/g, " ");

const ruleBody = (source, selector) => {
  const esc = selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const m = source.match(new RegExp(`(?:^|[}{;] |\\*/ )${esc}\\s*\\{([^}]*)\\}`));
  return m ? m[1] : "";
};

test("Card: .uix-card__header wraps at 320 px so trailing actions do not crush the title", () => {
  const header = ruleBody(card, ".uix-card__header");
  assert.match(header, /display:\s*flex/);
  assert.match(header, /flex-wrap:\s*wrap/);
  const firstChild = ruleBody(card, ".uix-card__header > :first-child");
  assert.match(firstChild, /min-width:\s*min\(12rem,\s*100%\)/);
});
