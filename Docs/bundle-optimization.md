# UIx Bundle Optimization & Downstream Migration Guide

This document records the before/after client wire byte measurements across every `@tensor_1/tokens` CSS export and `@tensor_1/react` JS entrypoint, along with migration steps for downstream Next.js App Router applications (such as TENSOR).

Measurements use pinned compression settings for deterministic diffs:
- **CSS:** `esbuild` minified output, `gzip` level 9, `brotli` quality 11 (text mode) via `npm run test:size:css`.
- **JS:** `esbuild` browser ESM bundle (`minify: true`, `NODE_ENV=production`), `gzip` level 9, `brotli` quality 11 (text mode) via `npm run test:size`.

---

## 1. Before / After Byte Tables

### `@tensor_1/tokens` CSS Exports

| Export | Before (raw / gzip / Brotli) | After (raw / gzip / Brotli) | Notes |
|---|---:|---:|---|
| `./bundle` (`./styles.css`) | 553,466 B / 79,419 B / 61,834 B | 553,475 B / 79,421 B / 61,856 B | Unchanged full bundle (backwards-compatible) |
| `./styles` (`components.css`) | 533,115 B / 75,191 B / 58,596 B | 533,124 B / 75,195 B / 58,630 B | Unchanged component-only full bundle |
| `./css` (`./tokens.css`) | 21,071 B / 4,093 B / 3,392 B | 21,071 B / 4,093 B / 3,392 B | Design tokens only (`@layer uix.tokens`) |
| **`./core` (`./core.css`)** | *(required full `styles.css`: 553.5 KB / 79.4 KB / 61.8 KB)* | **253,100 B / 37,213 B / 30,083 B** | **−50.5% raw / −48.0% gzip / −45.9% Brotli** (`tokens.css` + `core.css` vs `styles.css`); hard CI budget ≤ 34 KB Brotli |
| `./rich-text` (`./rich-text.css`) | *(new)* | 34,343 B / 5,796 B / 5,237 B | RichTextEditor, Prose, Reactions, Comments, Media, Lightbox, Attachment |
| `./charts` (`./charts.css`) | *(new)* | 65,626 B / 10,288 B / 9,036 B | Chart, ChartCard, InsightCard, DashboardGrid/Canvas, Graphs, Flows |
| `./kanban` (`./kanban.css`) | *(new)* | 6,206 B / 1,501 B / 1,297 B | Kanban, Drag, SortableList |
| `./scheduling` (`./scheduling.css`) | *(new)* | 85,706 B / 11,718 B / 9,800 B | SchedulingCalendar, SchedulingTimeline, Calendar, DatePicker, SLA |
| `./diff` (`./diff.css`) | *(new)* | 12,188 B / 2,326 B / 2,027 B | DiffViewer, TextDiff, MatchReview |
| `./tree` (`./tree.css`) | *(new)* | 6,549 B / 1,442 B / 1,246 B | Tree, RuleBuilder, BuilderCanvas |
| `./editorial` (`./editorial.css`) | *(new)* | 60,438 B / 9,844 B / 8,758 B | EditorialHome, BrandProfiles, PrintLayout, QR, FileKit, AI, Ops feeds |
| `./workspace` (`./workspace.css`) | *(new)* | 11,933 B / 2,248 B / 1,990 B | DataWorkspace full-screen workspace chrome |

### `@tensor_1/react` JS Entrypoints

