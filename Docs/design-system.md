# UIx — the house design system (single source of UI)

UIx is the **one** UI layer for the house products (**TENSOR, MOTUS, MEDx, POSx, SHOPx**; workspace ADR-0038). Everything visual —
tokens, components, spacing, motion — originates here and is consumed downstream. Products **do not
fork or hand-roll UI**: they consume UIx and, when something is missing, **add it here** rather than
building a bespoke local component.

> Policy in one line: **all product UI is UIx UI.** No parallel button, no parallel page header, no
> parallel empty state. If UIx lacks it, that's a UIx gap to fill — open it here.

## What UIx ships

| Layer | Source | Build output | Consume as |
|---|---|---|---|
| Tokens (`--uix-*`) | `tokens/` (DTCG) | `build/css/tokens.css`, Tailwind theme, typed TS | `@tensor_1/tokens/*` |
| Per-product brand | `themes/*.tokens.json` | `themes/*.css` | `@tensor_1/tokens/themes/<product>` |
| CSS components (`.uix-*`) | `styles/components/*.css` | `build/css/styles.css` | drop-in classes |
| React wrappers | `packages/react/src/components/*.tsx` | `packages/react/dist/*` | `@tensor_1/react` |

Consumers vendor these (e.g. Tensor `pnpm uix:sync` → `packages/vendor/uix`). After any change here, run
`npm run build:all` then re-sync downstream.

### The spacing contract
All component spacing flows from the scale `--uix-space-0 … --uix-space-12` (4px base). Use these (or the
`.uix-stack` / `.uix-cluster` utilities) for layout rhythm — never hardcode px or Tailwind spacing in product
markup. This is the dial that keeps whitespace consistent across products.

### Links — in-text vs quiet
The base layer styles anchors as **in-text content links**: `--uix-link` colour, and classless `[href]`
anchors carry a persistent underline (WCAG 1.4.1 / link-in-text-block — a link inside a run of
same-coloured prose must not be signalled by colour alone). That is the right default for prose and the
wrong one for composition slots where the container is the affordance: framework `<Link>`s passed into
kit title slots and table cells rendered brand-blue + bold + underlined — unreadable at list density
(TENSOR INTRA-04, operator-rejected).

`styles/components/link.css` therefore ships the **quiet link**: `color: inherit`, no underline at rest,
underline on hover/focus. The global `:focus-visible` ring still fires, so the keyboard affordance never
rests on the underline alone.

A slot is quiet **by default** only when the anchor *is the whole block* — a title, a name, a data cell —
**and** the surrounding row/card already reads as interactive. Four forms:

| Form | Scope |
|---|---|
| **Title / name slots** | `.uix-featured__title`, `.uix-rail-card__title`, `.uix-news-lead__title`, `.uix-content-list__title`, `.uix-rundown__item-title`, `.uix-event-row__title`, `.uix-status-row__name`, `.uix-card__title`, `.uix-list__title`, `.uix-inbox__subject`, `.uix-kanban__card-title`, `.uix-media__name`, `.uix-attachment__name`, `.uix-contact__name`, `.uix-user-chip__name`, `.uix-audit__actor` — scoped `a:not(.uix-btn)` |
| **Data cells** | classless anchors in `.uix-table td` and `.uix-dl dd` (`:not([class])` keeps `.uix-btn--link`, pills and tags styled) |
| **Container anchors** | the anchor *is* the block: `a.uix-card`, `.uix-stat`, `.uix-list__item`, `.uix-inbox__item`, `.uix-kanban__card`, `.uix-notif`, `.uix-media`, `.uix-attachment`, `.uix-contact`, `.uix-cmdk__item`, `.uix-content-list__item`, `.uix-event-row`, `.uix-status-row`. Without this the base `a { color }` tints every word in the block brand-blue. These take the standard `--uix-bg-hover` row tint on hover/focus, **never** an underline — it would strike through the whole block. |
| **`.uix-link--quiet`** | the opt-in utility for anything outside the registry (hand-composed block links in product markup) |

