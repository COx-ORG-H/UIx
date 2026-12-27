---
"@tensor_1/tokens": patch
"@tensor_1/react": patch
---

Card header & ChartPanels narrow-viewport fixes (TENSOR HAR-5819).

- **Card header wraps at 320 px (WCAG 1.4.10):** `.uix-card__header` adds `flex-wrap: wrap` and `.uix-card__header > :first-child` adds `min-width: min(12rem, 100%)`, matching `.uix-card__footer`, so a long trailing badge or action wraps onto its own line instead of squeezing the card title into a single-letter column.
- **ChartPanels title width bounds to narrow containers:** `chartPanelsModel` accepts an optional `containerWidth` (measured by `ChartCore` on mount and resize when `< 328 px`) and clamps `nameTextStyle.width` to `Math.max(80, Math.min(320, Math.floor(containerWidth - 8)))`, so sub-panel titles truncate cleanly with an ellipsis inside the SVG instead of clipping mid-glyph at 320 px.