| Entrypoint / Probe | Before (min / gzip / Brotli) | After (min / gzip / Brotli) | Delta (Brotli) |
|---|---:|---:|---:|
| `.` (`main (everything)`, peers ext) | 839.76 kB / 277.22 kB / 230.15 kB | 839.94 kB / 277.32 kB / 229.90 kB | −0.1% (unchanged) |
| `.` → `Button` only | 23.29 kB / 8.58 kB / 7.72 kB | 23.29 kB / 8.58 kB / 7.72 kB | 0% |
| `.` → `Avatar` only | 0.85 kB / 0.52 kB / 0.44 kB | 1.02 kB / 0.61 kB / 0.54 kB | +100 B (`loading="lazy" decoding="async"` + `width`/`height`) |
| **`./chart` (with ECharts)** | **1,064.25 kB / 354.10 kB / 287.86 kB** | **641.66 kB / 216.11 kB / 181.87 kB** | **−36.8% (−422.6 kB min / −138.0 kB gzip)** |
| `./chart/preset` (with ECharts) | 568.63 kB / 193.57 kB / 163.74 kB | 568.66 kB / 193.59 kB / 163.71 kB | ~0% (lazy `echarts.use`) |
| `./chart/analytic` (with ECharts) | 631.01 kB / 212.62 kB / 179.09 kB | 631.00 kB / 212.61 kB / 179.29 kB | ~0% (lazy `echarts.use`) |
| **`./emoji` → `ReactionPills` only** | *(required `ReactionBar`: 35.39 kB + 1,074 kB async)* | **18.61 kB / 7.42 kB / 6.67 kB (0 async chunks)** | **−46.3% initial, 0 B emoji dataset** |
| **`./emoji` → `ReactionBar` (initial)** | **35.39 kB / 13.94 kB / 12.43 kB** | **22.49 kB / 9.06 kB / 8.05 kB** | **−35.2% initial; `EmojiPicker` + `emojibase-data` lazy on click** |
| **`./rich-text` → `RichTextEditorFallback` only** | **902.35 kB / 190.42 kB / 160.05 kB** | **4.58 kB / 2.11 kB / 1.85 kB** | **−98.8% (−897.8 kB min / −188.3 kB gzip)** |
| **`./rich-text` (initial, Tiptap bundled)** | **1,130.91 kB / 268.49 kB / 223.17 kB** | **607.75 kB / 195.61 kB / 166.52 kB** | **−25.4% Brotli (−523.2 kB min / −72.9 kB gzip; 503 kB `@tiptap/extension-emoji` + `EmojiPicker` split to lazy chunks)** |
| `./markdown` | 12.65 kB / 4.86 kB / 4.49 kB | 12.65 kB / 4.86 kB / 4.49 kB | 0% (zero deps, RSC-safe) |
| `./icons` | 62.86 kB / 17.98 kB / 14.88 kB | 62.86 kB / 17.98 kB / 14.88 kB | 0% |
| `./icons/intrinsic` | 70.52 kB / 17.98 kB / 15.02 kB | 70.52 kB / 17.98 kB / 15.02 kB | 0% |
| `./locales/*` (`en` / `de` / `bs` / `hr` / `sr-Latn` / `sr-Cyrl`) | 27.2–47.5 kB min / 7.9–10.9 kB Brotli | unchanged | 0% |

---

## 2. Downstream Migration Guide (Next.js App Router)

### A. Switch from monolithic `styles.css` to modular layered CSS

1. **Global layout (`app/globals.css`):**
   Declare the cascade layer order BEFORE any `@import` (with `uix-base` before the `uix.*` parent layer) so UIx element defaults (`@layer uix-base`, including `a { color }`) sit strictly below both `@layer uix.components` and Tailwind `@layer utilities`:

   ```css
   @layer theme, base, uix-base, uix.tokens, uix.base, uix.util, uix.motion,
     uix.components, components, utilities;

   @import "@tensor_1/tokens/tokens.css";
   @import "@tensor_1/tokens/themes/tensor";
   @import "@tensor_1/tokens/core.css";
   @import "@tensor_1/tokens/tailwind";
   @import "tailwindcss";
   ```

   Remove any inline `style={{ color: ... }}` workarounds that were only needed to beat `a { color }`.

2. **Route-level feature CSS:**
   Import feature stylesheets only in the route layouts/pages that render those widgets:

   ```tsx
   // e.g. app/(app)/incidents/[id]/page.tsx
   import "@tensor_1/tokens/rich-text.css";

   // e.g. app/(app)/analytics/page.tsx
   import "@tensor_1/tokens/charts.css";

   // e.g. app/(app)/board/page.tsx
   import "@tensor_1/tokens/kanban.css";

   // e.g. app/(app)/schedule/page.tsx
   import "@tensor_1/tokens/scheduling.css";

   // e.g. app/(app)/revisions/page.tsx
   import "@tensor_1/tokens/diff.css";

   // e.g. app/(app)/rules/page.tsx
   import "@tensor_1/tokens/tree.css";

   // e.g. app/(portal)/home/page.tsx
   import "@tensor_1/tokens/editorial.css";

   // e.g. app/(app)/tickets/page.tsx
   import "@tensor_1/tokens/workspace.css";
   ```

   Existing `@import "@tensor_1/tokens/bundle"` (`styles.css`) remains available and unchanged for gradual migration.