**Deliberately left loud** — do not "finish the job": prose and message bodies (`.uix-prose`, `.uix-note`,
notice copy, `.uix-timeline__body`, `.uix-audit__detail`, notification copy), where links sit inside
sentences and 1.4.1 applies; `.uix-alert` / `.uix-toast` / `.uix-peek__title`, where nothing else in the
container signals that the link navigates, so the colour *is* the affordance; and `.uix-comment__author`,
because a byline reads "Author · 22m ago" — the name is a phrase inside a text run, not the whole block
(opt in with `.uix-link--quiet` for the GitHub-style quiet byline). Sidebar nav items and section links
are already quiet by their own design and need no class. Breadcrumb ancestors draw in `--uix-link` without an
underline at rest, with a 24 × 24 px hit area (HAR-3070): a grey crumb read as a label, not as the way back.

**A link that stands on its own in a kit slot owns a 24 px target** (WCAG 2.5.8). The inline-text
exception covers a link inside a sentence, not one that is the whole of its slot, so the kit sizes the
element itself, which is what axe's `target-size` rule and the product probes measure: a sort button in a
column header (a 24 px inline-flex box, HAR-3084), a data cell's link (`.uix-cell-link` or a classless
anchor in a cell: vertical padding, which never changes a line's height, so rows and wrapped lines stay
put, HAR-3084), a link in the Peek footer (`.uix-peek__footer > a`, `.uix-peek__footer-link`, a link
`Button`; at the meta size, HAR-3091), a linked eyebrow section label (`SectionHead size="eyebrow"
href`, `.uix-section-title__link`) and `.uix-section-link` (HAR-3097). The drawn text does not move.

A `ContentListItem` with `href` (and `renderLink`) is one link for the whole row (HAR-3070): the title
renders as the anchor, its `::after` covers the row, an arrow shows at rest unless `trailing` is set, and
the focus ring draws around the row. Pass a plain-text `title` with it, not a link of your own.

A `ListItem` with `href` (and `renderLink`) is the same for the compact list (HAR-5577): the title is the
row's link, a chevron closes the row (`chevron={false}` drops it), and `action` puts a control in a
trailing slot of a fixed minimum width (`List actionWidth`, default 6rem) that sits above the row link.
Pass `action={null}` on a row without one, so its slot stays and the buttons and chevrons line up. Controls in
`leading` and `meta`, and anything there with a hover of its own (a `title` attribute, a `Tooltip`, a
`[data-uix-tip]`), stay usable above the row link, and so does the whole `trail` (its hover, as before); a click
on plain text elsewhere in the row opens it. Without a `title`
there is no anchor, so `href` alone makes no link and no chevron. In a `List roving` the row is the one tab
stop (its link gets `tabindex="-1"`) and Enter follows the link.

The registry is locked from both ends by `packages/react/src/quiet-link.test.mjs`: the wrappers must nest
the anchor inside the slot-classed element, and every asserted slot must still appear in `link.css`.
Demo + rationale: styleguide → Utility / typography.

### Table columns — sizing & cell behaviour
Consuming products size and truncate table columns by attaching a **UIx class to a column** — keyed to a
column id/class in the product's own markup — never by hand-coding pixel widths per app or targeting
`:nth-child`. The vocabulary lives in `styles/components/table.css` and is driven by a `--uix-col-*` width
scale (in `tokens/base/size.json`). This is the reusable replacement for the old per-app widths and the
`[data-uix-table-v2] … td:nth-child(2)` title cap.

**Width scale** (`--uix-col-*`):

