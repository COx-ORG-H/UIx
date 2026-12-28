# UIx component roadmap — canonical coverage map

Checked against packages/react/src/index.ts at 01d93ae on 2026-12-28.

This is the **canonical** source of truth for UIx component coverage: one row per CSS component file
in `packages/tokens/styles/components/*.css` (80 files at HEAD), mapped to its `@tensor_1/react`
export (if any), maturity, and a11y-review status. When you add or promote a component, update this
table — do not re-maintain a parallel "backlog" list elsewhere.

## How to read this table

- **CSS file** — the file under `packages/tokens/styles/components/`. Every file appears exactly once.
- **React export** — the truth is `packages/react/src/index.ts` (verified against `git show HEAD:packages/react/src/index.ts`), **not** any prose catalog:
  - **✓ `Name`** — a React wrapper is exported (the cited symbol is the primary export; groups list the family lead).
  - **absent** — CSS exists but no wrapper is exported yet (a planned wrapper).
  - **n/a** — CSS-only support surface with no standalone wrapper by design (`table-toolbar`, `utility-bits`).
- **Maturity** — `Planned` / `Alpha` / `Beta` / `Stable`. Maps to the A11Y-2 lifecycle: `Planned+Alpha → draft`, `Beta → beta`, `Stable → stable`.
  - **Rule:** anything not yet exported is **Planned**. Exported wrappers default to **Stable** (long-standing, in downstream use); wrappers that landed in the most recent feature waves (Composer/Segmented/Timeline family and the newest data-display additions) are marked **Beta** until they've soaked. No exported component is Alpha today.
- **A11y-reviewed** — has this component had a *manual* accessibility review? Only **Button** has (A11Y-1). Everything else is **no** until A11Y-2 sweeps the library. (Automated axe/lint coverage is not counted here.)

## Legend

| Symbol | Meaning |
|---|---|
| ✓ | React wrapper exported from `@tensor_1/react` |
| absent | No React wrapper yet (planned) |
| n/a | CSS-only by design; no standalone wrapper intended |

## Coverage table

