---
"@tensor_1/tokens": minor
---

Add backwards-compatible modular layered CSS entrypoints (`tokens.css`, `core.css`, `rich-text.css`, `charts.css`, `kanban.css`, `scheduling.css`, `diff.css`, `tree.css`, `editorial.css`, `workspace.css`) alongside the existing combined `styles.css` (`./bundle`) and `components.css` (`./styles`) bundles. Wrap base element resets in `@layer uix-base`, update `sideEffects` to `["*.css", "**/*.css"]`, and enforce a hard Brotli ceiling on `core.css` in `size:css`.