| Token | px | Class | Typical column |
|---|---|---|---|
| `--uix-col-w-xs` | 92 | `.uix-col--w-xs` | priority, flag, pin |
| `--uix-col-w-sm` | 112 | `.uix-col--w-sm` | type, date, short status |
| `--uix-col-w-md` | 132 | `.uix-col--w-md` | id, status, category, team |
| `--uix-col-w-lg` | 176 | `.uix-col--w-lg` | assignee / person |
| `--uix-col-w-xl` | 240 | `.uix-col--w-xl` | long label |
| `--uix-col-w-2xl` | 320 | `.uix-col--w-2xl` | product or system name (HAR-5577) |
| `--uix-col-w-3xl` | 400 | `.uix-col--w-3xl` | role or report name (HAR-5577) |
| `--uix-col-title-min` | 340 | (floor for `.uix-col--flex`) | subject / title |

**Classes:**

| Class | Applies to | Behaviour |
|---|---|---|
| `.uix-table--fixed` | `<table>` | `table-layout: fixed; width: 100%` — column widths become authoritative and cell content no longer widens a column, so truncation is reliable. Use this (or emit a `<colgroup>`) whenever you set column widths. |
| `.uix-col--w-xs … --w-xl` | `<col>` / `<th>` / `<td>` | Sets the column to a width tier: xs 92, sm 112, md 132, lg 176, lg-plus 208 (a status pill of about 165 px, HAR-3099), xl 240, 2xl 320, 3xl 400 px (HAR-5577; the two wide tiers are column defaults, not resize stops: `COLUMN_WIDTH_SCALE` is unchanged, `COLUMN_WIDE_TIERS` exports them). |
| `.uix-col--grow` | `<col>` / `<th>` / `<td>` | The column takes the spare width (HAR-5577). In a fixed layout it has no width of its own; in an auto layout it is `width: 100%`, and the other columns that say nothing about wrapping keep one line. DataWorkspace: `size: 'grow'` (the prop and the class lay out the same; neither switches to the fixed layout). Not in card layout. |
| `.uix-col--fit` | `<th>` / `<td>` | As wide as its content, on one line (HAR-5577). In an auto layout CSS fits it (`width: 1%`); in a DataWorkspace with a fixed layout the header and the cells on screen are measured, again when the table comes into view or resizes, a webfont arrives or a cell's text changes; a cell still too narrow clips. DataWorkspace: `size: 'fit'`. Not in card layout. |
| `.uix-col--flex` (alias `.uix-col--primary`) | header cell (`<th>`) | `width: auto` (fills remaining space) **plus** a `min-width: var(--uix-col-title-min)` floor so the title never collapses; the table scrolls horizontally instead. |
| `.uix-col--truncate` | `<th>` / `<td>` | One line + ellipsis. Needs a width source (a tier, the flex floor, or fixed layout). The primary/title column defaults to this. |
| `.uix-col--wrap` | `<th>` / `<td>` | Allows the cell to break to multiple lines. |
| `.uix-col--nowrap` | `<th>` / `<td>` | One line, never cut: a date, an ID, an amount (HAR-3201). The column's tier must fit it. DataWorkspace: `textWrap: 'nowrap'`. |
| `.uix-cell-clamp` | cell content | At most `--uix-clamp` lines (default 2), then an ellipsis (HAR-3201). DataWorkspace: `lineClamp: 2` wraps each body cell in it. |
| `.uix-col--num` | `<th>` / `<td>` | Tabular figures + right alignment for numeric columns. |
| `.uix-id-cell__btn` / `.uix-id-cell__arrow` | cell content | The canonical row **click-through**: ID text + ↗ arrow as one button — a row click opens the side-peek, the arrow (revealed on row hover) opens the full record directly. |

