---
"@tensor_1/react": minor
---

Optimize client wire bytes across `@tensor_1/react`:
- Add zero-data `<ReactionPills>` and lazy-load `EmojiPicker` + `emojibase-data` in `<ReactionBar>` only when opened.
- Split `RichTextEditorFallback` into its own dependency-free module (~4.6 kB) and dynamically import `@tiptap/extension-emoji` (~503 kB) + `EmojiPicker` on demand in `RichTextEditor`.
- Migrate `@tensor_1/react/chart` from monolithic `echarts` to tree-shaken `echarts/core` with `registerChartExtensions`, and switch chart entry registrations to lazy init for strict `sideEffects: false` hygiene.
- Default `<Avatar>` `<img>` elements to `loading="lazy" decoding="async"` with intrinsic `width`/`height` dimensions.
- Expand subpath isolation tests and CI bundle-size budgets across core and all subpaths.
