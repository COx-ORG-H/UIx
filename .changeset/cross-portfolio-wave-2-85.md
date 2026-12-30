---
"@tensor_1/tokens": minor
"@tensor_1/react": minor
---

Cross-portfolio 2.85.0 wave primitives (HAUSx HAR-3718, HAR-3719, HAR-3760, HAR-3761; PERSOx HAR-3898, HAR-4186, HAR-4196, HAR-4236):

- **`SaveStatus` `queued` state (HAR-3761):** adds `'queued'` to `SaveStatusState`, `queuedCount`, `labels.queued` (default `'Saved on this device, not sent ({n})'`), and `data-tone="attention"` styled with `--uix-attention` / `--uix-attention-text` (never the success tone).
- **`AsOf` (HAR-3718):** new inline freshness primitive (`packages/react/src/components/AsOf.tsx`, `styles/components/as-of.css`) showing formatted date, `RelativeTime`, and an attention-toned stale `StatusPill` past `staleAfterDays`, with `UixLabelsProvider` `asOf` across all 6 locale packs.
- **`Fieldset` & `FormGrid` / `FormGrid.Item` (HAR-4236):** semantic `<fieldset>`/`<legend>` + optional description and responsive 2/3-column form grid that collapses to 1 column under 640 px while preserving source and tab order.
- **`TaskChecklist` (HAR-4186):** accessible checklist with consumer-owned status pills, overdue warning indicator, assignee, due date, evidence, read-only system rows, 44 px action buttons, and a polite live progress line, with `UixLabelsProvider` `taskChecklist` across all 6 locale packs.
- **`NotificationCenter` (HAR-4196):** bell trigger with host-owned unread badge (`99+` cap), non-modal panel, Escape focus restoration, Arrow/Home/End keyboard navigation, error/loading/empty states, and full-width phone layout under 480 px, with `UixLabelsProvider` `notificationCenter` across all 6 locale packs.
- **Verification & docs (HAR-3719, HAR-3760, HAR-3898):** added Playwright tests for `AppShell` at 360 px / 200% zoom and `QrCode` 25 mm print decode at 300 dpi, and synced `Docs/component-roadmap.md` against `packages/react/src/index.ts`.