**Flush table in a section (HAR-5577).** A table (`TableWrap`, or a `DataWorkspace`'s wrap) that is the
direct content of a `CollapsibleSection` or `Card` body drops its own frame and runs to the section's edges:
no box in a box. This is automatic and an intended visual change for existing tables in those places;
`flush={false}` (`.uix-table-wrap--framed`) restores the frame. Its first and last cells' text sits on the
section's content edge (in line with the section title), the header row sits on the section's rule when the
table opens the body, and the last row meets the section's bottom edge when it closes it. Only where the
container draws the frame that replaces the table's: a compact section counts only as the direct content of a
Card body or a framed section (it takes that container's inline inset and never bleeds up or down); a
compact section on its own, a table behind a wrapper (a well, a grid cell, a product `<div>`) and a wrap
holding a card-layout table (`.uix-table--cards`) keep their frame. The inset (`--uix-flush-inline / -start
/ -end`) is set on the section's direct content from that section's own padding and never inherited from a
section further up, so a table in a well or a grid cell inside a card cannot overflow it or run over its
neighbour. `TableWrap flush` / `DataWorkspace flush` (explicit) drops the frame anywhere and runs to the edges
of the nearest `Card` body or framed `CollapsibleSection` body even behind product wrappers (a `<div>` around
the workspace, as TENSOR's DataTable has): those bodies publish their real inline padding in
`--uix-flush-host-inline`, which only a well (`.uix-inset`) and a table's cells reset; with no section around
it, it only drops the frame. Use it for a table that is the section's content, not for one of two tables in a
grid cell. **Section padding is a knob, never `padding`:** a product that pads card bodies differently (16 px
on a phone) sets `--uix-card-body-padding-inline` (and `--uix-card-body-padding-block`) on the body or an
ancestor; a framed section has `--uix-collapsible-body-padding-inline`. The flush table reads the same value,
so it still meets the edges; overriding `padding` itself leaves the table 8 px off on each side. A maximized workspace never flushes. With a selection column the checkbox column
grows by what its start padding grows (`--uix-selcol-w`), so the id column frozen after it never overlaps it.

**Sort arrows (HAR-5577).** On a pointer device (`(hover: hover) and (pointer: fine)`) a sortable header that
is not the active sort shows no arrow at rest: a faint one (60 %) on hover and on keyboard focus, so the arrow
means "sorted" where it is full. Keyboard focus darkens the header as hover does. On a touch screen the
resting arrow stays: nothing else says the column sorts. The header's sort button, its 24 px hit area and
`aria-sort` are unchanged.

**The pager's range is announced (HAR-5577).** A `DataWorkspace` with `pagination` keeps one polite live
region mounted (`[data-uix-range]`, visually hidden) while its footer comes and goes with `status`. It says
the new range after a page or page-size change, once the page is on screen and not refreshing; not on first
render, and not when a polled total changes. The visible "1–10 of 27" is plain text. A standalone
`Pagination`'s cursor `summary` is a live region itself unless `announceSummary={false}`.

**A title cell that looks like a link (HAR-5577).** `CellLink` renders the cell's anchor with
`.uix-cell-link` (and `renderLink`): quiet by default (the row is the affordance). `tone="link"`
(`.uix-cell-link--link`) draws it in `--uix-link` at rest with an underline on hover, for a report whose
rows are not otherwise clickable.

> A `<col>` element can only carry `width` / `background` / `border`, so **width** classes work on `<col>`
> **and** cells, while **truncate / wrap / num** are cell-only (they set text properties). The primary
> column's `min-width` floor is likewise a cell property — put `.uix-col--flex` on its `<th>`, not the `<col>`.

**How a consumer maps its columns.** A product keeps its column model (ids, order) and maps each id to a
UIx class; UIx owns the pixels. TENSOR's `DataTable` flips to fixed layout and emits a `<colgroup>` when any
column declares a `meta.width` — the `<col>` elements carry the width tiers and the primary column's header
cell carries the flex floor + truncate:

```html
<table class="uix-table uix-table--pinned-col uix-table--fixed">
  <colgroup>
    <col class="uix-col--w-md"> <!-- natural_id 132 → md      -->
    <col>                       <!-- subject: flex (floor on the <th>) -->
    <col class="uix-col--w-md"> <!-- state      124 → md      -->
    <col class="uix-col--w-xs"> <!-- priority    92 → xs      -->
    <col class="uix-col--w-lg"> <!-- assignee    176 → lg     -->
    <col class="uix-col--w-sm"> <!-- updated     128 → sm     -->
    <col class="uix-col--w-md"> <!-- sla         148 → md     -->
  </colgroup>
  <thead><tr>
    <th class="uix-col--w-md">ID</th>
    <th class="uix-col--flex uix-col--truncate">Subject</th>
    <th class="uix-col--w-md">State</th>
    <th class="uix-col--w-xs">Priority</th>
    <th class="uix-col--w-lg">Assignee</th>
    <th class="uix-col--w-sm">Updated</th>
    <th class="uix-col--w-md">SLA</th>
  </tr></thead>
  <tbody>
    <tr>
      <td><button class="uix-id-cell__btn" data-uix-goto="INC-2043">INC-2043<svg class="uix-id-cell__arrow">…</svg></button></td>
      <td class="uix-col--truncate">VPN disconnects randomly for EU remote staff</td>
      <!-- …state, priority, assignee, updated, sla… -->
    </tr>
  </tbody>
</table>
```

**Column resize** (roadmap #11; React: `DataWorkspace` `onColumnWidthsChange`). A person can resize a column
three ways, all on the grip at the header's end edge (`.uix-table__resize`, a 24 px target inside the header):
drag it; focus it (a `separator` with `aria-valuenow` / min / max in px) and press ← / → for 8 px, Shift + an
arrow for the next stop of the width scale above (92, 112, 132, 176, 208, 240, 340, then every 64 px), Home /
End for the floor and the cap (960 px); or click it without dragging, which opens a width field with − / +,
*Fit to content* and *Default width*, the single-pointer way WCAG 2.5.7 asks for. A double-click fits the
widest content on screen. The floor is the column's `minWidth`, else `--uix-col-title-min` for the
`.uix-col--flex` title and `--uix-col-w-xs` for the rest. The product persists the widths **when a resize
ends**, never per pointer move: `onColumnWidthsChange` fires once then, with the `ViewState.widths` that
`serializeView` writes into the URL (`widths=status:176,title:400`) and a saved view stores. Resize uses
the fixed layout. With a flex column, that column takes the slack and nothing else moves; without one, the
first resize holds every column at its drawn width (all of them are in the widths), and the table becomes
exactly as wide as its columns. Frozen columns stay frozen; the cards step has no grips.

**A shown date or time is one token** (HAR-3094). `RelativeTime`, `DateTime` and `DateTimeRange` render
`<time class="uix-time">`, which never breaks inside itself and has tabular digits; a range breaks only after
its dash and prints a one-day date once ("11.11.2026 09:00 – 12:00"). The date part follows the date fields'
app-wide format (`UixLabelsProvider` `dateFormat`). Never print a formatted date string into a cell.

Reconciling TENSOR's current `apps/web/lib/list-surfaces/column-widths.ts` onto the scale: `natural_id 132 → md`,
`state 124 → md`, `priority 92 → xs`, `assignee 176 → lg`, `dates 128 → sm`, `sla 148 → md`. Widths snap to the
nearest tier — the quantization is deliberate (products stop hand-picking px). Because truncation is a cell
class, the `<col>` sizes the column while `.uix-col--truncate` on the body `<td>`s clips the text.

### Status colour — neutral first

One policy maps every product's domain states to colour (HAR-1564; docs → Foundations → **Status colour**,
`explorer.html#status-colour`, with the mapping matrix and a do/don't queue):

- **Neutral is the default** for every lifecycle state (new, draft, approved, scheduled, on hold, closed, cancelled,
  rejected, merged, archived, active, healthy). **Blue** (`progress`) is in flight; **green** a positive outcome worth
  noticing (never "on track" or "closed"); **amber** attention needed soon; **red** failed, breached or blocked and
  actionable now. Cancel and reject are decisions, not failures. **Critical** (SEV-1, broken now) is the danger
  tint with semibold danger words, never a solid fill (since 2.56).
- **Treatment by surface:** a table cell uses `StatusPill treatment="dot"`, a record's own header `soft`, a flag
  among other chrome `outline`.
- **Colour budget:** at most one filled hued pill per row, at most three hues on a screen outside charts, and if more
  than 30% of the rows carry a filled hue the mapping is wrong.
- **Trends** are coloured by sentiment (`Stat trend.sentiment`), never by direction.
- **Dark mode:** status text at OKLCH L 75–79% with C ≤ 0.10, solids C ≤ 0.14, tints at 12%
  (`packages/tokens/tests/status-ramp.test.mjs`).

The product still owns the meaning of its states; this policy decides how loud each kind of state is.

#### Rules for apps

These calm rules (calm kit, 2.56) hold for **every app that uses UIx**, not only one product. Docs → Foundations →
**Rules for apps** (`explorer.html#rules-for-apps`) carries the same list; the portfolio UI lessons
(`Docs/lessons/12` in the workspace) say the same in the same words. Keep the three in step.

- **Signal budget.** Neutral by default, then info (the accent), attention (amber) and critical (red). Red only as a
  dot plus words, for what is broken now. At most one red-tinted surface per screen. Tints, dots or coloured text
  instead of fills.
- **Notices.** An Alert, Note, ErrorSummary or toast never tints its box: the surface stays neutral and the icon
  carries the tone (`tests/quiet-status.test.mjs`). Amber means something needs doing, red means something failed;
  a greeting, a tip or a result is neither (TENSOR HAR-5541). `Alert tone="attention"` (HAR-5577) is the attention orange
  (not the warning amber) of "needs doing soon" with a flag icon, for a call to act that is not a warning of risk; like every notice, only
  the icon carries the tone, and it announces politely (`role="status"`).
- **Brand and neutrals.** The brand blue is for actions, links, selection and `--uix-chart-1`, never a category or a
  status. The cool neutrals stay.
- **Chart grammar.** One question per chart; the headline number answers it. On a report page a chart panel
  takes `ChartCard title`: the heading is the default Card title (same class, family, size, weight, tracking, line
  height, colour and inset; with neither title nor question there is no heading) and the question
  becomes the quiet line under it (HAR-5577); a glance card without `title` keeps the question as its heading. At most two series, the second a grey
  comparison. Direct labels, at most three gridlines, no axis titles. Red is never a series. An empty chart is one
  sentence. Bars stay together: a bucket is at most 72 px wide (`chartBucketMedia`), so a week on a wide card never
  reads as days without data. A card wider than its bars need shows a longer period or takes fewer columns. Draw-in on the first load only. On home and overview surfaces only: a number, a number with a sparkline,
  an area or line, bars (at most 12, or the days of one month), a bar list, progress to a target, service status.
- **Motion grammar.** Arrive, respond and settle, with the timings in the motion tokens and the arrival helper
  (`Arrive`). A refresh never replays the arrival. Reduced motion is a fade of 200 ms or less. No pulsing, shaking,
  looping or overshoot on data or status. The only loops are indeterminate loading indicators (Spinner, Skeleton,
  indeterminate progress). A state of unknown duration shows text.
- **Files.** A file takes the colour people know from its program: Word blue, Excel green, PowerPoint orange, PDF
  red; every other file takes its kind's colour (the file kit, 2.59). Each office colour is tuned so it never reads as
  the danger red, the attention orange or the brand blue (operator decision 2026-11-07).

What the kit enforces, each failing the build on a violation:

| Rule | Gate |
|---|---|
| No loop outside a loader | `check-motion` rule `loop-not-loading` (`npm run test:contract`); its allowlist `LOOP_ALLOW` names the loaders, and `motion-allow` does not exempt it |
| Red is never a series | `packages/tokens/tests/chart-palette.test.mjs`: no series token equals a danger role or sits within dE 10 of one |
| Critical is not a solid fill | `packages/tokens/tests/calm-kit.test.mjs`: no critical or danger status paints a solid fill, in any treatment or mode |
| Files keep their program colour, off the signal colours | `packages/tokens/tests/file-kinds.test.mjs`: an office kind outside its hue band (Word blue, Excel green, PowerPoint orange, PDF red), or any kind within dE 8 of the danger text or the brand blue, or within dE 7 of the danger dot or the attention orange, fails |

The rest (one question per chart, two series, one red surface per screen) are review rules: a test cannot see a
whole screen of a product.

### Canvases — one interaction contract

Every surface the reader pans or zooms (a relationship graph, a topology, an org chart, a map, a
chart with zoom) behaves the same way, so nobody learns a canvas twice:

- **Drag pans.** The cursor says so (`grab` / `grabbing`).
- **Ctrl/⌘ + wheel, or a pinch, zooms at the cursor. A plain wheel scrolls the page**, and the
  first plain wheel over the canvas shows a short hint saying which key zooms. In full screen the
  page cannot scroll, so a plain wheel zooms there.
- **One icon cluster** in a corner, each icon with a tooltip: zoom in, zoom out, fit, reset, full
  screen (and leave full screen). Never a row of text buttons; never pan buttons on screen.
- **The hint, the zoom level and the cluster share one row** along the bottom edge and never
  overlap. As the canvas narrows the hint gives way first (ellipsis, then hidden), then the zoom
  level; the cluster always stays (TENSOR HAR-2512).
- **Everything in view on load when it fits at a readable size** (75 %); otherwise the canvas opens
  on its focal node at that size and the fit icon shows everything. Text is never zoomed away to
  make a large graph "fit" (120 nodes fitted into 734 px read at 47 %).
- **Full screen** fills the viewport, locks the page's scroll and leaves on Escape.
- **Keyboard on the focused canvas:** arrows pan, + and − zoom, 0 resets, Escape leaves full
  screen; the canvas's accessible description says so. These are shortcuts, not visible controls.
- **The canvas takes the width it is given** and a viewport-relative height (for example
  `clamp(22rem, 62vh, 44rem)`); a list or table of the same data sits below it, never beside it
  in a narrow column.

`RelationshipGraph` implements this with `controls="compact"` and its default `initialView="readable"` (2.45,
ADR-0003 amendment; pinned by `src/relationship-graph-map-controls.test.mjs`). Other canvases
move to it when they are next touched (`initialView="fit"` stays for a small, known graph); until then the contract is prose for them. Why: TENSOR's
CI dependency view shipped eight text buttons above a 22rem canvas and closed as done twice
(TENSOR HAR-2501, HAR-2502).

## React component catalog (`@tensor_1/react`)

Thin wrappers over the `.uix-*` classes (`cx('uix-…', className)` + props; pure presentation, zero app deps —
this is what keeps UIx stack-neutral). Current set:

- **Form:** Button, ButtonGroup, Input, InputGroup, NumberInput, Textarea, Select, Checkbox, Radio, RadioGroup, Switch, Field (`labelId` names a rich-text control through `aria-labelledby`; HAR-3100)
- **Layout:** Card/CardLink, DashboardGrid (+Item; spans 1/2/full, container-query columns), **PageHeader**, **DetailLayout/DetailPage**, Breadcrumbs, RelatedLinks, CollapsibleSection, **List/ListItem**, AppShell (**`nav` full/rail/hidden tiers · `focus` immersive mode w/ Esc-exit · `mainBleed`**; `collapsed` kept as a back-compat alias), Sidebar (+Nav*), Tabs/Tab
- **Overlays:** Modal, ConfirmDialog, PromptDialog, Drawer, Peek, **Popover**, **CommandPalette** (+Group/Item)
- **Feedback / state:** Alert, Spinner, Toast/Toaster, **EmptyState**, **ErrorState**, **Skeleton**, **LoadingState**
- **Data display:** Table (+Th/Td/Tr/Wrap; `fixed` layout, Th `sortOrder` for multi-sort; **BulkBar, RowActions/RowAction, ExpandToggle, CellStrong/CellSub, Mark/Highlighted**), Pagination, StatusPill, **Stat**, **Label**, **Tooltip**, **Avatar/AvatarGroup/UserChip**, **Comments/Comment**, **Timeline/TimelineItem**, **OrgChart** (reporting lines; lazy reports, zoom/pan, list below 48rem), **Prose/Note**
- **Capability:** Combobox, ViewMenu/FilterPopover/SavedViewMenu, RelativeTime, ToggleRow, AsyncOperationStatus, Kanban (+Column/Card), Tree, Pipeline (+Stage), Flow (+Node), Chart (+Metric/Legend behind the chart entry)
- **Table engine (framework-agnostic):** `table-engine` — `multiSort` / `toggleSort`, `applyFilters` (typed ops), `searchRows` / `highlightSegments`, `serializeView` / `parseView` (linkable saved views), `virtualWindow`, and selection helpers (`toggleId`, `selectAllState`, `togglePage`, `mergePinned`). Pure, dependency-free, unit-tested; the **`useTable`** hook composes it into React selection/sort/filter/search/view state, and `guide/app.js` ports the same algorithms so the vanilla styleguide behaves identically.

**Bold = added in the UIx-adoption pass** (the components Tensor had rebuilt bespoke now live here).

## Domain boundary (what does NOT move into UIx)

UIx is **presentational and stack-neutral**. Business logic, data-fetching, and domain concepts stay in the
**consumer**, composed from UIx primitives:

- Decision-grade insights → UIx `InsightCard` over `ChartPanels` / `CorrelationScatter` (`@tensor_1/react/chart/analytic`): the product computes the data (series, thresholds, events, forecasts, coverage) and writes the words; UIx draws. Never a dual y-axis: different units go on separate panels.
- Data-coupled widgets (tRPC/query-driven dashboards) → build in the product, render with UIx `Card`/`Stat`/`Chart`,
  laid out on UIx `DashboardGrid` (the generic layout half; drag-and-drop and persistence stay in the product).
- Workflow/compliance components (e.g. an approval `ConfirmAction` carrying audit/RBAC metadata) → product owns
  the logic; the **shell** uses UIx `Button`/`Modal`/`Alert`.
- Domain badges/icons (regulatory status, entity-type icons) → product owns the meaning; styling via UIx `Label`/`StatusPill`, and how loud each state is by the status colour policy above.

The test: if it needs to know about ITSM/POS/Shop concepts, tRPC, or audit trails, it's a **consumer** component
that *uses* UIx — not a UIx component.

## Coverage backlog — CSS components still needing a React wrapper

> **Canonical coverage map: [`Docs/component-roadmap.md`](./component-roadmap.md).** That table is the single
> source of truth (one row per CSS file, verified against `packages/react/src/index.ts`). The short list below is
> a convenience pointer only — do not re-maintain coverage in two places; update the roadmap.

These have CSS in `styles/components/` but no `@tensor_1/react` wrapper yet. Completing them finishes the React layer.
Prioritize by product demand. (Meter, Progress, Segmented, Inbox, DescriptionList, Composer, Comments, Timeline,
Kanban, and CommandPalette are **already wrapped** — they are not in this list.)

- **Presentational (easy wrap):** breadcrumbs, kbd, steps, stepper, reactions,
  attachment, audit-log, notification-center, sla, heartbeat, media, lightbox,
  view-menu
- **Interactive (need real logic, not just a wrapper):** combobox, calendar, file-upload, slider, tag-input,
  menu, form (FormGrid/Fieldset)
- **CSS-only (no wrapper by design):** table-toolbar, utility-bits, typography

When you build one: add `packages/react/src/components/<Name>.tsx`, export from `packages/react/src/index.ts`,
and add its reference and specimen to the integrated docs catalogue in `packages/tokens/docs/`.