| Component | CSS file | React export | Maturity | A11y-reviewed | Notes |
|---|---|---|---|---|---|
| Alert | alert.css | ✓ `Alert` | Stable | no | Feedback banner; `AlertTone`. HAR-5577: `tone="attention"` (the attention orange, not the warning amber; a flag icon; only the icon carries the tone). |
| AppShell | app-shell.css | ✓ `AppShell` | Stable | no | `nav` full/rail/hidden tiers, `focus` mode, `mainBleed`. HAR-1815: `layout="viewport"` (frameless, `100dvh`, no top-bar row, one column under 40rem). HAR-1371: `navHotkey`, `navTierStorageKey`, `defaultNav`/`onNavChange`, `phoneNav="drawer"`. |
| AsOf | as-of.css | ✓ `AsOf` | Beta | no | HAUSx HAR-3718: "data as of a date" line composing `RelativeTime` and an attention-toned stale `StatusPill`; `UixLabelsProvider` `asOf`. |
| Attachment | attachment.css | ✓ `Attachment` | Beta | no | Exported (checked at 01d93ae). Also `AttachmentList`. |
| AuditLog | audit-log.css | ✓ `AuditLog` | Beta | no | HAR-987 (MEDx S50, POSx PRT-01): entries (actor, labelled action + target, relative + exact time, Details), period / person / action filters over `FilterEditor`, keyset "Show older entries", reload in a `BusyRegion`, first-load / empty / filtered-empty / error / forbidden states. |
| Avatar | avatar.css | ✓ `Avatar` | Stable | no | Also `AvatarGroup`, `UserChip`. 2.36.0 (HAR-1374): `presence` (`online`, `busy`, `away`, `offline`: a shape and a colour, the state in text), `PresenceDot`; the dot is no longer clipped by the avatar. |
| BrandProfiles | brand-profiles.css | ✓ `BrandProfiles` | Beta | no | Serializable brand editor; also `BrandProfileEditor`, apply/restore helpers. |
| Breadcrumbs | breadcrumbs.css | ✓ `Breadcrumbs` | Beta | no | Framework-neutral navigation wrapper. HAR-1385: `renderLink` renders the links with the app's router (the shared `UixRenderLink` adapter); a long unbroken title wraps. |
| BuilderCanvas | builder-canvas.css | ✓ `BuilderCanvas` | Beta | no | Palette, ordered canvas, property surface, and accessible move controls. |
| Button | button.css | ✓ `Button` | Stable | yes | Also `ButtonGroup`. Manual a11y review done (A11Y-1). HAR-2031: `shortcut` shows the keys in a hover / focus hint. HAR-2416: `ButtonLink shortcut`; screen readers hear the keys once, as the control's description (no kit `aria-keyshortcuts`). |
| Calendar | calendar.css | absent | Planned | no | Planned wrapper (interactive — needs real logic). |
| Card | card.css | ✓ `Card` | Stable | no | Layout container; also `CardLink` and `CollapsibleSection`. HAR-1818: `Inset` (`.uix-inset`), a sunken well inside a card body. |
| Chart | chart.css | ✓ `Chart` (`@tensor_1/react/chart`) | Beta | no | Optional ECharts adapter with accessible data table, analytical card states, metric, and legend chrome; lean preset also available. |
| Checkbox | checkbox.css | ✓ `Checkbox` | Stable | no | Form primitive. |
| ColorPicker | color-picker.css | ✓ `ColorPicker` | Beta | no | HSV/hex picker with presets, recent colors, and contrast feedback. |
| DashboardGrid | dashboard-grid.css | ✓ `DashboardGrid` | Beta | no | Layout grid for dashboard widgets: spans 1, 2 (clamped) and `full`; column count follows the grid's own width (container query); each item is an inline-size container so charts size from it. Also `DashboardGridItem` / `DashboardGrid.Item`, `dashboardGridClassName`. Landed with HAR-1555. |
| InsightCard | insight-card.css | ✓ `InsightCard`, `Bullet` | Beta | no | Decision card: answer headline, so-what, status word + icon, KPIs with comparison and a bullet against target, chart body with an optional aside (split from 60rem of card width), coverage, source, one action |
| ChartPanels / CorrelationScatter | chart.css | ✓ `@tensor_1/react/chart/analytic` | Beta | no | Aligned panels on one axis with one crosshair (no dual axes), overlays for thresholds, events, projections, the previous period, a partial period and crossings; a scatter with OLS trend, r, n, percentiles and a breaking point |
| ChartCard / glance marks | chart-card.css | ✓ `ChartCard`, `BarList`, `StatusStrip`, `Sparkline` | Beta | no | Calm kit 2.56: one question per card, answered with a number before the chart. HAR-2880: `Sparkline` is the one inline trend line: `null` gaps (never drawn as zero), a dashed `target`, a `threshold` that turns the last dot into an amber diamond, `highlightLast`, and `valueText` / `showValue` so the value is always also text ("label: value"). HAR-5577: `title` (a report panel heading that matches the default Card title: family, size, weight, tracking, line height, colour, inset; the question becomes the line under it; `question` optional, no heading without either). |
| Combobox | combobox.css | ✓ `Combobox` | Beta | no | Controlled searchable single-select with keyboard navigation. HAR-1588: at parity with `Select` (top-layer list, APG keys, groups, the no-match row outside the listbox). |
| CommandPalette | command-palette.css | ✓ `CommandPalette` | Beta | no | Also `CommandGroup`, `CommandItem`. 2.36.0 (HAR-1647): the result count is a label (`resultsLabel`, provider `commandPalette.resultsOne` / `resultsMany`). HAR-1378: items mode (`items`, `query`, `recent`, `open` / `onOpenChange` in a native dialog), built-in `filterCommandItems` over `foldForSearch`, `aria-activedescendant` with ↑ / ↓ / Home / End / Enter, groups, empty state. Shortcut registry (2026-11-20): items take `shortcutId` (the registered keys, run from the palette), `shortcut` opens it through the registry. |
| Comments | comments.css | ✓ `Comments` | Beta | no | Also `Comment`, `CommentThread`, `CommentComposer`, `CommentNewNotice`, `CommentReaction` and the `useCommentDrafts` guard; words from `UixLabelsProvider` `comments` (HAR-4713). `CommentUnreadDivider` is deprecated. See [the threads specimen](comment-threads.md). |
| PrintLayout | print-layout.css | ✓ `PrintLayout` | Beta | no | Print document frame (HAR-986, HAR-1252): A4 / A5 named pages, portrait or landscape, a layout `<table>` whose thead / tfoot Chromium repeats on every page, page numbers in the bottom margin, ink-on-paper tokens inside in both themes, only the documents print (`isolate`), `singlePage` (outlined and `onOverflowChange` when it does not fit); also `PrintSignature`, `PrintPageBreak`, `.uix-print-keep` / `.uix-print-hide` / `.uix-print-only`. Proven by a Playwright PDF test. 80 mm receipt roll (POSx comment) not included. |
| QrScanner | qr-scanner.css | ✓ `QrScanner` | Beta | no | Camera viewfinder for a decoder the product supplies (`decode(frame)`, e.g. a WASM reader or `BarcodeDetector`): explainer before the browser prompt, states idle / asking / scanning / denied / unsupported / no camera / no picture, a hint after `hintAfter` without a code, torch where the camera has one, `manualEntry` in every state, a result reported once and said once; no network request; the camera stops on Stop, unmount and a hidden page. Landed with HAR-1254. |
| QrCode | qr-code.css | ✓ `QrCode` | Beta | no | A scannable, print-safe SVG QR code from the kit's own encoder (`encodeQr`: byte mode / UTF-8, L/M/Q/H, versions 1-40, penalty-scored masks); four-module quiet zone; ink on paper in every theme, in print and in forced colours; decoded back in tests. Landed with HAR-1251. |
| CodeDisplay | code-display.css | ✓ `CodeDisplay` | Beta | no | A one-time code in large monospace groups (`groupSize`, `separator`, `size` md / lg), spelled character by character to a screen reader (`spell`); `expiresAt` adds a countdown that warns in its last minute (`warnBefore`) and ends in an expired state said in words; `copyable` adds a `CopyButton` while live. Landed with HAR-1253. |
| ContactCard | contact-card.css | ✓ `ContactCard` | Beta | no | Name (optionally a quiet link), role, avatar, the address and number as text, Email / Call as `mailto:` / `tel:` `ButtonLink`s named for the person, extra `actions` and `stats`; `state` `purged` (placeholder, no data, no actions) or `unavailable` (name only); `bare` inside another surface. Landed with HAR-1379. |
| DatePicker | date-picker.css | ✓ `DatePicker` | Beta | no | A typed date field with a one-month calendar popover; ISO value, locale or custom format, `min` / `max` / `isUnavailable`, `weekStartsOn`. Also `DateTimePicker` (date and time, the zone shown; the `datetime-local` value shape). Landed 2.36.0 (HAR-1383). |
| DateRangePicker | date-range-picker.css | ✓ `DateRangePicker` | Beta | no | Controlled multi-month range selection with unavailable-date rules. 2.36.0 (HAR-1383): `mode="field"` (a trigger that opens the months in a popover), `weekStartsOn`. |
| DescriptionList | description-list.css | ✓ `DescriptionList` | Beta | no | Also `DescriptionItem`. HAR-2032: below 22rem of its own width (container query) each label sits above its value. HAR-5577: `columns={2}` puts two pairs on a line (one four-track grid, terms up to a quarter each), one pair a line below 40rem (its term up to half the list, as in one column). |
| DetailLayout | detail-layout.css | ✓ `DetailLayout` | Stable | no | Layout scaffold; also the `DetailPage` record composition. |
| DiffViewer | diff-viewer.css | ✓ `DiffViewer` | Beta | no | Three-way JSON configuration diff and per-entry resolution. HAR-1369: `labelFor`, `renderValue(value, path, side)`, `provenance(path, side)`. |
| TextDiff | text-diff.css | ✓ `TextDiff` | Beta | no | Two-way text diff by line (changed lines paired, words marked) or by word for prose; split (stacks when narrow) or unified; folds unchanged runs; `diffText` / `textDiffRows` model. Landed with HAR-1368. |
| EditorialHome | editorial-home.css | ✓ `PageIntro` | Beta | no | Editorial-home kit (INTRA-04): family `SectionHead`, `NoticeQueue`, `FeaturedStage`, `FeaturedRundown(Item)`, `NewsLead`, `ContentList(Item)`, `ResourceGrid`, `StatLine`, `EventRow`, `StatusRow`. Ported from the approved TENSOR intranet prototype; landed 2.8.0. HAR-2030: `SearchBar` renders `.uix-searchbar` (label, icon, clear, Enter / Escape, `md` / `lg`, submit button). HAR-1370: `EventRow` `weekday`, `year`, `time` in the tile, `dateTime` (a `<time>`), `media` (a 4:3 thumbnail, under the text on a phone). |
| DisplayPreferences | display-preferences.css | ✓ `DisplayPreferences` | Beta | no | HAR-1372: also `ThemeSwitcher`, `useDisplayPreferences`, `displayPreferencesScript`; the tokens read `data-contrast`, `data-text-scale`, `data-motion`, `data-transparency`, `data-density` on `<html>`. |
| Drawer | drawer.css | ✓ `Drawer` | Stable | no | Overlay. HAR-2029: `dirty` asks "Discard changes?" (anchored, focus on Keep editing) on Escape, ×, backdrop and `DialogClose`; `pending` blocks them. |
| FileUpload | file-upload.css | ✓ `FileUpload` | Beta | no | Exported (checked at 01d93ae). |
| Flow | flow.css | ✓ `Flow` | Beta | no | Also `FlowNode`; presentational graph shell with explicit state text and consumer-owned geometry. |
| Form | form.css | ✓ `Field` | Stable | no | Also `ToggleRow`, `Fieldset` and `FormGrid` / `FormGrid.Item` (PERSOx HAR-4236). Forms error recovery (UIx enterprise UX study, First five #2; spec `archive/UIx/Docs/specs/2026-11-20-form-errors.md`): `ErrorSummary` over `.uix-validation-summary`, `useFormErrors`, `useErrorTitle` / `errorTitle`, `Field` `errorAnnounce` / `errorPrefix`, `useLeaveGuard`, `ConflictNotice` + `mergeRecordConflict`. Follow-ups: SaveStatus dirty state (`queued` landed in HAR-3761), a submit-error taxonomy, Alert side actions at 320 px. |
| Heartbeat | heartbeat.css | ✓ `Heartbeat` | Beta | no | The pulsing status dot (`live`, `idle`, `warning`, `danger`), decorative unless labelled; also `LiveIndicator` (dot + state text). Landed 2.32.0 (HAR-1606). |
| Inbox | inbox.css | ✓ `Inbox` | Beta | no | Also `InboxList`, `InboxItem`, `InboxDetail`. ITSM capability; recently landed. |
| Icon | icon.css | ✓ `Icon` (`@tensor_1/react/icons`) | Beta | no | 237 Lucide glyphs (ISC) as tree-shakeable `<Name>Icon` components plus a name-based `Icon`; sized by `--uix-icon-*`, decorative unless labelled. Landed 2.29.0 (HAR-996). |
| InlineEdit | inline-edit.css | ✓ `InlineEdit` | Beta | no | A value edited in place: the value is a button, the editor has Save and Cancel, Enter / Escape, pending and error states, focus returns to the value. Custom editors through `renderEditor`. Landed 2.36.0 (HAR-1381). HAR-1833: any value type (`equals`, `renderView`), `commit` explicit / blur / change, controllable `editing` and `draft`, `renderError` with retry, `onStateChange`, `trigger="icon"`, `readOnlyReason`; pending shown after 300 ms; the stylesheet is in the bundle at last. |
| Input | input.css | ✓ `Input` | Stable | no | Also `InputGroup`. |
| Kanban | kanban.css | ✓ `Kanban` | Beta | no | Also `KanbanColumn`, `KanbanCard`. Capability; recently landed. |
| Kbd | kbd.css | ✓ `Kbd` | Beta | no | Also `KbdCombo` (platform-aware ⌘/Ctrl glyphs, spoken key names). Landed 2.27.0 (HAR-1361). HAR-2031: `KeyShortcut`, `ariaKeyShortcuts`. Shortcut registry (2026-11-20): `KbdCombo` `shortcutId` and sequences (G then I). |
| Label | labels.css | ✓ `Label` | Stable | no | Exported as `Label` (from `labels.css`). |
| LicensePositionBar | license-position-bar.css | ✓ `LicensePositionBar` | Beta | no | Meter + status recipe with explicit over-entitlement state. |
| Lightbox | lightbox.css | ✓ `Lightbox` | Beta | no | Full-screen media viewer (HAR-1367). HAR-1826: toolbar `actions`, `renderOverlay` in the picture's own box, keys the consumer claims (`onKeyDown`, `onEscapeKeyDown`); no counter for a single item. |
| Link | link.css | n/a | Beta | no | Quiet-link CSS contract; also consumed by the `RelatedLinks` composition. In-text prose links keep the base blue + underline (WCAG 1.4.1). |
| List | list.css | ✓ `List` | Stable | no | Also `ListItem`. HAR-5577: `ListItem href` / `renderLink` (the title is the row link), `chevron`, `action` (a fixed trailing slot, `List actionWidth`); controls in `leading` / `meta` / `trail` stay usable; `href` without `title` is no link; `List roving` keeps the row the one stop and Enter follows its link. |
| MatchReview | match-review.css | ✓ `MatchReview` | Beta | no | Descriptor-driven candidates, individual decisions, and bulk review. HAR-1369: `fieldMode="adopt"` (compare table, a checkbox per differing field, `onAdopt(candidateId, fieldIds)`, provenance disclosure; stacks per field on a phone). |
| Media | media.css | absent | Planned | no | Planned wrapper (presentational). |
| Menu | menu.css | ✓ `Menu` | Beta | no | APG menu button on the kit `Popover`; also `MenuItem` (link items, shortcut, danger), `MenuGroup`, `MenuSeparator`. Landed 2.27.0 (HAR-1359). 2.32.0 (HAR-1629): `MenuItemRadio`, `MenuItemCheckbox`, `MenuRadioGroup`, `id` / `data-*` on items, Escape on the trigger, capped to the viewport. HAR-2031: a key-name `shortcut` renders `KbdCombo` and sets `aria-keyshortcuts`. |
| Meter | meter.css | ✓ `Meter` | Beta | no | `MeterTone`. Recently landed. |
| MetricInput | metric-input.css | ✓ `MetricInput` | Beta | no | Formatted numeric input with unit and bounded step controls. |
| Modal | modal.css | ✓ `Modal` | Stable | no | Overlay; `useDialog` hook; also generic `ConfirmDialog` and `PromptDialog`. HAR-2029: `dirty` / `pending` as on Drawer, and `DialogClose`. `closeButton={false}`. `SessionTimeout` + `useSessionTimeout` (UIx enterprise UX study #24; WCAG 2.2.1 / 2.2.6): warning with a countdown, Stay / Sign out, drafts kept at the end. Follow-up: sharing one session's clock across tabs. |
| NotificationCenter | notification-center.css | ✓ `NotificationCenter` | Beta | no | PERSOx HAR-4196: bell trigger with host-owned unread count badge (`99+` cap), non-modal dialog panel, arrow-key navigation, Escape focus return, error/loading/empty states, full-width phone layout below 480 px; `UixLabelsProvider` `notificationCenter`. |
| OrgChart | org-chart.css | ✓ `OrgChart` | Beta | no | Reporting lines as a top-down chart of person cards (photo or initials, name, title, team, location, direct-report count as the expand control); `loadChildren` on expand with loading and retry rows, `revealId` for search, leaf rows stacked, zoom / Fit / pan, an indented list below 48rem of its own width; WAI-ARIA tree keys that follow the picture. `OrgChartNode`, `OrgChartLabels`. Landed with HAR-1807. |
| PageHeader | page-header.css | ✓ `PageHeader` | Stable | no | Layout header. HAR-1815: `size="display"`, the staff type preset. |
| Pagination | pagination.css | ✓ `Pagination` | Stable | no | Data-display control. HAR-5577: the cursor `summary` is a polite live region (`announceSummary={false}` when something around it announces). |
| Peek | peek.css | ✓ `Peek` | Stable | no | Side-peek overlay. |
| Pipeline | pipeline.css | ✓ `Pipeline` | Beta | no | Also `PipelineStage`; compact bar and detailed scrollable operational rail. |
| Popover | popover.css | ✓ `Popover` | Beta | no | Overlay; recently landed. |
| Progress | progress.css | ✓ `Progress` | Beta | no | Recently landed. |
| Prose | prose.css | ✓ `Prose` | Stable | no | Also `Note` (`NoteTone`). |
| Radio | radio.css | ✓ `Radio` | Stable | no | Also `RadioGroup`. 2.36.0 (HAR-1373): `RadioCard` and `RadioGroup variant="card"` (title, description, media). |
| Reactions | reactions.css | absent | Planned | no | Planned wrapper (presentational). |
| RelationshipGraph | relationship-graph.css | ✓ `RelationshipGraph` | Beta | no | Bounded deterministic SVG with accessible equivalent list and traversal. HAR-1639: edge `variant` (dashed) / `tone` / `description`, node `tone`, legend `tone` / `shape` / `variant`, `revealId` (into view without focus), `markRoot` (no root border without `rootId`), `controls="none"` in the radial layout too, edge labels moved apart in a dense column, nodes describe their relationships, skip edges (across columns) solid in a channel under the crossed columns and never flagged as a cycle. HAR-1387: verified at CMDB sizes (300 / 600 items, no force layout needed); pans and zooms move only the stage. |
| RuleBuilder | rule-builder.css | ✓ `RuleBuilder` | Beta | no | Declarative nested conditions-to-actions editor and model helpers. |
| SchedulingCalendar | scheduling-calendar.css | ✓ `SchedulingCalendar` | Beta | no | Month/week/agenda schedule in one explicit zone: band, status and markers per item, spans drawn once per week row, named windows, consumer-owned counts. HAR-983: `view="day"` with `resources` is one column per resource (`resourceSpans` free / booked / off; no span is "no schedule", never free), `slotMinutes`, `dayStart` / `dayEnd`, `onSelectSlot`, `selectedSlot`, sticky gutter and heads, one tab stop with arrow keys, skeletons on first load and dimmed spans on a refetch, a list below `resourceListBelow`. |
| SchedulingTimeline | scheduling-timeline.css | ✓ `SchedulingTimeline` | Beta | no | Lanes of bars on a zoned time axis in collapsible groups; sub-rows packed by `packLanes`; one neutral, patterned window per overlay, limited to its lanes; proposal-based moves (`onProposeMove`), step commits (`onMoveItem`), resize only with `onResizeItem`; virtualised rows; sub-ticks; pure model helpers. Landed with HAR-1364, service lanes with HAR-1521. |
| Segmented | segmented.css | ✓ `Segmented` | Beta | no | Also `SegmentedOption`. HAR-1380: `selection="link"` (a named nav of links, `aria-current="page"`) and the `LocaleSwitcher` convenience. |
| SortableList | sortable-list.css | ✓ `SortableList` | Beta | no | HAR-1375: a list the person reorders: grip (pointer drag), Move up / Move down always present, Alt+↑ / Alt+↓, focus kept, polite announcement. Shares `reorder.ts` (`placeId`, `useRowDrag`) with ViewMenu, SavedViewMenu and NavFavourites. |
| Select | select.css | ✓ `Select` | Stable | no | Form primitive. |
| ShortcutSheet | shortcut-sheet.css | ✓ `ShortcutSheet` | Alpha | no | The shortcut registry (enterprise UX study, roadmap #1; spec `archive/UIx/Docs/specs/2026-11-20-shortcut-registry.md`): `ShortcutProvider`, `useShortcut`, `ShortcutScope`, `useShortcuts`, `useShortcutPreferences`, `useShortcutKeys`; scopes, sequences, Mod per platform, typing/IME/modal suppression, conflicts, the character-key switch and remaps (WCAG 2.1.4), the `?` sheet. Follow-ups: a built-in pending-sequence hint (#30), row selection keys (#12), a versioned shortcut map. |
| Sidebar | sidebar.css | ✓ `Sidebar` | Stable | no | Also controlled `NavGroup`, rail mode, `SidebarSection`, `NavItem`, and `SubNavItem`. HAR-1371: `actions`, `search`, `footer` slots and `AccountMenu`. |
| Sla | sla.css | ✓ `SlaTimer` | Alpha | no | SLA clock (enterprise-UX study #17; spec `archive/UIx/Docs/specs/2026-11-20-sla-timer.md`): time left or over in a queue cell or a record header, up to three thresholds (warning 75 %, urgent 90 % by default), pause with reason, the server's breach, met. Shape plus colour per level, red only at the breach; re-renders on its minute, not in a hidden tab; `announce` opt-in. `slaStatus` / `slaSortValue` sort a queue column. Follow-up: TENSOR adoption (ADR-0054 column and rail). |
| Slider | slider.css | absent | Planned | no | Planned wrapper (interactive — needs real logic). |
| Spinner | spinner.css | ✓ `Spinner` | Stable | no | Feedback. |
| Stat | stat-tile.css | ✓ `Stat` | Stable | no | Exported as `Stat` (`StatTrend`). HAR-1563: `trend.sentiment`; toned tiles keep a neutral border. HAR-1803: a link tile shows a chevron at rest. |
| States | states.css | ✓ `EmptyState` | Stable | no | Also rich page/drawer variants, `ErrorState`, `ForbiddenState`, `NotFoundState`, `LoadingState`, `Skeleton`, and `AsyncOperationStatus`. |
| StatusPill | status-pill.css | ✓ `StatusPill` | Stable | no | `PillTone`, `PillTreatment`. HAR-1563: `treatment` `soft` (`filled` alias) / `dot` / `outline`, tone `progress`. |
| Stepper | stepper.css | absent | Planned | no | The numeric −/+ stepper (not a wizard; that is `Steps`). `MetricInput` covers bounded numeric entry today. |
| Steps | steps.css | ✓ `Steps` | Beta | no | Also `Step`; ordered list, state in text (complete/current/upcoming/waiting/error), navigable steps, stacks below 40rem. Landed 2.27.0 (HAR-1362). 2.32.0 (HAR-1628): `progress={false}` for numbered sections that hold content. |
| Switch | switch.css | ✓ `Switch` | Stable | no | Form primitive. |
| Table | table.css | ✓ `Table` | Stable | no | Family: `TableWrap`, `Th`, `Td`, `Tr`, `BulkBar`, `RowActions`, etc.; `useTable` + `table-engine`. HAR-5577: `TableWrap flush` (automatic as the direct content of a Card or framed section body; `flush={false}` keeps the frame), `CellLink` (`tone="link"`), wide tiers `.uix-col--w-2xl` / `-3xl` (`COLUMN_WIDE_TIERS`), `.uix-col--grow` / `.uix-col--fit`, the sort arrow hidden at rest on pointer devices only. |
| TableToolbar | table-toolbar.css | ✓ `Chip` | Stable | no | CSS support for Table and the exported `FilterPopover` composition. Also home of `.uix-chip`: React `Chip` (toggle, removable, link, "+ add") and `ChipGroup` landed 2.27.0 (HAR-1360). `FilterEditor` (HAR-1365) gained `tags` and `date` (on / before / after / between) kinds, `resolveLabels` for restored reference ids and Enter-applies in every kind in HAR-1832. |
| DataWorkspace | data-workspace.css | ✓ `DataWorkspace` | Beta | no | HAR-1388, ADR-0005: the generic presentation half of the products' data tables over Table / TableWrap refreshing / SavedViewMenu / ViewMenu / Chip + FilterEditor / SearchBar / BulkBar / Menu / Pagination; the product keeps registry, URL state, fetching, PII. Action panel (2026-11-20, roadmap #10): `getRowActions` — Enter runs the row's primary action, Ctrl/⌘+K opens an `ActionPanel` anchored to the row (every action with its keys, searchable, destructive last and confirmed or undoable), a second press reaches the palette; row keys in the rows' scope; also `ActionPanelScope` for any item. HAR-5577: `flush`, column `size` (`'grow'` or `'fit'`) (fit measured in a fixed layout and re-measured on resize, font load and content change), the pager range announced by one live region that stays mounted through loading. |
| Tabs | tabs.css | ✓ `Tabs` | Stable | no | Also `Tab`. |
| TagInput | tag-input.css | ✓ `TagInput` | Beta | no | Type-to-add chips (Enter, comma, paste), suggestions in a top-layer list, refusals with a reason (duplicate, `validate`, `maxTags`), keyboard between the field and the chips, one hidden value per tag. Landed with HAR-1377. |
| TaskChecklist | task-checklist.css | ✓ `TaskChecklist` | Beta | no | PERSOx HAR-4186: structured task list with consumer-owned state pills, overdue warning pill, assignee, due date, evidence, read-only system marker, 44 px action buttons, and polite live progress line; `UixLabelsProvider` `taskChecklist`. |
| TaskTray | task-tray.css | ✓ `TaskTray` | Alpha | no | Background-task tray (phone-OS study, Tier 1 item 5; spec `archive/UIx/Docs/specs/2026-11-20-task-tray.md`): a pill counting running tasks that opens into a list with step, progress, Cancel and a result action. Also the imperative store `tasks` (`start`/`run`, `createTaskStore`, `createTaskApi`). Follow-ups: an inline placement for a top bar; the Toaster above the tray at phone width. |
| Textarea | textarea.css | ✓ `Textarea` | Stable | no | Form primitive. |
| Timeline | timeline.css | ✓ `Timeline` | Beta | no | Also `TimelineItem`. Recently landed. |
| Toast | toast.css | ✓ `Toast` | Stable | no | Also `Toaster` (`ToastTone`). |
| Tooltip | tooltip.css | ✓ `Tooltip` | Stable | no | Overlay/feedback. HAR-2031: `shortcut` (keys in the bubble). HAR-2416: the keys are said once, in the trigger's description; no `aria-keyshortcuts`. HAR-2415: an Escape that closes the bubble does not reach a Drawer or Modal around it. |
| Tree | tree.css | ✓ `Tree` | Stable | no | Capability; `TreeNodeData`. 2.36.0 (HAR-1382): `hasChildren` and `loadChildren` (children loaded on expand, with a loading row and an error row with Retry). |
| Typography | typography.css | n/a | Stable | no | Foundation type styles (applied via classes); no standalone wrapper by design. |
| UtilityBits | utility-bits.css | n/a | Stable | no | CSS-only utilities (`.uix-stack`/`.uix-cluster` etc.); no standalone wrapper by design. |
| ViewMenu | view-menu.css | ✓ `ViewMenu` | Beta | no | Controlled density/row/column presentation with its own surface; column rows grip · checkbox · name · ⋯, `onReorder(orderedIds)` (full list), required columns; also `SavedViewMenu` (titled sections, grip · name · overflow rows, `onReorder` within a section). |

## Notes

- **Composer** (`Composer`/`ComposerBar`) and the `Field`, `StarButton`, `NavFavourites`, `RelativeTime`,
  `RelatedLinks`, `ToggleRow`, `CollapsibleSection`, dialog, table-control, and detail-page React exports have no
  dedicated CSS file of their own (they reuse `comments.css` / `form.css` / `sidebar.css` styling), so they are not
  rows above. They are, however, real exports in `@tensor_1/react` — see `packages/react/src/index.ts`.
- The **9 currently-planned presentational wrappers** are stepper, reactions, attachment, audit-log,
  notification-center, sla, heartbeat, media and lightbox (contact-card got its `ContactCard` with HAR-1379). In addition, calendar, file-upload
  and slider remain Planned; those need real behaviour, not just a class wrapper (tag-input got its `TagInput` with HAR-1377). Kbd, Steps and
  Menu gained wrappers in 2.27.0 (the UIx reuse remediation, HAR-1346).

## Motion and feedback kit

The motion contract (tokens, the `check-motion.mjs` gate, the reduced-motion and hover policy, overlay
timing) landed in HAR-2578, work package 1 of the motion rollout. The canonical vocabulary is the docs
Foundations → Motion page; the plan is TENSOR `Docs/plans/2026-10-22-motion-and-micro-interactions.md`.
Work package 2 (the feedback kit, HAR-2579) **shipped** in 2.47.0–2.49.0. The Motion page lists each
primitive under “Which motion for which state change”; the shape column is the contract it keeps.

| Primitive | Answers | Shipped as | Shape |
|---|---|---|---|
| Delayed-pending hook | Is it working? | `useDelayedPending`, `Button loading` | Drives `Spinner` / `Button loading` / `LoadingState` / `SaveStatus`: show after 300 ms, hold at least 500 ms. |
| `Button` success / error state | Did it work? | `Button result` / `resultLabels` | Label out, then result in (text never over text), held 1.5 s, announced through `aria-live`. |
| `BusyRegion` + Table `refreshing` | Is it working? | `BusyRegion`, `TableWrap refreshing` | Keep previous rows, dim, top indeterminate bar, `aria-busy`. |
| Optimistic helper | Did it register? | `useOptimisticValue` | `useOptimistic`-style, with a visible rollback that says what was restored. |
| `ChangeHighlight` / `.uix-changed` | What changed? | `ChangeHighlight`, `useChangeHighlight` | A tint on the changed row or field that fades over `--uix-dur-change`; a steady outline under reduced motion. Sibling of `.uix-arrival`. |
| List enter / exit / reorder (FLIP) | Where did it go? | `MotionList` | Opacity plus ≤ 8 px travel; exit collapses on transform before the gap closes. |
| `Count` | What changed? | `Count` | One tick on change, never a loop; no tweened numbers in dense tables. |
| `SuccessState` / receipt | Did it work? (a rare peak) | `SuccessState` | One success mark, then “what happens next”. |
| Disclosure expand (`CollapsibleSection`) | Where did it go? | `CollapsibleSection` | Transform/opacity, never height. The one exception is a sidebar group: it opens and closes in height (`grid-template-rows`) over `--uix-dur-disclosure` (350 ms), the operator's 2.60 animate-ui pick, allowed by a `motion-allow` note in `sidebar.css`. |
| Sliding tab indicator | Where did it go? | `useSlidingIndicator` (Tabs, Segmented, Sidebar) | The active indicator moves between items over `--uix-dur` (160 ms); keyboard and reduced motion jump. |
| Drag affordances | Did it register? | `[data-uix-drag]`, `.uix-drop-line`, `settleDrop` (`drag.css`) | Lift on grab, drop target and line, settle ≤ 200 ms, with a keyboard alternative. |
| Surface morph (view transitions) | Where did it go? | `useViewTransition` (DataWorkspace Maximize, DashboardCanvas pointer drop) | An occasional surface glides between two states: the box on `--uix-ease-glide` over `--uix-dur-glide` (280 ms), the pictures swapping in `--uix-dur`, never scaled. Keyboard, reduced motion and browsers without the API change at once; never on a 100×-a-day path (a queue row opening its Peek, a tab); a record opened now and then may morph. |