### B. Use zero-data `<ReactionPills>` and lazy `<ReactionBar>`

- **Read-only or pill-only views** (list rows, cards, feeds without an add-reaction trigger): switch to `<ReactionPills>` from `@tensor_1/react/emoji`. It renders chips with **0 bytes** of `EmojiPicker` or `emojibase-data`.
- **Interactive `<ReactionBar>`**: no API changes required — existing pills now render immediately without loading `EmojiPicker`, and the picker + `emojibase-data` chunk load dynamically only when the user clicks the add-reaction button.

### C. Lazy emoji & lightweight fallback in `<RichTextEditor>`

- No caller changes required: `@tiptap/extension-emoji` (~503 KB) and `EmojiPicker` are now dynamically imported only when a user types a `:shortcode` (`>= 2` chars) or clicks the toolbar emoji button.
- Pass `emoji={false}` on editors where emoji are not needed to prevent even the lazy trigger from mounting.
- `RichTextEditorFallback` (4.6 KB) can now be safely imported directly for SSR/loading boundaries without pulling any Tiptap or ProseMirror modules.

### D. Tree-shaken ECharts & eliminating the 57 KB `buffer` polyfill

1. `@tensor_1/react/chart` now uses `echarts/core` with `BarChart`, `LineChart`, `PieChart`, `ScatterChart`, and standard components (saving ~423 KB min / ~138 KB gzip automatically).
   - If a route needs an additional ECharts series or component (e.g., `GaugeChart`, `HeatmapChart`, `RadarChart`, `FunnelChart`, `TreemapChart`), register it once in that client route:

     ```ts
     import { registerChartExtensions } from "@tensor_1/react/chart";
     import { GaugeChart, HeatmapChart } from "echarts/charts";

     registerChartExtensions([GaugeChart, HeatmapChart]);
     ```

   - For simple line/bar/pie dashboards, `@tensor_1/react/chart/preset` stays even leaner (163.7 KB Brotli).

2. **Eliminate the 57 KB webpack `buffer` polyfill in Next.js:**
   `zrender@5.6.1/lib/svg/helper.js` contains an SSR fallback (`if (typeof Buffer !== 'undefined') return Buffer.from(str).toString('base64')`) behind a browser `window.btoa` check. In client webpack builds, `Buffer` causes Next.js/webpack to inject a 57 KB `buffer` polyfill even though the branch is dead code in browsers.
   Add this to `next.config.mjs` (client build only):

   ```js
   webpack(config, { isServer, webpack }) {
     if (!isServer) {
       config.resolve.fallback = { ...config.resolve.fallback, buffer: false };
       config.plugins.push(new webpack.DefinePlugin({ Buffer: "undefined" }));
     }
     return config;
   }
   ```

   `@tensor_1/react` itself has **0** `Buffer` or `node:*` references (enforced in CI by `entry-isolation.test.mjs` and `check-chart-preset-size.mjs`).

### E. `<Avatar>` image sizing

- `<Avatar src="...">` now defaults to `loading="lazy"`, `decoding="async"`, and intrinsic `width`/`height` matching the rendered display size (`sm` 24px, `md` 32px, `lg` 44px, `xl` 64px, `2xl` 96px, or numeric `size`).
- For above-the-fold LCP avatars, pass `loading="eager"`.
- Serve avatar images at **`<= 2x` display px** to avoid oversized downloads:

  | Avatar `size` | Display px | Max recommended intrinsic source |
  |---|---:|---:|
  | `sm` | 24×24 | 48×48 |
  | `md` (default) | 32×32 | 64×64 |
  | `lg` | 44×44 | 88×88 |
  | `xl` | 64×64 | 128×128 |
  | `2xl` | 96×96 | 192×192 |
