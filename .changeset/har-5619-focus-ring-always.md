---
"@tensor_1/tokens": minor
"@tensor_1/react": patch
---

Add the `data-focus-ring="always"` root switch on `<html>` (TENSOR HAR-5619).

- **Tokens (`styles/components/display-preferences.css`, shipped in `@tensor_1/tokens/bundle`):** `:root[data-focus-ring="always"] :is(:focus-visible, :focus:not([tabindex="-1"]))` draws a `2px solid var(--uix-ring)` outline (`outline-offset: 2px`) on every focused control in both light and dark themes, including after a pointer click, while leaving programmatic `tabindex="-1"` focus targets quiet.
- **Docs & tests:** Documented alongside the other root display-preference switches in `packages/tokens/docs/docs.js` (with an interactive specimen) and `packages/react/README.md`, covered by unit and Chromium light/dark Playwright tests.
