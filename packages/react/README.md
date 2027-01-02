# @tensor_1/react

Thin React wrappers over the UIx v2 CSS component library — every component is driven by the [`@tensor_1/tokens`](https://www.npmjs.com/package/@tensor_1/tokens) `--uix-*` contract.

## Install

```sh
npm i @tensor_1/react @tensor_1/tokens
```
Peer deps: `react` / `react-dom` (`^18` or `^19`). Install `echarts` only when using a chart entry, and the Tiptap/`marked`/`emojibase-data` peers only for `./rich-text` and `./emoji` (see below).

## Use

Load the token CSS once (see [`@tensor_1/tokens`](https://www.npmjs.com/package/@tensor_1/tokens)), then import components:

```tsx
import { Button, Card } from "@tensor_1/react";

export default function Example() {
  return (
    <Card>
      <Button>Save</Button>
    </Card>
  );
}
```

Charts (ECharts) live behind separate tree-shaken `echarts/core` entries so they stay out of the main bundle:

```tsx
import { Chart, registerChartExtensions } from "@tensor_1/react/chart";
```

`@tensor_1/react/chart` registers `BarChart`, `LineChart`, `PieChart`, `ScatterChart`, and standard components on `echarts/core` (use `registerChartExtensions([...])` if a route needs an extra series like `GaugeChart` or `HeatmapChart`). For common line, bar, and pie charts, the even leaner preset is available at:

```tsx
import { Chart } from "@tensor_1/react/chart/preset";
```

See [`Docs/bundle-optimization.md`](../../Docs/bundle-optimization.md) for modular CSS imports, Next.js webpack `Buffer` polyfill removal, and before/after bundle budgets.

Both chart entries also export `ChartMetric`, `ChartLegend`, and `ChartLegendItem` for consistent analytical card
chrome. `Chart` supports `headerAction`, `footer`, `loading`, `empty`, and an accessible table equivalent. For
workflow surfaces, the main entry exports `Pipeline`/`PipelineStage` (compact or detailed operational rail) and
`Flow`/`FlowNode` (consumer-owned graph geometry with explicit text states).

Large fixed-height tables can use `useVirtualRows(rows, { rowHeight })`; attach its `containerRef` to
`TableWrap` and render the returned row window between spacer rows.

`PageHeader` keeps complete record names readable in a narrow container: long words wrap,
including a title passed as a React node, while the help control stays beside the heading
and actions can move below it. Set the document's `lang` for language-aware hyphenation;
no consumer CSS override or plain-string-only title is needed. The default and display
presets are exercised with German names, help and actions in the live specimen at
`tests/page-header/harness.html` (build it with `node tests/page-header/build.mjs` and
serve the repo with `npm run serve:styleguide`). The browser regression checks the title's
text fragments as well as page width, so clipping by an ancestor cannot hide an overflow.

## Page rules: a gate for how pages use the kit (2.65.0)

The package ships `uix-page-rules`, a dependency-free checker for the page-level rules from
the TENSOR UI council climbs:

- severity through `severityTone`, never a generic map that turns "high" red;
- no mid-word breaks;
- no page title said twice;
- row menus named for their row;
- no comma-joined lists in cells;
- no raw buttons, tables or form controls;
- no literal font sizes.

Add a `uix-page-rules.config.json`, seed the shrink-only baseline once
(`npx uix-page-rules baseline --seed`) and run `uix-page-rules` as a required CI step. Setup,
rules and exit codes: [`page-rules/README.md`](page-rules/README.md).

## Rich text, markdown and emoji

Three optional entries (RTE-01). None of them is imported by the root entry.

| Entry | Exports | Needs |
|---|---|---|
| `@tensor_1/react/markdown` | `Markdown`, `parseMarkdown`, `parseInline`, `plainText`, `defaultMarkdownIsSafeUrl` | nothing (server-component safe: no hooks, no `"use client"`) |
| `@tensor_1/react/rich-text` | `RichTextEditor`, `RichTextEditorFallback`, `roundTripMarkdown`, `DEFAULT_RICH_TEXT_LABELS`, `emojiImageFileName` | the optional peers below (`@tiptap/extension-emoji` and `EmojiPicker` load dynamically on demand) |
| `@tensor_1/react/emoji` | `ReactionPills`, `ReactionBar`, `EmojiPicker`, `loadEmojiData`, `buildEmojiData`, `searchEmoji`, `canRenderEmoji`, `emojiImageFileName`, `normalizeEmojiImageBaseUrl` | `emojibase-data` (dynamic import on first open; zero data for `ReactionPills`) |

Install the optional peers at exactly the versions `@tensor_1/react` declares (`npm view @tensor_1/react peerDependencies`):
`@tiptap/core`, `@tiptap/pm`, `@tiptap/react`, `@tiptap/starter-kit`, `@tiptap/markdown`, `@tiptap/extension-list`,
`@tiptap/extension-table`, `@tiptap/extension-image`, `@tiptap/extension-emoji`, `@tiptap/extensions`,
`@tiptap/suggestion`, `marked`, `emojibase-data` — all MIT. Styles ship in `@tensor_1/tokens` (`.uix-rich-text`,
`.uix-prose`, `.uix-emoji-picker`, `.uix-reactions`); the editor injects no `<style>` at runtime.

```tsx
import { RichTextEditor } from "@tensor_1/react/rich-text";
import { Markdown } from "@tensor_1/react/markdown";

<RichTextEditor value={body} onChange={setBody} aria-labelledby="body-label" features="full" maxLength={20000} />;
<Markdown resolveImageSrc={(src) => (isOurImage(src) ? withBasePath(src) : null)}>{body}</Markdown>;
```

**Markdown is the stored format, and the editor never rewrites it silently.**
`onChange` fires only for user edits, never on mount or when `value` changes from outside. Blocks the user did not
touch keep their exact source bytes, including their spacing, list markers, table alignment, CRLF line endings,
`{{variables}}`, umlauts and emoji ZWJ sequences. Only edited blocks are re-serialized, and their text is escaped
only where a markdown reader would misread it (`Tom & Jerry` and `snake_case` stay as typed). Raw HTML is never
interpreted; it stays literal text. The one exception is `<br>`, which is read as a line break because GFM table cells have no other way to hold one. Gate your own content with the same pipeline, which runs without a DOM:

```ts
import { roundTripMarkdown } from "@tensor_1/react/rich-text";
for (const doc of corpus) expect(await roundTripMarkdown(doc.body)).toBe(doc.body);
```

Pass the markdown from `onChange` back as `value` in the same update, as React state does. The editor treats any
other `value` as an outside change and replaces its content.

Markdown cannot represent everything a user can type. When the editor re-serializes an edited block:

- Leading spaces on a line are dropped.
- Tabs in list items and table cells, and runs of spaces in table cells, become single spaces.
- A line break inside a checklist item is saved as a new paragraph of that item.
- Reference definitions (`[id]: url`) are kept. If their surrounding block is deleted, they move to the end.

Editor props: `features` (`full` / `comment` / `template`), `headingLevels` (limits the toolbar and input rules;
existing headings at other levels keep their level), `onUploadImage` (enables the image button and image paste/drop in
every preset), `imagesUnavailableReason` (status-line text when an image is pasted or dropped while images are off;
default label `imagesUnsupported`, "Images can't be added here."; a paste that also carries text stays a text paste),
`isSafeUrl`, `resolveImageSrc` (its return value is used verbatim), `onSubmitShortcut` (Ctrl/Cmd+Enter), `emoji`,
`emojiImageBaseUrl`, `maxLength` (counter; over the limit sets `aria-invalid`), `placeholder`, `disabled`, `readOnly`,
`labels` (every string, placeholders `{count}` `{max}`), `emojiPickerLabels`, `emojiLocale`, `id`, `name` (adds a
hidden input), ARIA props, `variant` (`field` / `composer`, which renders in `Composer` with the toolbar in `ComposerBar`),
`toolbarEnd`, `minRows`, `className`, `onBlur`. Markdown shortcuts (`## `, `- `, `1. `, `[ ] `, `> `, triple backtick)
work in every preset; the toolbar is one tab stop with arrow-key navigation and wraps its groups onto more rows on narrow screens.
`RichTextEditorFallback` takes the same props and renders a plain textarea, for loading and error-boundary states.

**Mentions (`onMentionSearch`).** Pass `onMentionSearch(query)` and typing `@` opens a "People" list of the
candidates it answers (`{ id, label, description? }`, at most 20, ids of letters, digits and `_ . -` only). The
product owns the query and who may be mentioned; UIx never fetches. Arrow keys move, Enter or Tab picks, Escape closes
and keeps the typed text; while the answer is pending, empty or failed the list is a status line
(`mentionSearching`, `mentionEmpty`, `mentionFailed`), never an empty listbox. A pick becomes one token (selected and
deleted as a unit) drawn with `.uix-mention`, stored as `@[Name](mention:<id>)` with `[`, `]` and `\` in the name
escaped. The token is part of the schema in every editor, so stored mentions survive load → edit → save byte-exact; it
is never a link, so `isSafeUrl` neither sees nor drops it. `Markdown` draws the same token and takes
`resolveMention(id, storedName)` for a current or masked name. `findMentions(markdown)`, `formatMention`,
`readMention` and `isMentionId` (from `@tensor_1/react/markdown` and `/rich-text`) read and write the form on a
server; code spans and blocks hold no mentions.

```tsx
<RichTextEditor value={md} onChange={setMd} onMentionSearch={(q) => api.people.search(q)} labels={{ mentionSuggestions: t('people') }} />
<Markdown resolveMention={(id, stored) => nameOf(id) ?? stored}>{md}</Markdown>
```

**No network access.** The editor, picker and reaction bar make no requests. `@tiptap/extension-emoji` is configured
with a list stripped of its CDN `fallbackImage` URLs and GitHub image emoji (`forceFallbackImages: false`), and the
emoji dataset is a bundled dynamic-import chunk. A jsdom egress test guards this.

**Emoji fallback images (`emojiImageBaseUrl`).** Unset by default, which means native emoji only; UIx ships no image
set. On clients without a colour emoji font (VDI, thin clients), pass a same-origin folder (`"/static/emoji"` or
`"./emoji"`). Values with a scheme or `//` are ignored, with a development warning. Emoji the device cannot draw then
render as `<img class="uix-emoji-img" src="{base}/{file}" alt="{emoji}">`. `{file}` is every code point of the emoji
in lowercase hex, joined with `-`, keeping `fe0f` and `200d`:

| Emoji | File |
|---|---|
| 👍 | `1f44d.png` |
| ❤️ | `2764-fe0f.png` |
| 👩‍💻 | `1f469-200d-1f4bb.png` |
| 👍🏽 | `1f44d-1f3fd.png` |
| 🇩🇪 | `1f1e9-1f1ea.png` |

Image sets that drop `fe0f` from file names (Twemoji, for example) need copies under the full name.
`emojiImageFileName(emoji)` generates the mapping.

`EmojiPicker` (`onSelect`, `trigger`, `locale: 'en' | 'de'`, `labels`, `quickPicks`, `emojiImageBaseUrl`,
`loadData`) searches localized names, remembers recent picks in `localStorage` and loads its data on first open.
`ReactionPills` (`reactions`, `onToggle?`, `disabled`, `labels`, `emojiImageBaseUrl`) renders existing `aria-pressed`
chips with zero `EmojiPicker` or `emojibase-data` overhead.
`ReactionBar` (`reactions`, `onToggle`, `disabled`, `quickPicks`, `labels`, `pickerLabels`, `locale`,
`emojiImageBaseUrl`) composes `ReactionPills` and dynamically imports `EmojiPicker` only when the user opens the
add-reaction picker.

## Avatar image sizing

`<Avatar src="...">` defaults `<img>` to `loading="lazy"`, `decoding="async"`, and intrinsic `width`/`height` matching
the rendered size (`sm` 24px, `md` 32px, `lg` 44px, `xl` 64px, `2xl` 96px, or numeric `size`). Pass `loading="eager"`
for above-the-fold LCP avatars, and serve source images at **`<= 2x` display px** (`sm` ≤48px, `md` ≤64px, `lg` ≤88px,
`xl` ≤128px, `2xl` ≤192px).

## UIX-V3 capability components

Phase 46.9 adds eleven controlled, domain-neutral components:

- Authoring: `RuleBuilder` and `BuilderCanvas`.
- Time: `SchedulingCalendar` and `DateRangePicker`.
- Relationships and review: `RelationshipGraph` and `MatchReview`.
- Configuration: `MetricInput`, `LicensePositionBar`, `BrandProfiles` (also
  `BrandProfileEditor`), `DiffViewer`, and `ColorPicker`.

Their serializable helpers are exported from the main entry as well: immutable
rule-tree operations, calendar/time-zone helpers, bounded graph layout and
traversal, three-way JSON diffing, metric parsing/stepping, color conversion and
contrast checks, plus brand-profile apply/restore helpers. No graph or date
runtime dependency is required.

### RelationshipGraph layouts

`RelationshipGraph` has two layouts:
- `radial` (the default): a small neighbourhood ringed around the selection.
- `layered` (ADR-0003): reads left to right by distance from `rootId`.

Layered mode draws shared nodes once, marks cycles, collapses leaf fan-outs into clusters and labels edges. It adds structural keyboard traversal (←/→ along edges, ↑/↓ in a column, Home, End), pan and Ctrl/⌘-wheel zoom.

```tsx
<RelationshipGraph
  layout="layered"
  rootId={root.id}
  nodes={nodes}            // { id, label, type?, description?, depth? }
  edges={edges}            // { id, source, target, type?, label?, arrow?, emphasis? }
  labels={translatedLabels} // Partial<RelationshipGraphLabels>
  renderNode={(node) => <MyNodeBody node={node} />}
  nodeAriaLabel={(node) => `${node.label}, ${riskText(node)}`}
  onSelect={openPeek}
  height="clamp(360px, 60vh, 640px)"
/>
```

Rules the component cannot enforce for you:

- **Whatever `renderNode` / `renderCluster` shows must also be in the accessible name.** Pass `nodeAriaLabel` whenever the node body carries meaning beyond `label`, `type` and `description`.
- **Keep the equivalent list.** `showList={false}` is allowed only when the same labelled region renders a complete equivalent: every node, its relations and its state.
- **Dimming is not a signal.** `dimmedNodeIds` must be accompanied by text that says what is dimmed and why.
- **Localise everything.** Every visible and announced string comes from `labels`; the English defaults live in `DEFAULT_RELATIONSHIP_GRAPH_LABELS`.

**Map controls (`controls`, `initialView`).** The default `controls="full"` is the labelled toolbar above the map. `controls="compact"` is the map convention: an icon cluster in the map's bottom-right corner (zoom in, zoom out, fit, reset, full screen, each with a tooltip) and the zoom level beside it; drag pans, Ctrl/⌘ + wheel or a pinch zooms around the pointer, and a plain wheel keeps scrolling the page and briefly says how to zoom. The map itself takes keyboard focus: arrow keys pan (on an item they still move between items), `+` and `−` zoom, `0` resets and Escape leaves full screen. Full screen covers the page (the page behind does not scroll) and there a plain wheel zooms. `controls="none"` draws nothing; drag, pinch and Ctrl/⌘ + wheel still work. `initialView="fit"` opens with every item in view (down to the 40 % minimum) instead of the 75 % readability floor, and Reset returns to it. With `controls="compact"` the hint, the zoom level and the cluster sit in a band along the map's bottom edge; the map ends at the band, and fit, the first view and Reset leave its height free.

```tsx
<RelationshipGraph layout="layered" controls="compact" initialView="fit" height="clamp(24rem, 62vh, 44rem)" … />
```

Radial mode still shortens long labels to fit its ring, but every node carries its full label in a `<title>`, and the `viewBox` grows to contain every node, including nodes you position yourself. Use `layout="layered"` when the labels matter more than the ring.

### Conversations, save feedback and kept tabs

- **`Comment variant="system"`** marks a product event, such as a status change, apart from people. It has no speech bubble and a `systemLabel` byline (default "System").
- **`Comment avatar={false}`** drops the avatar column (`.uix-comment--bare`), for a comment on a rail that already marks each row, such as a system event in a timeline.
- **`Comment replyTo`** quotes the answered message above the body. Its label comes from `replyToLabel` (default "In reply to"). Mentions in a body use the `.uix-mention` class.
- **`SaveStatus`** shows `idle`, `saving`, `saved` or `failed` for inline edits and autosave. It offers `onRetry` when a save fails, and every string comes from `labels`. The status text sits in a polite live region that stays mounted while idle, so keep one `SaveStatus` mounted and change its `state`. Mounting it only when a save starts means the first announcement is lost. A failed save's sentence wraps inside its container, with the retry beside or under it, so a long refusal stays readable in a narrow footer.
- **`TabPanel keepMounted`** keeps an inactive panel in the DOM, `hidden` and out of the tab order, so switching back keeps its state and data. It is off by default.

```tsx
<Comment variant="system" systemLabel={t('system')} meta={ago}>{t('statusChanged', { to })}</Comment>
<Comment author={name} meta={ago} replyTo={<a href={`#c-${parent.id}`}>{parent.excerpt}</a>} replyToLabel={t('inReplyTo')}>
  {body}
</Comment>
<SaveStatus state={saveState} onRetry={save} labels={{ saving: t('saving'), saved: t('saved'), failed: t('saveFailed'), retry: t('retry') }} />
<TabPanel value="history" keepMounted>{history}</TabPanel>
```

### State feedback: pending, result, refetch (motion standard §2.3, §2.5)

The kit follows one latency ladder: nothing new for the first 300 ms of an action, then a pending
indicator that stays at least 500 ms; an in-place result for 1.5 s. The waits are exported as
`PENDING_DELAY_MS`, `PENDING_MIN_VISIBLE_MS` and `RESULT_HOLD_MS`.

- **`Button loading`** blocks presses at once (`aria-disabled`, `aria-busy`) but looks the same for
  300 ms; then the spinner shows, in the button's full colour, for at least 500 ms. A fast action
  never flashes one. `loadingDelay={0}` shows it at once. Pass `loading`, never only
  `disabled={isPending}`: a greyed-out button says nothing about work.
- **`Button result`** (`'success' | 'error' | null`): when it changes, or an action ends with one,
  the label fades out, then a check and `resultLabels.success` ("Done") or an alert mark and
  `resultLabels.error` ("Failed") shows for 1.5 s (the two texts never overlap), announced politely,
  then returns. Never on the first
  render. The button is always as wide as its widest wording, so nothing beside it moves. Keep the
  prop defined (`null` while there is no result). Say what failed and how to recover somewhere that
  stays (a field error, a toast). Words also come from `UixLabelsProvider` `buttonResult`.
- **`SaveStatus`** waits 300 ms before "Saving…" (`delay`); a fast save goes straight to "Saved".
- **`Spinner delay` / `LoadingState delay`** (`true` = 300 ms) render nothing until the delay has
  passed. To also hold a loader 500 ms once shown, mount it from `useDelayedPending(pending)`.
- **`BusyRegion busy`** and **`TableWrap refreshing`** keep the rows on a refetch (filter, sort,
  page, saved view): the content dims under an indeterminate bar and the region is `aria-busy`.
  Skeletons are for a first load only; keep the previous data while fetching
  (TanStack Query `placeholderData: keepPreviousData`).

```tsx
const assign = trpc.incident.assign.useMutation();
<Button loading={assign.isPending} result={assign.isSuccess ? 'success' : assign.isError ? 'error' : null}
  resultLabels={{ success: t('assigned'), error: t('notAssigned') }} onClick={() => assign.mutate(input)}>
  {t('assignToMe')}
</Button>

const list = trpc.incident.list.useQuery(filters, { placeholderData: keepPreviousData });
<TableWrap refreshing={list.isFetching && !list.isPending}>…</TableWrap>
<BusyRegion busy={feed.isFetching && !feed.isPending}>{items}</BusyRegion>

const showSpinner = useDelayedPending(upload.isPending);
{showSpinner && <Spinner size="sm" label={t('uploading')} />}
```

### What changed: highlight, count, optimistic values (motion standard §2.5, §2.6, §2.8)

- **`ChangeHighlight value={…}`** (or `useChangeHighlight(value)` on your own element, or
  `.uix-changed` on plain markup) tints the element when `value` changes after mount and fades
  the tint; never on the first render; a second change restarts it. `as="tr"` tints the row's
  cells; `variant="ring"` rings something with a colour of its own (a status pill, a star).
  Under reduced motion or forced colours it is a steady outline for the same time. Give it
  words: `announce="Status changed to Resolved by A. Novak"` speaks through a polite region
  (inside the open dialog when there is one). `flashChanged(el)` and `announcePolite(text)`
  are the same pieces for changes that do not flow through a React value.
- **`Count value={n}`** for a badge or stat value: one 4 px tick in the change's direction with
  a fade, tabular figures, `format` for "99+". Never a loop, never a count-up.
- **`useOptimisticValue(serverValue, commit, { onRollback })`** only for reversible, personal
  actions (star, pin, reaction, mark read, display preference, own saved-view order). It shows
  the change at once; if `commit` rejects, the last confirmed value comes back, `rollbacks`
  counts up (flash it with `ChangeHighlight value={rollbacks}`) and `onRollback` lets you say
  what was restored. State transitions, assignment, approvals and priority stay pessimistic.

```tsx
<ChangeHighlight as="tr" value={row.updatedAt} announce={t('rowUpdated', { id: row.id, actor })}>…</ChangeHighlight>
<Td><ChangeHighlight value={row.status} variant="ring"><StatusPill tone={tone}>{label}</StatusPill></ChangeHighlight></Td>
<span className="uix-navitem__badge"><Count value={unread} format={(n) => (n > 99 ? '99+' : String(n))} /></span>

const star = useOptimisticValue(view.starred, (next) => api.star(view.id, next), { onRollback: () => toast.error(t('starNotSaved')) });
<ChangeHighlight value={star.rollbacks} variant="ring" announce={star.rollback ? t('starRestored') : undefined}>
  <StarButton pinned={star.value} label={view.name} onToggle={(next) => star.set(next)} />
</ChangeHighlight>
```

### Lists that move, the success outcome, sliding indicators (motion standard §2.5, §2.8)

- **`MotionList`** (`items`, `getKey`, `renderItem`, `as`): a new item rises 8 px and fades in;
  a removed item stays in place (hidden from assistive tech, `inert`), fades out, and only then
  leaves, so the items below glide up; a re-sort glides (FLIP, transform only). Nothing moves on
  the first render. Focus stays on a moved item and goes to the next item when the focused one
  leaves; focus outside the list is never pulled in. `renderItem` must pass unknown props to its
  element (`<li>`, or a `Tr` with `as="tbody"`).
- **`useDeferredReorder(items, getKey)`**: never re-sort under the pointer. While a mouse is over
  the list or keyboard focus is inside it, a new order waits (content still updates, new rows go
  to the end); `held` says so; the order applies when they leave. Spread `listProps` on the list.
- **`SuccessState`** in `States`: the outcome of a rare journey (a request submitted): a mark
  that draws once, the title (focused on mount for `page` and `full-page`), `reference`,
  `next` (what happens next), `action`. Reduced motion shows the mark at once.
- **Tabs, Segmented**: the line underline, the pill and the lifted segment slide to the chosen
  option on a click (160 ms); a keyboard change and reduced motion jump. Server HTML, forced
  colours and Segmented's link mode keep each option's own mark. `useSlidingIndicator` is the
  hook behind it.
- **`useViewTransition()`**: an occasional surface morphs between two states with the browser's
  View Transitions API. `start(update, { parts, scope, className })` runs `update` in `flushSync`
  while the old picture is held; `parts` (read before and after) pairs elements by key, so a row
  can open into its detail. The box glides on the glide spring (280 ms); the pictures swap in
  160 ms and never scale. The keyboard, reduced motion and a browser without the API get the
  change at once; a second start ends the running one. DataWorkspace's Maximize (from the
  pointer) and a DashboardCanvas pointer drop use it. Never on a 100×-a-day path: a queue row
  opening its Peek, a tab. A record opened now and then (a touch-first list → detail) may morph.
- **CollapsibleSection** opening fades the body in and settles it 4 px (on `::details-content`,
  where supported); an already open section, a keyboard open and closing are instant.

```tsx
const queue = useDeferredReorder(rows, (row) => row.id);
<MotionList {...queue.listProps} as="tbody" items={queue.items} getKey={(row) => row.id}
  renderItem={(row) => <Tr>…</Tr>} />

<SuccessState title={t('requestSubmitted')} reference={<>{req.number} <CopyButton … /></>}
  next={[t('confirmationSent'), t('agentPicksUp')]} action={<ButtonLink href={`/requests/${req.id}`}>{t('viewRequest')}</ButtonLink>} />
```

### Drag affordances (motion standard §2.8)

One set of drag states for every draggable thing (`drag.css`), as attributes so any element can
carry them: `[data-uix-drag="lifted"]` (picked up by the pointer: a little larger, a deeper
shadow), `[data-uix-drag="grabbed"]` (picked up from the keyboard: a dashed ring, no motion),
`[data-uix-drop-target]` (the zone it would land in), `.uix-drop-line` (the gap it would drop
into) and `[data-uix-settle]` (the landing). Reduced motion keeps the states and drops the scale
and the landing.

- **SortableList** and **DashboardCanvas** lift and settle on their own.
- **SortableList `makeRoom`** (EXPERIMENT, not a settled default; phone-OS motion study, Tier 3
  item 16): the dragged row follows the pointer and the rows it passes glide aside by its height
  (`translate` on `--uix-dur` / `--uix-ease-glide`), so a gap shows where it lands; one
  `onReorder` on drop, and a keyboard move glides the two rows. Off by default, and under reduced
  motion it is today's behaviour. It may change or go away.
- **Kanban**: `KanbanCard dragging`, `KanbanColumn dropTarget`, `<KanbanDropLine />` at the gap;
  call `settleDrop(cardElement)` once the card is in its new place.
- **A drag is never the only way (WCAG 2.5.7)**, and a keyboard path alone does not count: every
  drag also works with single clicks. SortableList has Move up / Move down on every row, ViewMenu
  the row's ⋯ menu. A `KanbanCard` with `onMove` (or `moveColumns` + `column` + `onMoveTo`) gets a
  ⋯ Move menu: Move up / Move down and a column list (or Move left / Move right); pass
  `disabledMoves` for the ends, `itemId` so focus follows a card into its new column, and set the
  board's `announcement` as for a keyboard move (`moveMenu={false}` if your own card menu already
  has the moves). A press on a DashboardCanvas handle shows step buttons that move or resize one
  cell per press (`change.source === 'buttons'`). Words: `UixLabelsProvider` `kanban`,
  `dashboardCanvas`, `viewMenu`. The Accessibility docs page lists every drag and its click path.
- **`useKeyboardGrab({ id, label, onMove, onDrop, onCancel, labels })`** for a draggable thing you
  build: Space or Enter picks the focused item up, the arrows call `onMove(direction)` (return
  what to say, e.g. "Position 3 of 8"), Space or Enter drops, Escape or leaving puts it back;
  every step is said politely. Spread `itemProps` (it includes a `ref`) on the focusable item; the
  picked-up state follows `id`, so an item moved into another list stays picked up and focused.
  Words: `labels` or `UixLabelsProvider` `keyboardGrab`. The kit's lists have their own paths.

```tsx
<KanbanColumn title={t('doing')} dropTarget={drag?.column === 'doing'}>
  {cards.map((card, i) => <Fragment key={card.id}>
    {drag?.column === 'doing' && drag.index === i && <KanbanDropLine />}
    <KanbanCard title={card.title} itemId={card.id} dragging={drag?.id === card.id} onMove={…}
      moveColumns={columns} column="doing" onMoveTo={(to) => moveTo(card.id, to)} />
  </Fragment>)}
  {drag?.column === 'doing' && drag.index >= cards.length && <KanbanDropLine />}
</KanbanColumn>

// your own draggable list: the picked-up state follows the id, across lists too
const grab = useKeyboardGrab({ id: item.id, label: item.title, onMove: (dir) => move(item.id, dir), onCancel: restore });
<li tabIndex={0} {...grab.itemProps}>{item.title}</li>
```

### Scrolling tabs, toned stat tiles and copying

- **`Tabs overflow="scroll"`** keeps a long tab row on one line that scrolls sideways. The selected tab is always scrolled into view, and edge buttons appear only on the side that has hidden tabs. The buttons are pointer-only: keyboard users move with Arrow, Home and End. Combine it with `TabPanel keepMounted` on a record page with many sections.
- **`Stat tone`** (`warning`, `danger`) colours the value and leads it with a dot of that tone; the border stays neutral and the label muted, so the tone never replaces words (a toned outline before 2.48). `size="compact"` fits dense fact bands.
- **`Stat onActivate`** makes the whole tile a button that opens an editor (`aria-haspopup="dialog"`). Pass `activateLabel` (e.g. "change") so the name reads "Priority: P1, change", and `expanded` while the editor is open. The ref points at the button, for anchoring a popover.
- **`Stat pending`** is for a tile whose action is still running (a save, a state change). The button gets `aria-busy="true"` and `aria-disabled="true"`, is dimmed with a progress cursor, and calls neither `onActivate` nor your `onClick` / `onKeyDown` until `pending` is false again. It is never natively `disabled`, so it keeps focus and a screen reader can still read it. Only a tile with `onActivate` has the state; a read-only tile and a link tile ignore the prop.
- **Tiles in one row line up.** A grid or flex row stretches its tiles to the tallest one. Read-only, button and link tiles all start their label and value at the same offset from the top edge, whatever the height (before 2.38.0 a button tile centred its rows).
- **`CopyButton`** copies `value`. Name it for what it copies (`label="Copy email"`), pass `copiedLabel`, and pass `failedLabel` so a refused copy is explained rather than silent.

```tsx
<Tabs value={tab} onChange={setTab} overflow="scroll">{tabs}</Tabs>
<Stat label={t('sla')} value={remaining} tone={breached ? 'danger' : 'neutral'} size="compact" />
<Stat ref={anchor} label={t('priority')} value="P1" onActivate={openEditor} activateLabel={t('change')} expanded={open} size="compact" />
<Stat label={t('state')} value={state} onActivate={resolve} activateLabel={t('resolve')} haspopup={false} pending={saving} size="compact" />
<CopyButton value={email} label={t('copyEmail')} copiedLabel={t('copied')} failedLabel={t('copyFailed')} />
```

### DiffViewer words and control size

- **Every word is a label.** `labels` (a `Partial<DiffViewerLabels>`, English defaults in `DEFAULT_DIFF_VIEWER_LABELS`) covers the version names, group titles, the summary, the live progress text, and the action buttons.
- **Each action is named for its entry.** The visible words come from `acceptIncoming` / `keepCurrent` / `markPending`. The accessible names come from `acceptIncomingFor` / `keepCurrentFor` / `markPendingFor`, e.g. "Accept incoming for $.limit". Each entry's three buttons sit in a group named by `resolve`. When you translate a name, keep the visible word inside it, so people using speech input can say what they see (WCAG 2.5.3).
- **`controlSize`** sets the height of the action buttons and the entry rows. `sm` (the default) is the compact 28px kit size. `md` follows `--uix-control-h`, so a theme with 60px controls gets 60px actions. `lg` is 44px.

```tsx
<DiffViewer
  base={published} current={draft} incoming={remote}
  controlSize="md"
  labels={{
    acceptIncoming: t('acceptIncoming'), acceptIncomingFor: t('acceptIncomingFor'), // 'Prihvati dolazno za {path}'
    keepCurrent: t('keepCurrent'), keepCurrentFor: t('keepCurrentFor'),
    markPending: t('markPending'), markPendingFor: t('markPendingFor'),
    resolve: t('resolve'), /* …the rest of DiffViewerLabels */
  }}
  onResolutionChange={record}
/>
```

Ships **ESM + CJS + types**, with per-file `"use client"` so it's safe under React Server Components. Part of the **[UIx v2 styleguide](https://github.com/COx-ORG-H/UIx)**.

### Motion: reduced motion, instant dialogs

The motion contract lives on the docs Foundations → Motion page and is checked by `check-motion.mjs`. Under
`prefers-reduced-motion: reduce` the stylesheets drop movement and keep fades, and the loading indicators pulse
instead of freezing. Motion that your JavaScript drives (a swipe, a scripted scroll, a pan or zoom) reads the same
preference with `useReducedMotion()` (or `prefersReducedMotion()` in an event handler) and lands on the end state.

`Modal instant` opens and closes with no animation, for a keyboard-initiated or many-times-a-day dialog.
`CommandPalette` marks the dialog or popover it sits in itself, so a palette in a plain `Modal` is instant without
`data-uix-cmdk-dialog`. `Meter` and `Progress` move on `transform` (they set `--val`, 0–1).

```tsx
const reduce = useReducedMotion();
graph.fitView({ animate: !reduce });

<Modal open={open} onClose={close} aria-label="Command palette"><CommandPalette>…</CommandPalette></Modal>
```

### Drawer closes on a backdrop click

`Drawer` closes on a click on the dimmed backdrop, as well as on Escape and its close button, and calls the same
`onClose` (TENSOR HAR-547). `Peek` already did; both now share one handler. On a drawer that holds unsaved form input,
pass `dismissOnBackdrop={false}` so a stray click can't discard it; Escape and the close button still close. On a
phone the panel stops 2em + 6px short of the left edge (the browser's modal-dialog `max-width`), and a tap on that
strip closes it too.

```tsx
<Drawer open={open} onClose={close} title="Edit user" dismissOnBackdrop={!dirty}>…</Drawer>
```

### InfoTip and `help` slots

A small ? next to a title or label opens a plain-text explanation. Use it for what a page, section or field *means*. Keep instructions the user needs while typing ("8+ characters", "ISO date") visible in `hint`.

```tsx
<PageHeader title={t('incidents')} help={t('incidents.help')} helpLabel={t('aboutIncidents')} />
<Card title="Open work" titleAs="h2" help={help.openWork}>…</Card>
<SectionHead title="Latest news" help={help.news} />
<Field label="Impact" required help={help.impact}><Input /></Field>
<InfoTip content={text} label="About: Impact" />
```

- **`help?: string | null`** on `PageHeader`, `Card`, `SectionHead` and `Field`. Empty, whitespace-only or `null` renders nothing, so pass the resolved string without a guard. Blank lines become paragraphs. The text is always plain, never HTML.
- **`helpLabel`** is the ? button's accessible name. Without it the name comes from `UixLabelsProvider` `infoTip`: `about` (`"About: {title}"`, `{title}` replaced by a text title) and `more` (`"More information"`, for any other title), English without a provider. Set the template once, `<UixLabelsProvider labels={{ infoTip: { about: t('help.about') } }}>`, rather than a `helpLabel` on every ? (HAR-3100).
- **Placement:** the ? is a fixed 9 px glyph, superscript at the top right of the title or label, whatever the text size. It sits beside the heading or `<label>`, never inside it, so the heading's name stays the title and clicking a field label still focuses the input.
- **Behaviour:** hover opens it after about 300 ms, keyboard focus opens it at once, and a click or tap keeps it open. Esc closes it and keeps focus on the ?, and a press outside also closes it. The panel is the button's `aria-describedby`, so screen readers announce it on focus. It uses `popover="manual"`, so it never closes another open popover.

### Small gaps from the UIx reuse audits (2.27.0)

TENSOR and MOTUS were hand-building these because the kit lacked them (workspace ADR-0038; UIx HAR-1346). Every
addition is optional; existing calls render as before.

```tsx
// One link adapter for every component that renders a link
const toRoute = (p: UixLinkProps) => <NextLink {...p} />;
<ButtonLink href="/tickets/new" variant="primary" renderLink={toRoute}>New ticket</ButtonLink>
<Button size="xs" icon aria-label="Remove row"><XIcon /></Button>           // 24 px, the WCAG 2.5.8 floor
<Stat label="Open" value={12} href="/incidents?state=open" current renderLink={toRoute} />
<Stat label="Status" value="New" onActivate={openMenu} haspopup="menu" />
<Pagination page={page} pageCount={9} hrefFor={(p) => `/katalog?page=${p}`} />          // server-safe links
<Pagination mode="cursor" hasPrevious={!!before} hasNext={!!after} onFirst={first} onPrevious={prev} onNext={next} summary="21–40" />

// SchedulingCalendar: week start, product date format, busy days, a per-day badge
<SchedulingCalendar weekStartsOn={0} formatDate={(d, part) => part === 'day' ? toDDMMYYYY(d) : intl(d, part)}
  maxEntriesPerDay={3} onShowMore={(date, entries) => openDay(date)}
  renderDayBadge={(date, entries) => collisions(entries) || null} … />

// Overlays and disclosure
<Drawer side="start" …/>  <Drawer side="bottom" …/>
<Tooltip content={<ul><li>Angry 2</li><li>Calm 5</li></ul>}><button>Mood</button></Tooltip>
<CollapsibleSection title="SLA" lazy persistKey="incident-sla" openRequest={jumpToSla}>…</CollapsibleSection>
<CollapsibleSection title="Related" headerStatus={<StatusPill>4</StatusPill>} headerActions={<Button size="sm">Link</Button>} autoCollapseHeight={420}>…</CollapsibleSection>
<ExpandableText labels={{ more: 'Read full', less: 'Show less' }}><Markdown>{description}</Markdown></ExpandableText>
<ConfirmDialog … destructive typeToConfirm="web-01" compensation="Restore it from the archive within 30 days."
  error={failure} tertiaryLabel="Archive instead" onTertiary={archive}><dl>…</dl></ConfirmDialog>
<Popconfirm open={asking} anchor={buttonRef} title="Unlink this CI?" … />

// New components
<Menu trigger={<Button>Actions</Button>}>
  <MenuItem onSelect={assign} shortcut={<KbdCombo keys={['Mod', 'M']} />}>Assign to me</MenuItem>
  <MenuSeparator />
  <MenuGroup label="Danger zone"><MenuItem tone="danger" onSelect={remove}>Delete</MenuItem></MenuGroup>
</Menu>
<ChipGroup label="Active filters">
  <Chip pressed={mine} onPressedChange={setMine}>Assigned to me</Chip>
  <Chip count={12} onRemove={clearState}>State: Open</Chip>
  <Chip variant="add" onClick={addFilter}>+ Add filter</Chip>
</ChipGroup>
<Steps label="Intake"><Step title="Scan" state="complete" /><Step title="Review" state="current" /><Step title="Shelve" state="waiting" /></Steps>

// Translate kit chrome once
<UixLabelsProvider labels={{ drawer: { close: 'Schließen' }, peek: { previous: 'Vorheriger Datensatz' } }}>…</UixLabelsProvider>
```

- **Language packs and plural forms.** `@tensor_1/react/locales/de`, `/bs`, `/hr`, `/sr-Latn`, `/sr-Cyrl` (and `/en`) each export one complete `UixLabelPack` for `<UixLabelsProvider labels={bs}>`; each is its own entry, so only the languages you import are bundled. All but `en` are machine-drafted and need a native review before production. Every label that carries a count also takes the CLDR plural forms, `{ one: '{count} red', few: '{count} reda', other: '{count} redova' }`, picked in the provider's `locale` with `Intl.PluralRules`, or a function `(n) => string`; old `…One` / `…Many` string pairs keep working. `countLabel` / `usePluralLabel` give the same choice to product code. Docs: Foundations → Writing and translation.
- **`renderLink`** (`UixRenderLink`) receives `UixLinkProps` (`href`, `className`, `children`, ARIA). A nullish return falls back to a plain `<a>`.
- **`UixLabelsProvider`** reaches the client components (`Modal`, `Drawer`, `Peek`, `Toast`, `Toaster`, `AppShell`, `Sidebar`, `SearchSuggest`, `CommandPalette`, `ConfirmDialog`, `Popconfirm`, `SchedulingCalendar`, `DateRangePicker`). `Pagination` and `BulkBar` stay server-renderable, so they cannot read context: pass `labels={useUixLabels().pagination}` from a client parent, or translate on the server. An explicit prop always wins.
- **`CollapsibleSection`** stays a JS-free `<details>` unless you pass `lazy`, `persistKey`, `openRequest`, `headerActions` or `autoCollapseHeight`. `lazy` unmounts a closed body; `lazy="keep"` keeps it after the first open. `headerStatus` puts a pill or count beside the title; `headerActions` puts buttons or links (only those) at the end of the header row, and clicking them does not toggle the section. `autoCollapseHeight={420}` starts the section open and collapses it once on mount when its body is taller than 420 px; `lazy`, `open`, `defaultOpen={false}`, `openRequest` and a remembered `persistKey` choice all win over it (2.78.0).
- **`ExpandableText`** (2.78.0) shows long prose's first `lines` (default 3) with a soft fade and a "Show more" toggle. It measures the rendered text, clamps only when more than `slackLines` (default 1) would be hidden, and re-measures on resize. `labels={{ more, less }}`; `defaultCollapsible` is the server-render guess.
- **`SidebarToolbar` / `SidebarToolbarBadge`** (2.78.0): the icon-button row above a `Sidebar` (Home, notifications, search, collapse), stacked on the rail's icon track with `rail`; the badge pins an unread count (`max`, default 99) to a button's corner. The badge is `aria-hidden`: put the count in the button's name. `NavGroup moduleTone={1..6}` tints a module's icons and edge on the rail from the chart palette.
- **`CommentActivityGroup`** (2.78.0) folds a run of system events in a comment feed under "4 changes"; put it in a `TimelineItem`, its children are `TimelineItem`s.
- **`DataWorkspace` maximized** (2.78.0) fills the viewport with a top bar that names the workspace, shows `maximizedHeader`, and has an "Exit maximize" button (`labels.restore`). Escape exits, unless a dialog opened over the workspace takes it first. While maximized, the rest of the page is inert. To keep an app's collapsed sidebar rail beside it and usable (2.83.0), set `--uix-data-workspace-maximized-inset-inline-start` to the rail's width (default `0`; a logical property, so RTL follows) and mark the rail `data-uix-maximize-keep-live`: that element and its subtree stay clickable and in the tab order, and Escape in its own menus stays theirs. Everything else still goes inert.
- **`ConfirmDialog`** focuses the type-to-confirm field, else Cancel when `destructive`. `Popconfirm` is for low-risk, easily undone actions; use `ConfirmDialog` for anything hard to undo.
- **`KbdCombo`** renders the non-Apple glyphs on the server and switches to ⌘/⇧/⌥ after mount, so hydration matches. Pass `platform` to pin it.

### Imperative toasts (2.28.0)

`toast()` queues a toast from anywhere on the client (a mutation hook, a tRPC error handler); every mounted
`<Toaster />` renders the queue (UIx HAR-1363; replaces `sonner` in TENSOR and MOTUS).

```tsx
<Toaster position="bottom-end" limit={3} />                       // once, in the app shell

toast.success('Saved', { description: 'Change CHG-1042 updated.' });
toast.error('Could not save', { action: { label: 'Copy details', onClick: copy } });   // stays until dismissed
toast.warning('Export is taking longer than usual');
const id = toast.loading('Exporting…'); toast.update(id, { kind: 'success', message: 'Exported' });
toast.promise(save(), { loading: 'Saving…', success: 'Saved', error: (e) => `Failed: ${message(e)}` });
toast.undoable('Ticket closed', { onUndo: reopen, onCommit: close });   // TENSOR C2 useUndoableAction
toast.dismiss(id);   // or toast.dismiss() for all
```

- **Timing:** success, info and default toasts stay 5 s, warnings 8 s; errors and loading toasts stay until dismissed or updated. Pass `duration` (ms, or `null`) to override. Timers pause while the pointer or focus is inside the toaster and while the tab is hidden.
- **Stacking:** at most `limit` toasts show (default 3). The rest wait their turn. Reusing an `id` replaces a toast in place.
- **Accessibility:** errors are `role="alert"`. Everything else is announced through the toaster's polite live region, and a loading toast that settles is announced again. Esc closes the focused toast. Tone glyphs are decorative; the text carries the meaning.
- **Stores:** `toast` writes to a default store that `<Toaster />` reads. `createToastApi(createToastStore())` gives a separate queue (tests, embedded apps); pass its `store` to `<Toaster store>`. The store has no React dependency.
- `<Toaster>` still renders hand-managed `<Toast>` children first. `Toast` gains `tone="warning"` and an `action` slot.
- At narrow toaster widths, the action takes a row below the message so translated failure sentences retain a readable width. The dismiss control stays beside the message; DOM and keyboard order remain unchanged.
- **Modal feedback (HAR-2754):** keep one `Toaster` in the shell. It moves its stable host into the most recently opened UIx modal (`Modal`, `Drawer`, `Peek`, `ConfirmDialog`) and promotes the region to a manual popover. Both are necessary: a page z-index cannot cover a modal, and a top-layer popover outside the modal remains inert. Closing a nested dialog returns the same queue to its parent; closing the last dialog returns it to its original shell location. No caller z-index or extra toaster is needed. The live [German modal-feedback specimen](../../tests/toast-top-layer/harness.html) exercises error, pending, success, retry and dismissal in a drawer and a nested modal; bundle it with `node tests/toast-top-layer/build.mjs` when serving the repository. Browser regression: `tests/a11y/toast-top-layer.spec.mjs` hit-tests toast pixels and operates its controls at desktop and 320 px in both themes.

### Background tasks (`TaskTray`, `tasks`)

Work longer than about 10 s (an export, a CSV import, a bulk update, a discovery run) gets a tray that
keeps it in view while people move on: a pill at the bottom of the window counts the running tasks and
opens into a list with each task's title, current step, progress and Cancel, then its result and an
action (open, download, retry).

```tsx
<TaskTray />                                                          // once, in the app shell, beside <Toaster />

const task = tasks.start('Export 4,000 tickets', { step: 'Collecting', value: 0, max: 4000, onCancel: stop });
task.update({ step: 'Writing CSV', value: 2480 });                    // fetch(url, { signal: task.signal })
task.complete({ message: '4,000 rows written', action: { label: 'Download', href: url, download: 'tickets.csv' } });
task.fail({ message: '12 tickets are locked', action: { label: 'Retry', onClick: retry } });

await tasks.run('CMDB discovery: Sarajevo DC', async (task) => { /* task.update({ step }) */ }, {
  success: (n) => ({ message: `${n} new configuration items`, action: { label: 'Open', onClick: openRun } }),
  error: (e) => message(e),
});
```

- **State:** a task is `running`, then `done`, `failed` or `cancelled`; only a running task can finish, so a `complete` after a cancel is ignored. Leave `value` out for work with no measurable end (an indeterminate bar). `valueText` replaces the percentage. Reusing an `id` restarts a task in its row (a Retry).
- **Cancel:** shown when `onCancel` is given (`tasks.run` shows it by default). It aborts `task.signal`, calls `onCancel` and marks the task cancelled. `dismiss` only takes a task out of the tray; it never stops the work.
- **Finished tasks stay** until dismissed, cleared with "Clear finished", or `complete({ dismissAfter })`. A result action runs (or its link is followed), then the task is dismissed unless `keep: true`.
- **Single-page apps:** the store is module state, so tasks survive route changes; a remounted tray shows them collapsed. A full reload starts empty.
- **Accessibility:** a `region` landmark named "Background tasks" while a task exists; one polite live region (mounted before any task) announces starts and endings, never percentages. Running rows are `aria-busy`. The pill is a disclosure button: focus stays on it when it opens, and Tab goes into the panel. Escape collapses onto the pill. When an action removes the focused control, focus moves within the row, then to the next row, then to the pill, and back to where it came from when the last task goes.
- **Words:** `labels` or `UixLabelsProvider` (`taskTray`): `region`, `cancel`, `dismiss`, `clearFinished`, the count words `running(n)`/`done(n)`/`failed(n)`/`cancelled(n)`, `status`, `formatPercent`, `announceStarted`, `announceFinished`.
- **Placement:** `position` `bottom-center` (default, away from the Toaster's corner), `bottom-start` or `bottom-end`. It sits above overlays and below toasts; a modal dialog covers it. `open`/`defaultOpen`/`onOpenChange` control the panel.
- **Stores:** `createTaskApi(createTaskStore())` gives a separate set (tests, embedded apps); pass its `store` to `<TaskTray store>`.

### Form errors: summary, timing, leaving, conflicts

GOV.UK's error summary with "reward early, punish late" timing over `Field`, a guard before unsaved
work is left, and a banner when someone else saved first (the UIx enterprise UX study, "First five"
#2). Docs: Patterns → Form errors.

```tsx
const form = useFormErrors({ values, validate: (v) => ({ title: v.title.trim() ? undefined : 'Enter a title' }) });

<form noValidate onSubmit={form.handleSubmit(save)}>
  <ErrorSummary {...form.summary} />                                  // "There is a problem", focus, "Error: " title
  <Field label="Title" {...form.field('title')}>
    <Input {...form.control('title')} value={values.title} onChange={...} />
  </Field>
</form>

form.setServerErrors({ title: 'An incident with this title is already open' });   // a 400 / 422

const leave = useLeaveGuard({ dirty, saveState, fields: ['Impact'] });  // beforeunload + leave.confirm(proceed, stay)
<ConflictNotice base={opened} yours={values} theirs={latest} changedBy="Alex" changedAt="14:02" onReload={load} onApply={load} />
```

- **Timing:** leaving a filled-in field shows its error (politely announced); an empty field waits for submit; a field showing an error clears on the keystroke that fixes it and then waits for the next blur. A failed submit shows every error, silent at the fields, and the summary takes focus.
- **`ErrorSummary`:** always shown for a failed submit, even one error; entries in form order with the field's own words, linking to the control (`target`; none for a form-level error); following a link focuses the control and scrolls its field into view within any scroller. `role="alert"` sits inside the focus target (GOV.UK v4.4.0). `focusKey` re-focuses; `prefixTitle` (default on) prefixes the page title while it shows.
- **`Field`:** `errorAnnounce` (`assertive` default, `polite`, `off`) and `errorPrefix` (visually hidden "Error:"), both opt-in; `useFormErrors` passes them.
- **`useLeaveGuard`:** armed only while `dirty` or a save is `saving` / `failed`; the step is the "Discard changes?" one (`discardPrompt` words) with focus on Keep editing; `fields` names what is at risk. Wire any router to `confirm(proceed, stay)` (React Router: `useBlocker`).
- **`ConflictNotice`:** a warning banner for a 409 / 412: who and when, "your changes are still here", the fields they changed, Reload latest (theirs with yours kept), Review changes in `DiffViewer` where only fields you both changed need a choice before Apply. `mergeRecordConflict` / `recordConflictChanges` are the model.
- **Words:** `UixLabelsProvider` `errorSummary`, `leaveGuard`, `conflictNotice`.

Try the [interactive form recovery demo](../tokens/docs/form-recovery.html) for validation,
translations, disappearing fields, theme switching and a resettable walkthrough.

The [live three-field example](../tokens/docs/live/shared/error-summary-form.tsx) is also the
[browser fixture](../../tests/error-summary-form/harness.html). It preserves entered values, uses
the same validation messages inline and in the summary, and keeps an existing `aria-describedby`
association on the email input. Its `title` formatter supplies localized singular/plural counts;
the component's default heading remains “There is a problem”.

For a `Combobox`, target its input rather than its wrapper:

```tsx
const { id: inputId, ...teamControl } = form.control('team');
<Field label="Team" {...form.field('team')}>
  <Combobox {...teamControl} inputId={inputId} label="Team"
    options={teams} value={values.team} onValueChange={setTeam} />
</Field>
```

If a linked control is missing, hidden, disabled or otherwise unable to take focus, following its
error link returns focus to the summary without changing the URL. Reveal conditional fields before
expecting their links to work. Correcting a field or updating error text does not take focus back.
Set `autoFocus={false}` to suppress focus when a passive summary appears. While it is visible,
changing `focusKey` requests focus again; the application can also focus the forwarded ref.
`useFormErrors` supplies the failed-submit key and silences inline live announcements while the
summary is present.

The fixture covers zero, one and three errors, keyboard recovery through the Combobox, retained
values after validation and save, and long German messages at 320 px with 200% text in light and
dark themes. Axe and browser assertions are automated evidence; screen-reader speech still needs
manual assistive-technology testing.

### AI assistance (`AiLabel`, `AiSuggestion`, `Field ai`, `ProposalReview`, `AiOutputCard`, `uix-proposal`)

Every AI value is disclosed, reversible, and, for consequential writes, approved by structure, not
by an optional review. Products report what people did with it through a content-free event.
Rules on the docs page Enterprise patterns → AI assistance.

```tsx
<AiSuggestion proposalId="INC-1042:priority" type="incident.priority" value="P2 – High"
  explanation={{ why: '40 users are affected', sources }} onAccept={apply} onDismiss={hide} />

const category = useAiFieldValue({ aiValue, proposalId: 'INC-1042:category', type: 'incident.category', initialValue: '' });
<Field label="Category" ai={category.ai}><Input value={category.value} onChange={(e) => category.setValue(e.target.value)} /></Field>
// on save: category.commit()  → `accepted` when the AI value was kept

<ProposalReview proposalId="INC-1042:resolve" consequence="high" title="Resolve INC-1042 and notify the caller"
  changes={changes} affected="INC-1042 and 2 linked incidents" reversible={false} status={status}
  onApprove={resolve} onReject={reject} />

<AiOutputCard proposalId="INC-1042:summary" title="Summary" status={status} statusText="Summarising 12 work notes"
  sources={sources} onStop={stop} onRetry={retry} onFeedback={rate}>{useStreamingText(text, status === 'generating')}</AiOutputCard>

useEffect(() => onProposalEvent((detail) => analytics.track('ai_proposal', detail)), []);   // ids, enums, timings only
```

- **Bands:** `consequencePolicy('low' | 'medium' | 'high')` is the gate as data. Low may auto-apply (admin data); medium is one click plus an undo toast; high is `ProposalReview` only, never auto-applied. `AiSuggestion` has no `high` band, and `ProposalReview` never approves on mount, on Enter or from a timer. Every card states `reversible` ("Can be undone for 30 s", "Cannot be undone").
- **AI-filled fields:** `Field ai={{ state: 'filled' }}` shows the AI mark, the `Input warning` review border and "Filled in by AI. Check it."; `state: 'edited'` turns it human and offers "Revert to AI" (focus returns to the control). `Field` stays server-renderable.
- **Streaming:** never put tokens in a live region. `AiOutputCard` (or `startAiGeneration` for your own surface) says the status once, a shared "Loading" about every 5 s (`AI_HEARTBEAT_MS`), then the whole answer once, through the page's one polite region. `announce="final"` mutes secondary chatter. Under reduced motion there is no caret; `useStreamingText` hands text over in whole sentences.
- **Events:** `uix-proposal` bubbles from the component (built like `uix-feedback`): `shown`, `accepted`, `dismissed`, `edited`, `reverted`, `undone`, `feedback`, `stopped`, `retried`, with `proposalId`, `kind`, `type`, `consequence`, `rating`, `elapsedMs`, `sinceAcceptMs` and `at`. Ids must match `ID_PATTERN`; free text is refused and not sent. Report acceptance next to reversion, never alone. `emitProposalEvent` is for surfaces you build (an undo toast).
- **Audit:** pass `<AiActor name="Assist" approvedBy="Ana" />` as `AuditLog`'s `actor`.
- **Words:** `labels` or `UixLabelsProvider` (`ai`), one group for all of them (`DEFAULT_AI_LABELS`).

### Keyboard shortcuts (`ShortcutProvider`, `useShortcut`, `ShortcutSheet`)

One registry owns every shortcut on the page, so the hints, the `?` sheet and the behaviour can
never disagree. It handles scopes, sequences (G then I), `Mod` per platform, the "not while typing"
rule, conflicts, a switch that turns single-key shortcuts off (WCAG 2.1.4) and remaps.

```tsx
<ShortcutProvider>                       {/* once near the root; preferences in localStorage like the display preferences */}
  <App />
  <ShortcutSheet />                      {/* ? opens it; lists what works where focus is, ends with the single-key switch */}
  <CommandPalette items={items} open={open} onOpenChange={setOpen} shortcut="Mod+K" />
</ShortcutProvider>

useShortcut({ id: 'nav.inbox', keys: 'G I', label: 'Go to the inbox', group: 'Navigation', handler: goInbox });

<ShortcutScope label="Ticket list">      {/* these keys work only with focus inside (2.1.4 "active only on focus") */}
  <TicketList />                         {/* useShortcut({ id: 'ticket.assign', keys: 'A', label: 'Assign to me', handler }) */}
  <Button shortcutId="ticket.assign" onClick={assign}>Assign</Button> {/* the hint shows the registered keys */}
  <MenuItem shortcutId="ticket.assign" onSelect={assign}>Assign to me</MenuItem>
</ShortcutScope>
{ id: 'assign', label: 'Assign to me', shortcutId: 'ticket.assign' }  // a palette item: shows the keys and runs the command
```

- **Keys:** a string (`'Mod+K'`, `'Shift+?'`, `'G I'` for G then I, `'Plus'` for +) or `KbdCombo` key names (`['Mod', 'K']`, `[['G'], ['I']]`). `Mod` is ⌘ on Apple and Ctrl elsewhere. Letters need exactly their modifiers and fall back to the physical key on a Cyrillic or Greek layout; a punctuation mark is decided by the character the layout typed (`?` is Shift+/ in the US and Shift+ß in Germany; AltGr and Option may type a bare character, a chord with Mod/Ctrl/Alt needs exactly those). Shift is dropped from a punctuation binding, so write the character (`?`, not `Shift+/`). Prefer letters for Alt chords: where Option changes the character (Option+/ is ÷), only Chromium's keyboard layout map lets the physical key stand in.
- **Not while typing:** nothing fires in a text field, a select, a contenteditable or a combobox (`allowInInputs` for a Mod chord that should), while an IME composes, on key repeat (`repeat`), under a modal dialog outside the shortcut's scope (`allowInModal`), or as a character key while a menu or listbox has focus. A handler that returns `false` leaves the key to the next match.
- **Scopes:** global by default; inside a `ShortcutScope` (or with `scope: ref`) only while focus is in that element. The innermost scope wins over outer ones and the global ones with the same keys. A dialog's body in a `ShortcutScope` keeps its keys while the dialog is modal.
- **Sequences:** the next key must come within `sequenceTimeout` (1500 ms). `useShortcuts().pending` is what was typed so far, for a visible "G …" hint.
- **One source:** `KbdCombo`, `Button`/`ButtonLink`, `Tooltip`, `MenuItem` (and the checkbox and radio rows) and `CommandPalette` items take a `shortcutId`: they show that command's current keys, after remaps, and nothing while it is off or where it does not work: a scoped command's hint shows its keys only inside its scope (a Button or Tooltip by its own place, a KbdCombo or Menu row by focus, a palette row by where the palette was opened from). Menu and palette rows get `aria-keyshortcuts` from it (a sequence sets none). `useShortcut` returns `keys` and `ariaKeyShortcuts` for your own control; `useShortcutKeys(id)` reads them anywhere.
- **The switch and remaps (G217):** `useShortcuts().setCharacterKeys('off')` (also the sheet's switch) turns off every shortcut made only of characters; Mod/Ctrl/Alt chords stay. `setOverride(id, 'Alt+A')` remaps, `null` turns one off, `undefined` restores it. Every single-key verb should also be reachable through the palette (`run(id)`, or an item with `shortcutId` and no `onSelect`) or a menu.
- **Preferences:** `{ characterKeys, overrides }` under `localStorage['uix-shortcut-preferences']`, in step across tabs (`useShortcutPreferences`). Pass `storageKey`, `defaultPreferences`, or controlled `preferences` + `onPreferencesChange` to keep them per user on the server.
- **Conflicts:** two ids with the same keys in one scope, or one starting the other (G and G I), warn once in development. `onConflict` collects them (throw in a test); `findShortcutConflicts(map)` checks a static map. The same id mounted twice is one command.
- **The kit's own keys** go through the registry: `AppShell` `navHotkey` (`uix.app-shell.nav`), `DataWorkspace` Ctrl/⌘+/ (`uix.data-workspace.search`), `CommandPalette` `shortcut` (`uix.command-palette`) and the sheet's `?` (`uix.shortcut-sheet`). They are listed in the sheet, remappable, and the character-key switch turns off `navHotkey` and `?`.
- **Without a provider** `useShortcut` uses the document's default registry with the default storage key.
- **Words:** `UixLabelsProvider` `shortcuts`: `title`, `open`, `global`, `characterKeys`, `characterKeysHint`, `characterKeysOff`, `empty`, `then`, `openPalette`, `toggleNav`, `focusSearch`.

### Row actions from the keyboard (`DataWorkspace` `getRowActions`, `ActionPanel`, `ActionPanelScope`)

Raycast's action panel on a ticket row: Enter runs the row's primary action, Ctrl/⌘+K lists every
action of the row with the keys it has now, and the first press stays local (Superhuman): a second
Ctrl/⌘+K, or one with no row focused, reaches the global `CommandPalette`.

```tsx
const getRowActions = useCallback((t: Ticket): ActionPanelAction[] => [
  { id: 'ticket.open', label: 'Open ticket', primary: true, onSelect: () => peek(t) },          // Enter on the row
  { id: 'ticket.assign', label: 'Assign to me', group: 'Ticket', keys: 'A', onSelect: () => assign(t) },
  { id: 'ticket.archive', label: 'Archive', destructive: true, undoable: true, onSelect: () => archiveWithUndo(t) },
  { id: 'ticket.delete', label: 'Delete ticket', destructive: true, keys: 'Mod+Backspace', onSelect: () => remove(t) }, // asks first
], [peek, assign, archiveWithUndo, remove]);

<DataWorkspace label="Ticket queue" rows={tickets} getRowId={(t) => t.id} columns={columns} getRowActions={getRowActions} />
<ActionPanelScope name="Weekly report" actions={actions} tabIndex={0}>…any item…</ActionPanelScope>
```

- **First press local:** the row's Ctrl/⌘+K is `uix.action-panel`, registered in the rows' scope, which outranks the palette's global one; in the open panel the same keys close it, give focus back to the row and pass the key on, so the palette opens and later returns focus to the row. Off a row (a header, the toolbar, a field) the key is the palette's from the first press. A remap of `uix.action-panel` moves both presses.
- **The panel:** a modal `<dialog>` anchored under the row (or the ⋯ button that opened it), named "Actions for {name}", with the palette's search, ranking and list (`.uix-cmdk`). The primary action leads with ↵, the others keep their `group`s, destructive ones are always last (also when searching), disabled ones are shown and skipped. Each action shows the keys it has now (after remaps and the switch). Enter or a click runs the action after the panel closed and focus is back on the row. Escape or a click outside closes it. It opens instantly.
- **Destructive actions** confirm in the panel (Cancel has focus; `confirm: { title, description, confirmLabel }` sets the words) unless `undoable` (show your own `toast.undoable`). An action's key on the row opens the panel straight on its confirm step.
- **Keys:** an action's `keys` are registered under its `id` in the rows' scope, read from the focused row: they work only with focus in the rows, the `?` sheet lists them under the workspace `label` with "Show actions", and the single-key switch and remaps apply (WCAG 2.1.4). The panel is the modifier path to every action. Give palette items the same `shortcutId` to run them from there.
- **Pointer and touch:** each row with an enabled action gets a ⋯ button in its actions cell (`actionPanelTrigger={false}` to leave it out, e.g. when your `rowActions` already has a menu).
- **Enter:** `onRowActivate`, when set, is the primary instead (no action shows ↵ then). `getRowActions` turns on `rowNavigation`; keep it stable (`useCallback`). Only the focused row's actions are asked for on render.
- **Words:** `UixLabelsProvider` `actionPanel`: `title`, `titleUnnamed`, `search`, `empty`, `resultsOne`, `resultsMany`, `open`, `destructiveGroup`, `confirmTitle`, `confirmBody`, `cancel`.

### SlaTimer: how long an SLA has left

An SLA's clock in a queue cell or a record header (enterprise-UX study #17). The server owns the clock: pass the instants it computed through its business calendar, and the timer says where it stands.

```tsx
// a queue column, sorted most urgent first
const rows = [...tickets].sort((a, b) => slaSortValue(a.sla) - slaSortValue(b.sla));
{ id: 'sla', header: 'Resolution SLA', sortable: true, cell: (t) => <SlaTimer {...t.sla} /> }

// the open record's header: its name, the time, the deadline; say a crossing once
<SlaTimer variant="header" label="Resolution" startedAt={sla.startedAt} dueAt={sla.dueAt} announce />
<SlaTimer variant="header" label="Resolution" dueAt={sla.dueAt} paused pausedAt={sla.pausedAt} pausedReason="Waiting for the requester" />
```

- **States:** `on-track` (ink, no mark), `notice` (a ring), `warning` (amber dot), `urgent` (the attention orange, a diamond), `breached` (red dot and words: "35 min over", "Breached 2 hr ago"), `paused` (two bars, the time frozen at `pausedAt`), `met`, `none` (`—`). Red is only the breach; the brief's 90 % "critical" is `urgent`, because critical is red in the calm kit.
- **Thresholds:** up to three, each `{ level, elapsed }` (a share of `startedAt` → `dueAt`), `{ level, remaining }` (ms before `dueAt`) or `{ level, at }` (an instant the server projected). Default: warning at 75 %, urgent at 90 %; without `startedAt`, warning with 2 h left and urgent with 30 min. `breachedAt` (the server's breach) wins over the wall clock; `completedAt` stops it as `met`, or `breached` when late.
- **Words:** `format` `compact` ("2 hr 14 min", `Intl` units, floored), `relative` ("in 2 hours") or `absolute`. The cell speaks "Due in 2 hours 14 minutes, warning. Deadline 20 Nov 2026, 15:30" from a hidden span; the deadline is also on hover. Translate through `UixLabelsProvider` `slaTimer` (`states` merges per state); `locale` defaults to the provider's (`useUixLocale()`); `slaTimer` is in every language pack.
- **Time:** no fixed tick. One shared scheduler wakes each timer when its minute or state changes, on whole seconds so a queue re-renders together, and nothing while the tab is hidden. `now` fixes the clock for tests. Nothing animates. `announce` (off by default) says a crossing into a worse level once, politely; never for a queue.
- **Model:** `slaStatus(input, now)` gives `{ state, level, remaining, deadline, stopped, nextChangeAt }`; `slaSortValue` the column's key (`SLA_SORT_LAST` for met and none, finite).

### Icons (`@tensor_1/react/icons`)

The TENSOR adoption set also includes `LandmarkIcon`, `KeyboardIcon`, `ArchiveRestoreIcon`,
`CalendarSyncIcon`, `CheckSquareIcon` (an alias of `SquareCheckBigIcon`), `FileKeyIcon`,
`RadarIcon`, `SmilePlusIcon`, `TowerControlIcon` and `UserSearchIcon`. They share the same
size, stroke, tone and decorative/named accessibility behavior as the existing icons.

The UIx icon set (HAR-996): 237 glyphs drawn in `currentColor` at the `--uix-icon-*` sizes. Icons come only from UIx
(workspace ADR-0038); no product adds an icon library. The glyphs are Lucide's (ISC); the licence travels in
`THIRD_PARTY_NOTICES.md`. Import the CSS once: `@tensor_1/tokens/components/icon` (also in the bundle).

```tsx
import { ShieldCheckIcon, TriangleAlertIcon, Icon } from '@tensor_1/react/icons';
import type { UixIcon, IconName } from '@tensor_1/react/icons';

<ShieldCheckIcon />                                   // decorative: aria-hidden, 20 px (md)
<ShieldCheckIcon size="sm" tone="success" label="Verified" />   // role="img" with a name
<Button icon aria-label="Delete"><Trash2Icon /></Button>         // the button carries the name
<Icon name={entityIconName} />                          // chosen at run time (loads the whole set)
const icons: Record<EntityType, UixIcon> = { incident: SirenIcon, change: GitBranchIcon };
```

- **Migrating from `lucide-react`:** import from `@tensor_1/react/icons` and add `Icon` to the name: `ShieldCheck` → `ShieldCheckIcon`. The older Lucide names the products use are kept as aliases (`AlertTriangleIcon`, `CheckCircle2Icon`, `Loader2Icon`, …). `etc/icon-names.json` maps every Lucide name to its UIx component and glyph, for a codemod. `LucideIcon` becomes `UixIcon`.
- **Size:** `sm` 16 px, `md` 20 px (default), `lg` 24 px, or any CSS length or pixel number. A product sizing class (a Tailwind `size-4`) wins over the default.
- **Tone:** `current` (default, inherits the text colour), `muted`, `accent`, `success`, `warning`, `danger`, `info`.
- **Accessibility:** decorative unless `label` is set. Never let an icon carry meaning alone; pair it with text.
- **Bundle size:** each `<Name>Icon` is tree-shaken; one icon adds well under 3 KB minified. `<Icon name>` and `ICON_GLYPHS` load all of them.
- **A glyph is missing?** Add its Lucide name to `scripts/icon-names.txt`, run `node scripts/generate-icons.mjs <lucide-react dir>` and release. Do not paste an SVG into a product.
### Session timeout (`SessionTimeout`, `useSessionTimeout`)

Warns before a session ends, lets the person stay with one press and keeps their drafts when it does
end (WCAG 2.2.1 Timing Adjustable, 2.2.6 Timeouts; UIx enterprise UX study, roadmap #24). Render it once,
near the root of the app. Docs: Patterns → Session timeout.

```tsx
<SessionTimeout
  expiresAt={session.expiresAt}                                       // Date or epoch ms; pass the new one after a renewal
  onExtend={() => api.renewSession().then((s) => s.expiresAt)}        // or return the new expiry
  onSignOut={signOut}
  onSignIn={() => signIn({ returnTo: location.href })}
  onPersistDrafts={(reason) => drafts.saveAll(reason)}                // 'warning' (still signed in), then 'expire'
  onExpire={forgetSession}
/>
<SessionTimeout idle={{ timeout: 15 * 60_000 }} pauseWhenHidden onExtend={() => {}} onSignOut={lock} />   // a till's own idle clock
```

- **Warning:** `warnBefore` (default 2 minutes) before `expiresAt`, or before the end of an `idle` timeout (the earlier
  of the two), an alert dialog opens with a countdown, "Sign out" and "Stay signed in" (focused, primary). Escape is Stay.
  `onExtend` may be async (the button shows it is working); a rejection keeps the dialog open with `extendFailed`.
- **Screen readers** hear the dialog once, as it opens: title, description and the time left in words. The countdown is a
  `timer` (not live) that ticks once a second and holds the time in words ("1 minute, 59 seconds", CLDR plurals through
  `Intl`, `locale` or `dateFormat.locale`) for anyone who reads it.
- **The end:** `onPersistDrafts('expire')`, then `onExpire`. The dialog becomes "You have been signed out" and says whether the
  drafts were kept (`draftsSaving` → `draftsKept` / `draftsFailed`, a status), with "Sign in again" (`onSignIn`) and "Close".
- **Activity:** with `idle`, `pointerdown`, `keydown`, `wheel`, `touchstart` and `scroll` restart the idle time before the
  warning (`idle.events` replaces the list). Activity during the warning does not renew: only Stay does.
- **Hidden tabs:** the clock reads the wall clock at each check, so a throttled tab or a laptop waking from sleep is right at
  once. `pauseWhenHidden` stops the clock while the tab is hidden, for a deadline that is the product's own (off by default:
  a server expiry runs on).
- **Words:** `labels` or `UixLabelsProvider` `sessionTimeout` (`DEFAULT_SESSION_TIMEOUT_LABELS`). `useSessionTimeout(options)`
  is the clock alone (`phase`, `remaining`, `extend`, `extending`, `extendFailed`, `drafts`, `touch`).
- `Modal` gains `closeButton={false}`: no × in the header, for a dialog whose footer holds every way out.

### SchedulingCalendar

A month, week or agenda of UTC ranges in one explicit IANA zone (HAR-1347, HAR-1506). The calendar draws; the
consumer owns every word, count and ranking.

```tsx
import { SchedulingCalendar, layoutMonthSpans, schedulingGridDays } from '@tensor_1/react';
import { TriangleAlertIcon } from '@tensor_1/react/icons';

// The item: one hue dimension (band), one state channel (status), markers with text.
const entry = {
  id: 'e1', title: 'Firewall rule update', start: '2026-10-06T08:00:00Z', end: '2026-10-06T09:00:00Z',
  band: 'high',            // 'none' | 'low' | 'medium' | 'high' — only 'high' is filled
  status: 'tentative',     // 'tentative' | 'committed' | 'live' | 'done' | 'dead' — line style, never a hue
  markers: [{ id: 'm', label: 'Needs sign-off', emphasis: 'warning', icon: <TriangleAlertIcon /> }],
  accessibleName: 'Firewall rule update, high, tentative, 6 October 10:00 to 11:00',
};
// A window: neutral, hatched, named, focusable. `global: false` never gets the global treatment.
const hold = { id: 'w1', label: 'Quarter close', kindLabel: 'Hold', scopeLabel: 'Payroll services', pattern: 'cross',
  start: '2026-10-04T22:00:00Z', end: '2026-10-09T22:00:00Z' };

// Controlled month: the consumer ranks, cuts and counts; the calendar renders what it is given.
const grid = schedulingGridDays('2026-10-07', 'month', 1);
const spanLayout = layoutMonthSpans(spansInSalienceOrder, grid, { timeZone, weekStartsOn: 1 }); // lanes in the order given
<SchedulingCalendar timeZone="Europe/Berlin" anchorDate="2026-10-07" showHeader={false}
  entries={multiDayEntries} overlays={[hold]} spanLayout={spanLayout}
  dayEntries={{ '2026-10-07': topThree }}                                        // already ranked and cut
  days={{ '2026-10-07': { count: 50, overflowCount: 47, label: '50 items' } }}   // "+47 more", never entries.length
  maxEntriesPerDay={3} onShowMore={(date) => openDay(date)}                      // a controlled day never expands in place
  onSelectEntry={openItem} onSelectOverlay={openWindow} onSelectDate={openDayView}
  legend={legendOfWhatIsOnScreen} legendCaption="Times in Europe/Berlin"
  notice={truncated && <p>Showing the first 2,000 items.</p>} emptyNote="Nothing is scheduled this month." />
```

- **Drawn once.** An entry or window that covers several days is one bar per week row, in lanes above the chips
  (`windowLaneCap`, `spanLaneCap`, default 2 each). Windows never take a chip slot. A row with more spans than lanes
  shows "+N" and calls `onShowMore` with the first day that has a hidden span.
- **Day membership is end-exclusive in `timeZone`**: 22:00–00:00 is on its start day only.
- **Fixed geometry.** With `days` / `dayEntries` (or `maxEntriesPerDay` plus `onShowMore`) every cell keeps one
  height: the head, the lane caps, the chip rows and the "+N" line. A chip reads `HH:MM title` (24 h, in the zone)
  unless `renderEntry` replaces it.
- **Week and Day as a time grid** (`timeGrid`, HAR-1509): day columns on an hour axis.

  ```tsx
  <SchedulingCalendar view="week" timeGrid timeZone="Europe/Berlin" anchorDate="2026-10-07" showHeader={false}
    entries={entries} overlays={windows} days={dayCounts} now={serverNow}
    canMove={userMayMove} step={15}
    onProposeMove={(id, { start, end, adjusted }) => reschedule(id, start, end)}   // the server decides; the calendar never moves an item
    onSelectEntry={openItem} onShowMore={openDay} />
  ```

  - A column is as tall as its day (23, 24 or 25 hours); an item sits at its real time. `view="day"` is one column.
  - An entry that crosses midnight by up to `topLaneCrossMidnightMinutes` (default 360) is one item in two joined
    parts; all-day (`allDay`), longer and later-running entries go to the lane above the hours (`placesInTopLane`).
  - Moves are proposals: drag, or Shift and an arrow key, then Enter (Escape drops it). An entry whose props do not
    change stays where it was, so a refused move snaps back by construction. `movable: false` pins an entry.
  - Overlapping items share at most `maxLanes` lanes, fewer in a narrow column; the column "+N" is the consumer's
    `days[date].overflowCount`. `renderEntry(entry, { availableLines })` says how many text lines fit.
- **Agenda grouped by day** (`agendaGroups`, HAR-1520): the consumer builds the day groups and the calendar renders
  them in order, each under a heading.

  ```tsx
  <SchedulingCalendar view="agenda" timeZone="Europe/Berlin" anchorDate="2026-10-07" entries={[]} showHeader={false}
    agendaGroups={[
      { date: '2026-10-07', annotations: [hold], rows: firstTen, hiddenCount: 4 },   // "4 not shown — open day"
      { date: '2026-10-08', rows: [], hiddenCount: 12, continuesCount: 2 },           // the heading stays
    ]}
    onSelectEntry={openItem} onSelectOverlay={openWindow} onShowMore={openDay}
    notice={truncated && <p>Showing the first 500 items.</p>} />
  ```

  Above `virtualizeAbove` rows (default 200) the agenda is one scroller of 44 px rows and only the rows near the
  viewport are mounted, on the server too; each window note then has a row of its own under the heading. In a box
  of 576 px or less those rows are 64 px with three lines: the title, the time, then markers and status. A row
  there holds one line of title, so `renderEntry` content must fit one line. A row shows its status as words and
  its markers with their text. Its time is two times of day when the entry starts on that day and ends within a
  day by the clock; otherwise both ends go through `formatInstant` (pass a short form for narrow screens: an end
  that does not fit its half of the line is cut), and an `allDay` entry reads `labels.allDay` or the days it
  covers. Crossing `virtualizeAbove` swaps the two forms, which resets focus and scroll inside the agenda. Type
  the groups with `SchedulingAgendaGroup`.
- **A narrow month** (`monthDensity="counts"`): a cell is the date, the consumer's `days[date].count` and its markers.
  No entry is drawn and none is counted: a row's "+N" is for windows over `windowLaneCap` only. The setting does not
  touch the week.
- **Keyboard (HAR-1527).** The month grid, the time grid and the agenda are each **one tab stop**; no item is a
  tab stop of its own.
  - Month: arrows move between days, Home/End go to the first/last day shown. **Enter** on a day with items moves
    into them (ArrowUp/ArrowDown, Home, End between them; Enter calls `onSelectEntry`; **Esc** returns to the day).
    **Space** or a click on the day number calls `onSelectDate`; so does Enter on a day with no items.
  - Week/Day time grid: the tab stop is a day head (ArrowLeft/ArrowRight between days). Enter goes into the
    day's items and windows. On an item, Enter selects it, or confirms a pending move (`onProposeMove`); Esc drops
    a pending move, otherwise returns to the day head.
  - Agenda (grouped or flat): ArrowUp/ArrowDown, Home and End walk rows, window notes and "open day", also
    through the rows a long agenda has not mounted yet.
  - The keys act on the calendar's own items only: a field or link you render inside a cell or an item keeps its
    keys. A row's "+N" is reached from the day it opens. An item reached with the pointer takes the tab stop to
    its day. Esc on an item returns to its day and is not passed on; a second Esc reaches a surrounding dialog.
  - A day button is named with the date and `days[date].label` (the count and the highest signal), through
    `labels.dayName` (`'{date}, {label}'`). If your labels already say the date, set `dayName: '{label}'`.
  - To put focus back on an item after closing your own panel: `querySelector('[data-item-id="…"]')?.focus()`.
- **Emphasis.** `entry.emphasis: 'highlight' | 'dim'` sets `data-highlight` / `data-dim` on that item in every
  view. Highlight is a heavier edge in the text colour and a heavier weight, dim is quieter text;
  neither changes a hue, the line style of the state, or the band's leading edge. With forced colours a
  highlighted title is underlined and dimmed text is grey.
- **`<List roving>`**: the items are one tab stop (ArrowUp/ArrowDown, Home, End; Enter or Space activates the
  focused item's `onClick`). A control inside an item keeps its own tab stop and keys. Items may be wrapped or
  rendered later by a child component.
- **Print (HAR-1541).** The stylesheet has `@media print` rules; add no print CSS of your own. On paper the same
  markup has no scroller, fits the page width, and keeps a week row or an agenda row on one page. The colours are
  the `--uix-print-*` tokens (light, whatever theme the screen has). Nothing depends on a background: the `high`
  band is a heavy edge on a paper surface (on paper `--calendar-band-high-fill` is the paper's and the edge reads
  the new `--calendar-band-high-edge`; no screen rule reads it), each window pattern has an edge style of its own (`solid`, `diagonal` dashed, `cross`
  double, `dotted` dotted), and the hour lines are drawn as lines. Month chips wrap to show the whole title, and
  a time-grid item is at least as tall as its time and grows to hold its words (one too short for a line on a
  screen prints them too). The header's buttons, the "now" line and a pending move are not printed; the period
  title, the zone label and the legend are. A long agenda mounts every row while the page prints (`beforeprint`,
  or print media) and is a window of rows again afterwards. One limit: `window.print()` called from inside a
  React effect, on mount or later, runs before those rows are there. Such a page calls it from an event handler
  or a timer, or passes `virtualizeAbove={Infinity}`.
- **Colour.** Every calendar colour is named once at the top of `scheduling-calendar.css` (`--calendar-*`).
- **Deprecated, still working in 2.x:** `entry.state` / `SchedulingEntryState`, `overlay.kind` /
  `SchedulingOverlayKind` and the `previous` / `next` labels. An entry with `state` is no longer tinted: the two
  problem states show a marker with the word for that state.

### SchedulingTimeline

Lanes of bars on a time axis (HAR-1364, HAR-1521): schedules by service, rollout rows, renewal markers. It pairs
with `SchedulingCalendar`: the same item API (`band`, `status`, `markers`, `accessibleName`), the same explicit
time zone, the same proposal model for moves.

```tsx
<SchedulingTimeline
  lanes={services.map((s) => ({ id: s.id, label: s.name }))}
  groups={[{ id: 'pay', label: 'Payments', laneIds: ['checkout', 'ledger'], collapsed, summary: { count: 7 } }]}
  onToggleGroup={(id) => toggle(id)}
  items={rows.map((r) => ({ id: r.id, laneId: r.serviceId, title: r.title, start: r.start, end: r.end, band: r.band, status: r.status, markers: r.markers }))}
  range={{ start: weekStart, end: weekEnd }} scale="day" subTicks={[6, 12, 18]} timeZone={tz} now={nowIso}
  overlays={[{ id: 'q4', kindLabel: 'Hold', label: 'Quarter close', pattern: 'diagonal', laneIds: ['ledger'], start, end }]}
  flagOverlaps={false}
  onSelectItem={(item) => open(item.id)}
  onProposeMove={(id, { start, end }) => askToMove(id, start, end)}
  notice={truncated && 'Showing 500 of 1,240 items.'}
  columnNotes={{ '2026-10-08': '12 more not shown' }}
/>
```

- **Axis:** `scale` is `hour`, `day` (default), `week` or `month`. Ticks fall on wall-clock boundaries in `timeZone` (DST and half-hour zones included). `tickWidth` sets the width of one unit; the axis scrolls inside the component and the lane column stays put. On a `day` axis `subTicks` (local hours) draws minor ticks inside each day; on an `hour` axis an hour that occurs twice (the clocks went back) shows its UTC offset.
- **Groups:** `groups` puts lanes into collapsible blocks, in the order given; a lane no group names is drawn after them. A collapsed group is one row with `summary.count` and `summary.markers`, which the consumer supplies: the timeline derives no count, and the `groupSummary` label words it (`Items: {count}` by default). That row stands for the lanes it hides: when a window covers one of them (or every lane), the row gets a strip under its head, one sub-row tall, and the window is drawn there, where the group label cannot lie over it. With `onToggleGroup` the consumer owns `collapsed`; without it the group opens and closes itself.
- **Bars:** bars that share time in a lane stack in sub-rows, packed by `packLanes`. A bar is drawn at least 24 px wide (`--timeline-bar-min`) and is packed as that wide, so two bars never cover each other and each is a 24 × 24 px target with nothing over it. The price is height: where bars are closer together than 24 px of axis, a lane takes more sub-rows than it has bars running at once. On a month axis at the default `tickWidth` 24 px is about six days, so a lane of daily bars is six sub-rows tall; a wider `tickWidth` brings it back down. The packing follows the width of the track (it is measured), and when it changes the first row in view is kept where it was. Only `band="high"` is filled; `status` is a line style; `markers` are shapes or icons with text. `renderItem` replaces the bar text, which is cut at a word: a first word that does not fit is not shown, so no part of a word or of a time is. The full title is in the name and the `title` tooltip.
- **Stacking flag:** by default a bar that shares time with another bar of its lane is hatched (`data-conflict`) and its name says so (`labels.conflict`). With `flagOverlaps={false}` the stacking stays and the hatch and the words go: the consumer says what clashes, with a reason, through `markers`.
- **Windows and markers:** an overlay is one neutral element with a `pattern` and its `kindLabel`, name and `scopeLabel` as text, however many rows there are. `laneIds` limits it to the rows of those lanes (unset: every row). With `onSelectOverlay` each window is a named button; without, windows are listed for screen readers. `markers` (a point in time, optionally with `laneIds`) and `now` are one line each. The now-line is neutral.
- **Moving:** three models, chosen by the callback.
  - `onProposeMove(id, { start, end, adjusted })`: drag a bar, or press Shift+←/→ to build a pending move, Enter to send it and Escape to drop it. One call per finished gesture. The timeline never moves the bar: an item whose props do not change is back where it was, so a refused move snaps back. Return a promise to keep the outline until it settles. On a week or month axis a step is a calendar day (the wall-clock time is kept across a clock change).
  - `onMoveItem(id, { start, end })`: the 2.x model, one call for every key press and every drop.
  - `onResizeItem(id, { start, end })`: Alt+Shift+←/→ moves the end of a bar. Without it there is no resize and no hint offers one.
  Moves snap to `step` (15 min on an hour axis, 1 h on a day axis, 1 day otherwise). `movable: false` pins a bar.
- **Keyboard:** the bars are one tab stop. ←/→ go to the previous or next bar in a lane, ↑/↓ to the nearest bar in the next lane (over group heads), Home/End to the ends of the lane, and Enter selects, or confirms a pending move, never both (a click or Space does nothing while a move is pending). A move that was sent is announced (`moveSent`).
- **Long timelines:** above `virtualizeAbove` rows (default 150) only the rows near the viewport are mounted, and an arrow key that goes to a bar that is not mounted mounts it, scrolls to it and focuses it. The rows counted are the ones passed, `lanes` plus `groups`: the answer does not move with the width, with what is collapsed or with how the bars pack. What is mounted is what the viewport shows plus overscan (under 150 row elements up to a viewport of about 7,000 px). The row of the focused control is never unmounted. `maxHeight` makes the lanes scroll inside the timeline under the axis; without it the page scrolls.
- **Notice and counts:** `notice` is shown above the axis; `columnNotes` puts a note on the column of a day (`YYYY-MM-DD` in `timeZone`).
- **Row heights:** with `groups`, `laneIds` or a virtual window every row has a fixed height (a lane is its sub-rows, a group head one line) and a lane label that does not fit is cut with an ellipsis. A timeline that uses none of them keeps rows that grow with their label.
- **Colour:** every colour is named once at the top of `scheduling-timeline.css` (`--timeline-*`). Forced colours are handled in `forced-colors.css`, as for the calendar.
- **Print (HAR-1541).** The stylesheet has `@media print` rules; add no print CSS of your own. On paper the timeline has no scroller and nothing sticks: the axis is fitted to the page width and the bars follow (every position is a share of the axis), and a lane stays on one page. The colours are the `--uix-print-*` tokens (light, whatever theme the screen has). Nothing depends on a background: the `high` band is a heavy edge on a paper surface (on paper `--timeline-band-high-fill` is the paper's and the edge reads the new `--timeline-band-high-edge`; no screen rule reads it), each window pattern has an edge style of its own, and the grid lines are drawn as lines. A note on the column of a day is not cut at its column (notes on neighbouring days can meet on a narrow page). The "now" line and a pending move are not printed. A timeline over `virtualizeAbove` rows mounts every row and bar while the page prints and windows again afterwards; a page that calls `window.print()` from inside a React effect calls it from an event handler or a timer, or passes `virtualizeAbove={Infinity}`. Limits: a bar keeps its share of the axis, so on a narrow page a short bar shows its time and not its title (the title is still the bar's name); and the bars are packed into sub-rows for the width the timeline had on the screen, so print from a window about as wide as the page when bars are short and close together.
- **Deprecated, still working in 2.x:** `item.state` / `SchedulingEntryState`, `overlay.kind` / `SchedulingTimelineOverlayKind` and the `states` / `overlays` labels. A bar with `state` is no longer tinted: the two problem states show a marker with the word for that state, and the kinds are told apart by pattern.
- Pure helpers are exported for tests and server code: `timelineTicks`, `timelineSubTicks`, `timelineRepeatedHourOffset`, `placeSpan`, `layoutLane`, `shiftSpan`, `snapToStep`, `pixelsToMs`, `defaultTimelineStep`, `timelineStepDelta`.

### Calendar model (zoned days, hour slots, lanes)

Pure functions for calendar geometry in one explicit IANA display zone (HAR-1504). They use only
`Intl.DateTimeFormat`, never the process time zone, and never a fixed day length: DST days have 23 or 25
hours. Every interval is half-open, `[start, end)`.

```ts
zonedDayBounds('2026-10-25', 'Europe/Berlin');   // { start: 2026-10-24T22:00Z, end: 2026-10-25T23:00Z } (25 h)
zonedHourSlots('2026-10-25', 'Europe/Berlin');   // 25 slots; '02' twice, offsetLabel '+02:00' then '+01:00'
zonedHourSlots('2026-03-29', 'Europe/Berlin');   // 23 slots; no '02'
addZonedDays('2026-10-24T20:00Z', 1, 'Europe/Berlin');  // { instant: 2026-10-25T21:00Z, adjusted: null }
addZonedDays('2026-03-28T01:30Z', 1, 'Europe/Berlin');  // 03:30 local, adjusted: 'gap_forward'
zonedDaySpan('2026-10-10T22:00Z', '2026-10-11T22:00Z', 'Europe/Berlin'); // { start: '2026-10-11', end: '2026-10-12' }
enumerateDateKeys({ start: '2026-10-11', end: '2026-10-12' });            // { dates: ['2026-10-11'], truncated: false }
```

- **Days:** `zonedDayBounds(dateKey, tz)` is the day's first instant and the next day's first instant, so the end of
  one day is the start of the next. A day whose midnight is skipped starts at its first existing instant (01:00).
- **Hour slots:** `zonedHourSlots(dateKey, tz)` gives one `{ instant, label, offsetLabel }` per real hour start.
  `label` is the local hour (`'00'`–`'23'`); `offsetLabel` (`'+02:00'`) is set on both occurrences of a repeated
  hour and is `null` otherwise.
- **"+1 day":** `addZonedDays(instant, n, tz)` keeps the wall-clock time. A repeated wall time keeps the source's
  offset; a skipped one moves forward once and returns `adjusted: 'gap_forward'`, so the caller can announce it.
- **Day membership:** `zonedDaySpan(start, end, tz)` returns the days an entry touches as `[start, end)` date keys;
  an entry ending at local 00:00 does not touch the next day. It throws a `RangeError` when `end` is not after
  `start` and never swaps. `enumerateDateKeys(span, { limit })` lists them (default limit 370, `Infinity` for none)
  and returns `truncated: true` instead of stopping silently.
- **Lanes:** `packLanes(intervals, maxLanes, { order })` assigns first-fit lanes; overlapping intervals never share a
  lane, touching ones may. Intervals that do not fit get `lane: null`, and each overlap cluster reports its
  `laneCount` and `overflow`. `order: 'start'` (default) is greedy by start, then end, then id; `order: 'given'`
  packs in input order, so a consumer's ranking decides who gets a lane.
- **Top-N:** `rankOverflow(items, compare, n)` is a stable sort and cut: `{ visible, hidden }`. `hidden` counts only
  what it was given; show the consumer's own total when it has one.
- **Formatters:** `cachedDateTimeFormat(locale, options)` returns one shared `Intl.DateTimeFormat` per locale and
  options shape. The model formats through it, so a 2,100-entry month builds at most a handful of formatters.
- **Deprecated:** `zonedDateSpan` (end-inclusive, swaps inverted ends) and `enumerateDateSpan` (stops silently at
  370) are unchanged in 2.x. Use `zonedDaySpan` and `enumerateDateKeys`.

### Calm kit: glance cards, quiet status and the arrival (2.56.0)

For a home page that greets before it warns: one question per card, red only for what is broken now, and motion once on the first paint. Phase 1 of the TENSOR calm-home proposal (2026-11-04).

**Status, quietly.** `StatusDot` is a dot and a word, no box: `neutral` (a fact, in ink), `info`, `warning`, `critical` (`danger` is an alias), and `success` for a service list. The word and the dot both wear the tone's text colour, so the dot clears 3:1 on the surface, the app background and the tone's own tint; `quiet` keeps the word in ink. The `critical` StatusPill is now the danger tint with the danger words (semibold) instead of a solid red fill; the destructive `Button variant="danger"` is the one solid red left.

```tsx
<StatusDot tone="critical">Läuft gerade</StatusDot>
<StatusDot tone="warning">SLA in 1 Std. 40 Min.</StatusDot>
```

**Glance cards.** `ChartCard` asks a question (`question`, a heading), answers it (`headline` large, `answer` short), holds one chart and a `note` line; `empty` replaces all of it with one sentence. The chart is one of:

- `GlanceLineChart` (`@tensor_1/react/chart` or `/chart/preset`) shows one series in `--uix-chart-series`, with an end label, a soft area fade, and an optional dashed `forecast`. It uses three dashed gridlines, sans tabular axis digits, and a dark tooltip with a crosshair. Pass `ariaLabel` and `categoryLabel` for the hidden data table. Use `area={false}` to show the line on its own.
- `PairedBarChart` (same entries) shows the measured bar with a blue gradient beside its flat grey comparison. On a wide card the buckets stay together (at most 72 px each, left-aligned) instead of spreading across it; `ChartPanels` with a bar panel does the same. It holds up to 12 weeks or months, or the days of one month; it warns above 31 buckets. On a card wider than a week of days needs, show the month or make the card narrower. Pass `format` to write the tooltip and the axis in the reader's number format. Put the key in `note` with `ChartLegend`.
- `BarList`: label, bar, value per bucket; every value written out.
- `Meter target={95} targetLabel="Ziel 95 %"`: an ink mark at the goal, said after the value.
- `StatusStrip`: one cell per service and only the affected ones listed, critical first.
- `Sparkline`: an ink-grey line with a dot on the latest value. `null` is a gap (never zero), `target` a dashed reference line, and a crossed `threshold` turns the last dot into an amber diamond. `valueText` keeps the value in text ("label: value" for a screen reader) and `showValue` writes it beside the line. Decoration unless you pass `label` or `valueText`. Say the target or threshold in `valueText`: the marks are not read out on their own.

  ```tsx
  <Sparkline values={[99.9, 99.8, null, 99.1, 99.6]} target={99.5} label="Verfügbarkeit, 5 Tage" valueText="99,6 %, Ziel 99,5 %" showValue />
  ```

The option builders are public for your own glance charts: `glanceLineOption`, `pairedBarsOption`, `uixGlanceBase` (pure functions of `uixChartTokens()`).

```tsx
<ChartCard question="Wächst der Rückstand?" headline={<Count value={85} arrive />} answer="offen, Prognose 140 bis 23. Nov."
  note="Gestrichelt: Prognose." arriveIndex={5}>
  <GlanceLineChart ariaLabel="Offener Rückstand, 12 Wochen" categoryLabel="Woche" name="offen"
    categories={weeks} values={backlog} forecast={{ categories, values, name: 'erwartet', label: 'Prognose 140' }} />
</ChartCard>
```

**The arrival.** Wrap the page in `Arrive` and mark the cards in reading order with `ArriveItem index` (or `ChartCard arriveIndex`). On the first mount the cards fade and rise 8 px, 45 ms apart, over 420 ms; lines trace in (700 ms, 150 ms after their card), bars grow 25 ms apart (500 ms) and `Count arrive` counts up (300 ms). Then the stage rests: a re-render, a refetch or new data never replays it, and the resting state is the finished page. `name="home"` remembers it for the browser session (sessionStorage), so a reload or a route change back does not replay it either. A product dashboard should always pass `name`: a page people open many times a day arrives once per session, not on every visit (the frequency rule, Foundations → Motion); `ready={!loading}` waits for the data. Under reduced motion each card only fades for 160 ms and the marks are drawn at once. `useArrive()` tells your own marks whether the stage is playing; plain markup opts in with `.uix-arrive__item`, `.uix-arrive__trace` (an SVG stroke with `pathLength="1"`), `.uix-arrive__grow` and `.uix-arrive__slide`.

```tsx
<Arrive name="home" ready={!loading}>
  <ArriveItem index={0}><RunningNow /></ArriveItem>
  <ArriveItem index={1}><Stat label="Warten auf Sie" value={<Count value={16} arrive />} /></ArriveItem>
  …
</Arrive>
```

**Tokens.** The status families are softer in light and dark (fills, words, dots and tints; overdue follows danger), all AA. Palette v2: `--uix-chart-1..8` are blue (the series), teal, violet, green, plum, olive, cyan, moss, with no red and no amber slot; `--uix-chart-1` stays the brand blue (`#0455E6`, dark `#3280FC`); `--uix-chart-series` (= chart-1) and `--uix-chart-series-soft` are new. The arrival timings are `--uix-dur-arrive`, `--uix-stagger-arrive`, `--uix-delay-arrive-trace`, `--uix-dur-arrive-trace`, `--uix-dur-arrive-grow`, `--uix-stagger-arrive-grow`, `--uix-dur-arrive-count` and `--uix-arrive-rise`.

### Two-axis grids: MatrixInput and MatrixHeatmap

`MatrixInput` fills a grid of choices, one per row and column, from the keyboard alone. `MatrixHeatmap` shows how many items sit in each cell, each cell's named band, and a way to the items behind it. Neither has words of its own: `labels`, the axes, the options and the bands come from you.

Both are a `role="grid"` table with one tab stop. Arrow keys move between cells, Home and End along a row, and Ctrl+Home and Ctrl+End to the corners. A wide grid scrolls inside its own container with the row headers sticky, so it never widens the page. Set `--uix-matrix-max-height` to keep the column headers in view down a long grid too; without it the page scrolls the grid and they scroll away with it.

```tsx
<MatrixInput
  aria-label={t('impact')}
  rows={criteria}             // { id, label, description? }
  columns={horizons}
  options={[
    { value: 'na', label: t('notRated'), unrated: true },
    { value: 'low', label: t('low'), tone: 'success' },
    { value: 'high', label: t('high'), tone: 'danger' },
  ]}
  value={value}               // value[rowId][columnId]
  onChange={(next, change) => setValue(next)}
  rowAxisLabel={t('criterion')}
  labels={{ empty: t('choose') }}
  getCell={(rowId, columnId) => ({ help, error, disabled, readOnly })}
/>
```

- Each cell is a `Select`: Enter, Space or a typed letter opens the choice, and focus returns to the cell. Keep `options` stable, because a new array redraws every cell.
- A cell with no value shows `labels.empty`, and so does one naming an option no longer in `options`: keep a retired option in the list, `disabled`, while stored data can hold it. An `unrated` option is a value, drawn apart from both a level and an empty cell.
- `help` shows under the grid while the cell has focus or the pointer, and a corner mark says a cell has some. `error` shows in the cell.
- `disabled` and `readOnly`, on the grid or one cell, keep the cell reachable and readable: the keys still move through it.

```tsx
<MatrixHeatmap
  aria-label={t('risks')}
  rows={impact}
  columns={likelihood}
  cells={[{ rowId: 'severe', columnId: 'likely', count: 12, band: { label: t('critical'), tone: 'danger' } }]}
  onOpenCell={(cell) => openPeek(cell)}
  rowAxisLabel={t('impact')}
  columnAxisLabel={t('likelihood')}
  labels={{ empty: t('noData') }}
/>
```

- Each cell shows its count and its band, and is named by its two axes, band and count. Give a cell `href`, with `renderLink` for your router, to make it a link: it navigates and does not call `onOpenCell`.
- `count: 0` shows a zero. `hideCount` shows the band alone, for a zero you would rather not print. A row and column left out of `cells` is drawn empty (dashed, `labels.empty`), and can still be opened: `onOpenCell` gets only its `rowId` and `columnId`.
- Tones are `neutral`, `info`, `success`, `warning`, `attention` and `danger`, always beside their words.

### ListSummary: long lists of names

A cell that lists sixteen roles makes every row of its table tall. `ListSummary` shows a count, the first `max` names (default 3) and the words for the rest, with one button that shows the whole list in place and hides it again (`aria-expanded`, `aria-controls`). A list only one name longer than `max` is shown whole, because hiding a single name saves no space. Every word is a prop; the defaults are English.

```tsx
import { ListSummary } from '@tensor_1/react';

<ListSummary
  items={roles.map((r) => r.name)}
  count={(n) => `${n} Rollen`}
  more={(n) => `und ${n} weitere`}
  expandLabel="Alle anzeigen"
  collapseLabel="Weniger anzeigen"
  empty="Keine Rolle"
/>
```

The toggle sits in the line of names: underlined, so colour is not its only cue, with a 24 px hit area that leaves the line height alone (`.uix-list-summary__toggle`).

### FilterEditor (typed column filters)

`FilterEditor` is the content of one column-filter popover with a typed value (HAR-1365; TENSOR's
`table-filter-editor.tsx`, MOTUS's "+ filter"). `summarizeFilter` turns the applied value into the chip text.
`FilterPopover` stays for the single-string case.

```tsx
const field: FilterField = { id: 'state', label: t('state'), kind: 'enum', options: states };
<Popover anchor={chipRef} popover="manual">
  <FilterEditor field={field} value={draft} onValueChange={setDraft} onApply={() => apply(field.id, draft)} onClear={() => clear(field.id)} />
</Popover>
<Chip onClick={edit} onRemove={remove}>{summarizeFilter(field, applied, { formatDate: formatDisplayDate })}</Chip>
```

| `kind` | Value | Editor |
|---|---|---|
| `enum` | `{ values: string[] }` | checkboxes; a diacritic-insensitive search above more than `searchThreshold` (8) options; Select all / Clear selection |
| `text` | `{ operator, text }` | condition (`contains`, `not-contains`, `is`, `is-not`, `starts-with`) + text; Enter applies |
| `number` | `{ operator, value, to? }` | condition (`eq`…`gte`, `between`) + value(s), optional `unit` |
| `date-range` | `{ from?, to? }` | two date fields that bound each other |
| `boolean` | `{ value?: boolean }` | Any / Yes / No (`trueLabel`, `falseLabel`) |
| `reference` | `{ values: { value, label }[] }` | `onSearch(query)` → records, debounced (`searchDelay`), with loading, empty and error (retry) states; chosen records as removable chips |

`isFilterEmpty`, `emptyFilterValue`, the operator lists and all words (`labels`) are exported, and the value is plain
data for your own query string. Stale search results are ignored.

**Presets (enum, HAR-1505).** `field.presets` names selections the product defines, e.g. a default scope. They
render as toggle `Chip`s (`aria-pressed`) in a labelled group above the search box and options. Activating one
replaces the selection with its `values`; the preset whose values equal the selection (as a set) is pressed, so
ticking another option un-presses it. `summarizeFilter` then returns the preset's label (the `preset` summary
label, default `'{label}'`; use `'{field}: {label}'` to keep the column name), and `matchFilterPreset(field, value)`
returns the matching preset for your own use. The group's name is `labels.presets` (default "Presets").

```tsx
const state: FilterField = {
  id: 'state', label: t('state'), kind: 'enum', options: states,
  presets: [
    { id: 'open', label: t('openWork'), values: ['new', 'open', 'pending'] },
    { id: 'all', label: t('all'), values: states.map((s) => s.value) },
  ],
};
```

Every `FilterEditor` word can also come from `<UixLabelsProvider labels={{ filterEditor: { … } }}>`; an
explicit `labels` prop still wins.
### EntityPicker

A form field that holds one record found by an async search (HAR-1366; TENSOR's `entity-picker.tsx` and its
person, incident and CI pickers; MOTUS's author filter). Built on `SearchSuggest`.

```tsx
<Field label={t('assignee')} htmlFor="assignee" hint={t('assigneeHint')}>
  <EntityPicker id="assignee" name="assignee_id" label={t('assignee')} value={assignee} onValueChange={setAssignee}
    onSearch={(q) => api.people.search(q)} labels={{ none: t('choosePerson') }} />
</Field>
```

- **Chosen:** the record shows in the field (title plus its last breadcrumb, or `renderValue`), with a × named "Clear {title}". Choosing the field again opens a fresh search; Escape with an empty query returns to the record.
- **Searching:** debounced (`delay`, 250 ms) from `minQueryLength` (0) characters, with loading, empty and error states. **Retry is a list row**, so arrow keys reach it. Stale results are ignored. Focus returns to the field after a choice.
- **Forms:** `name` posts the chosen id in a hidden input; `id` and the `Field` hint and error wire to the active control. `SearchSuggest` gains `inputId` and `inputDescribedBy` for the same purpose.

### Lightbox

A full-screen media viewer (HAR-1367; TENSOR's capture viewer, MOTUS's programme gallery and photo zoom).

```tsx
<Lightbox items={photos.map((p) => ({ src: p.url, alt: p.alt, caption: p.caption, width: p.w, height: p.h }))}
  index={index} onIndexChange={setIndex} open={open} onClose={() => setOpen(false)} />
```

- **Moving:** previous/next buttons, ←/→, Home/End and a swipe on touch (`loop` wraps). An announced "{index} of {total}" counter and the caption sit under the media.
- **Size:** "Show actual size" switches between fitted and natural size; the stage scrolls when zoomed.
- **Video:** `kind: 'video'` renders a native player, which keeps its own arrow keys.
- **Dialog:** native `<dialog>`. Focus starts on Close, Escape and a backdrop click close it, and focus returns to the opener. Every word is in `labels`.
- **Image size:** pass `width` and `height` so an SVG or a slow image keeps its box.

### FileUpload and Attachment

`FileUpload` is a drop zone, file picker and upload list (HAR-984; TENSOR's attachment panel, MOTUS's photo intake). `Attachment` is a row for a file that is already stored (HAR-985).

```tsx
<FileUpload items={uploads} accept=".pdf,image/*" maxSize={20_000_000} maxFiles={10}
  hint="PDF or photos, up to 20 MB"
  onFilesAdded={(accepted) => accepted.forEach(startUpload)}
  onRetry={retryUpload} onRemove={removeUpload} />

<AttachmentList label={`Attachments (${files.length})`}>
  {files.map((f) => (
    <Attachment key={f.id} name={f.name} size={f.size} type={f.type} href={f.url} download
      meta={`${f.addedBy} · ${f.addedAt}`} onRemove={() => confirmRemove(f)} />
  ))}
</AttachmentList>
```

- **The product uploads.** `onFilesAdded(accepted, rejected)` gets the files that passed `accept`, `maxSize` and `maxFiles` (counting `items`). Report progress, success and failure back through `items` (`status`, `progress`, `error`). Rejected files are listed in an alert, one sentence each.
- **Keyboard:** "Choose files" is a real button, described by the `hint`. Dropping is an extra, not the only way in. `capture` opens the camera on phones.
- **List:** each file shows its size and status. Uploads show a progress bar (indeterminate without `progress`), and failures show the reason and a Retry button. `previewUrl` shows a thumbnail, and `onAltChange` asks for alt text on images.
- **Attachment:** the name is the link (`href`, `download`, `renderLink`). It has a quieter `meta` line, a `state` slot (e.g. a "Scanning" `StatusPill`), `actions`, `onRemove`, and `status` `loading` | `error` | `forbidden` (no link, and the reason shown). It's server-renderable.
- Pure helpers: `formatFileSize`, `fileMatchesAccept`, `partitionFiles`, `fileKind`.

### File kit: kinds, the file row and the slim drop row (2.57.0; office kinds 2.59.0)

Attachments that show what they are before you read the name, and an upload you can watch (variation H of the 2026-11-05 attachments study; TENSOR's Anhänge panel). Each kind of file has a hue (`--uix-file-<kind>`) and a Lucide glyph; a row's left edge carries the kind's tint, and that tint becomes the upload fill.

```tsx
<section ref={panel} aria-labelledby="files-h">
  <h3 id="files-h">Anhänge</h3>
  <FileDrop targetRef={panel} accept=".pdf,.log,image/*" onFiles={(files) => files.forEach(startUpload)} />
  <ul className="uix-file-rows">
    {files.map((f) => (
      <FileRow key={f.id} as="li" density="compact" name={f.name} size={f.size} meta={`${f.by}, ${f.at}`}
        state={f.state} progress={f.progress} href={f.url}
        onMoreActions={(e) => openMenu(f, e.currentTarget)} onCancel={() => cancel(f)} onRetry={() => retry(f)} />
    ))}
  </ul>
</section>
```

- **Kinds:** `fileKind(name, mime)` gives one of `img` Bild, `doc` Dokument (Word and other word-processor files), `sheet` Tabelle, `slides` Präsentation, `pdf` PDF, `mail` E-Mail, `code` Code & Konfiguration, `log` Protokoll, `archive` Archiv, `text` Text (`.txt`, `.md`), `other` Datei. `.key` stays `other`: in a ticket it is far more often a private key than a Keynote file. A known extension wins over the MIME type (a `.log` arrives as `text/plain`); pass `''` as the name when only the type is known, as in a drag event. The lists are `FILE_KIND_EXTENSIONS`. The office kinds take the colour people know from the program: Word blue (`doc`), Excel green (`sheet`), PowerPoint orange (`slides`), PDF red (`pdf`), each tuned so it never reads as the danger red (red stays for broken), the attention orange or the brand blue (blue stays for actions); `file-kinds.test.mjs` holds them there. `text` is the grey of `other`. In light four kinds are the calm chart slots. Before 2.59 Word, PowerPoint, PDF and text files were one rose `doc` kind.
- **`FileKindIcon`:** the glyph in the kind's colour (`slides` draws the presentation board, which is new in the icon set; `doc`, `pdf` and `text` share the page glyph) with the extension (`fileTypeLabel`: at most four capitals) as a solid label on the corner, ringed in the surface colour. `size` `sm` 30 px (a compact row), `md` 34 px, `lg` 52 px. Decorative unless you pass `label`. It is server-renderable. (`FileIcon` in `./icons` is the plain `file` glyph, hence the name.)
- **`FileRow` states:** `idle` (files that were already there), `uploading` (the fill scales to `progress`, 0 to 1, or `loaded / size`, with a thin leading edge; "Wird hochgeladen · 62 % · 1,5 von 2,4 MB" and Abbrechen with `onCancel`), `done` (just finished: a check draws on the icon and the fill fades over 1.2 s; render `idle` afterwards), `scanning` ("Wird auf Schadsoftware geprüft", no motion), `blocked` (amber, Details with `onDetails`) and `failed` (red, Erneut versuchen with `onRetry`). `message` replaces the words of the last two. The outcome of an upload is announced once, never the progress.
- **Actions:** `href` makes the download a link (`download` sets the saved name), or pass `onDownload`; `onMoreActions` adds "Weitere Aktionen" for your `Menu`; `actions` replaces both. With a fine pointer they appear on hover and focus; on touch they are always there.
- **`FileDrop`:** one dashed line, "Dateien ablegen oder auswählen", backed by a real file input. The choose button is the one tab stop and opens the chooser; a click anywhere on the row does too. While files are dragged over it (or over `targetRef`, such as the whole panel), it reads their MIME types and names them ("2 Dateien: Bild, Protokoll") and tints itself from the pointer outwards, one colour per kind. A drop hands the files that match `accept` to `onFiles` and the rest to `onReject`.
- **Motion:** tokens only, transform and opacity, nothing loops. Under reduced motion the fill jumps and the check only fades.
- **Words:** German by default. For English pass `FILE_ROW_LABELS_EN`, `FILE_DROP_LABELS_EN` and `FILE_KIND_LABELS_EN` to `UixLabelsProvider` (`fileRow`, `fileDrop`, `fileKinds`) or to one instance's `labels` / `kindLabels`. Sizes use `formatFileSize` in `locale` (default `de-DE`), `sizeBase` or `formatSize`.

### TextDiff

A two-way diff of two texts (HAR-1368; TENSOR's knowledge-article version diff). `DiffViewer` stays the three-way configuration diff.

```tsx
<TextDiff before={v3.body} after={v4.body} beforeLabel={t('version', { n: 3 })} afterLabel={t('version', { n: 4 })}
  label={t('bodyChanges')} context={3} />
<TextDiff before={v3.title} after={v4.title} granularity="word" label={t('titleChanges')} />
```

- **Lines** (`granularity="line"`, the default): a Myers diff. Removed and added lines are paired with their closest counterpart, so a renumbered list still lines up, and only the changed words are marked inside a pair.
- **Words** (`granularity="word"`): prose compared as one flow. Changed words across a space join into one change.
- **Views:** `split` (the default) puts the versions side by side and stacks below about 36rem of container width. `unified` interleaves them.
- **Not colour alone:** changes are `<del>` / `<ins>`, with a −/+ sign and a spoken "Removed:" / "Added:" (`labels`). Struck and underlined words mark changes inside a line.
- **Long texts:** `context` keeps that many unchanged lines around each change. Longer runs fold behind "Show n unchanged lines", and focus moves to the first revealed line. Over `maxTokens` (20 000) a note replaces the diff. Past `maxEdits` (2 000) the changed middle shows as one replacement instead of stalling.
- Pure model for tests and servers: `diffText`, `diffTokens`, `textDiffRows`, `tokenizeText`.

### Decision-grade charts: `chart/analytic`, `ChartPanels`, `CorrelationScatter`, `InsightCard`

Charts that answer a decision (HAR-1553, HAR-1554, HAR-1556). The product computes the data — series, thresholds, events, forecasts with bounds, coverage — and writes the words; UIx draws. `@tensor_1/react/chart/analytic` is its own tree-shaken ECharts build (≤ 185 kB Brotli).

```tsx
import { ChartPanels, CorrelationScatter } from '@tensor_1/react/chart/analytic';
import { InsightCard } from '@tensor_1/react';

<InsightCard
  eyebrow="Delivery health · last 15 days"
  headline="Review is the bottleneck: 18.7 h, over budget for 3 days"
  sowhat="Cap work in Review at 8 or add a reviewer this week."
  status={{ tone: 'warning', label: 'Over budget' }}
  kpis={[{ value: '18.7 h', label: 'Residence in Review',
           comparison: { text: '↑ 3.7 h over the 15 h budget', tone: 'negative' },
           target: { actual: 18.7, target: 15, ranges: [[0, 10], [10, 15], [15, 24]] } }]}
  coverage={{ covered: 412, total: 431, note: 'items timed', partialPeriod: 'Today is partial.' }}
  actions={<Link href="/review?state=waiting">Open the 10 items waiting in Review</Link>}
  layout="split"
  aside={<CorrelationScatter points={points} xLabel="Items in Review" yLabel="Residence (h)"
                             breakpoint={{ x: 9, label: 'Knee ≈ 9 items' }} ariaLabel="…" />}
>
  <ChartPanels
    x={{ type: 'category', values: days }}
    partialLast
    events={[{ at: 'Sep 1', kind: 'Release', label: 'Release freeze starts' }]}
    panels={[
      { id: 'residence', title: 'Residence', unit: 'h', kind: 'line',
        series: [{ id: 'review', label: 'Review', values: review }],
        thresholds: [{ value: 15, kind: 'budget', tone: 'warning', label: '15 h budget', badSide: 'above' }],
        forecast: { from: 'Today', level: 0.8, method: 'linear', points: projection },
        comparison: { label: 'Previous 15 days', values: previous } },
      { id: 'wip', title: 'Work in Review', unit: 'items', kind: 'bar', series: [{ id: 'wip', label: 'Items', values: wip }] },
    ]}
    ariaLabel="Residence and work in Review, daily for 15 days"
  />
</InsightCard>
```

- **One axis, never two.** A panel has one unit and one y axis; two measures of different scale go on two panels on the same x axis, read with one crosshair and one tooltip that lists every panel at the hovered x. `group` links the crosshair across cards.
- **Only a projection is dashed.** A threshold is a solid reference line labelled in the right gutter with its bad side shaded; the first point past it is ringed and named ("Crossed Sep 2"). The previous period is a thin solid ghost. Events sit in a lane of pins above the plot, which owns their tooltip and click (`onEventClick`, else the event's `href`), with unlabeled lines through every panel. `partialLast` shades the still-filling period.
- **Honest correlation.** `CorrelationScatter` shows r and n with "association, not cause", refuses a trend below `minPoints` (default 8) and gives every point a 26 px hit target.
- **Words.** Every word is a label: `labels` on `ChartPanels` (`DEFAULT_CHART_PANELS_LABELS`, including `formatX` / `formatValue`), on `CorrelationScatter` (`DEFAULT_CORRELATION_SCATTER_LABELS`) and on `InsightCard` (`DEFAULT_INSIGHT_CARD_LABELS`).
- **Text alternatives.** One hidden table per panel (with lower, upper, threshold and event columns when given) and one for the scatter; `ariaLabel` is required.
- **Building blocks.** The overlay helpers (`thresholdMarks`, `eventMarks`, `forecastSeries`, `comparisonSeries`, `partialPeriod`, `crossingPoints`, `combineMarks`) return option fragments for a hand-built `Chart` option; `chartPanelsModel` and `correlationScatterModel` are the pure models the components draw. `linearFit`, `quantiles` and `predictionBand` are on the root entry, so a server computes the same fit the chart draws.
- `Chart`'s `option` may be a function of the theme's chart tokens; it is re-run when the theme flips, so colours you pass from `uixChartTokens` follow light and dark.

### DashboardGrid

The layout grid for dashboard widgets (HAR-1555; TENSOR's role dashboards). Pure layout: drag-and-drop, persistence and widget chrome stay in the product. Server-renderable.

```tsx
<DashboardGrid columns={{ base: 1, sm: 2, lg: 3 }} gap="md">
  <DashboardGrid.Item><Stat label="Open incidents" value={42} /></DashboardGrid.Item>
  <DashboardGrid.Item span={2}><Card title="Queue by team">…</Card></DashboardGrid.Item>
  <DashboardGrid.Item span="full">
    <Chart title="Resolved per hour" option={option} height="clamp(160px, 40cqi, 360px)" />
  </DashboardGrid.Item>
</DashboardGrid>
```

- **Columns follow the grid's own width**, not the viewport (a container query), so the same dashboard has fewer columns beside an open sidebar. Breakpoints: `sm` 36rem, `md` 48rem, `lg` 60rem, `xl` 80rem of grid width, sized for widgets of about 280–320 px (2 columns from 36rem, 3 from 60rem, 4 from 80rem). A breakpoint you leave out keeps the count of the next smaller one; a missing `base` is 1. Without `columns`: 1, 2 from `sm`, 3 from `lg`. Counts are 1–4.
- **Spans:** `span={1}` (default), `span={2}` (clamps to the columns there are, so it is the whole row at one column), `span="full"` (`grid-column: 1 / -1`, the whole row at every width).
- **Size-aware content:** each item is an inline-size container named `uix-dashboard-grid-item`. Give a Chart a height in `cqi` (a share of the item's width), or pass your own height per widget size; the Chart already redraws at the item's width. Use `@container uix-dashboard-grid-item (min-width: …)` for a card's own split layout. Widgets in one row share a height (the item's last child grows).
- **`gap`:** `sm` (--uix-space-3), `md` (default, --uix-space-4), `lg` (--uix-space-6).
- Refs reach the grid and item `<div>`s, and other props pass through. For an element you render yourself (a drag-and-drop library's sortable node, a server template), use `dashboardGridClassName(columns, gap)` and `dashboardGridItemClassName(span)`.
- Plain HTML: `.uix-dashboard-grid` with `--cols-N` / `--{sm,md,lg,xl}-cols-N` and `--gap-sm|lg`, items `.uix-dashboard-grid__item` with `--span-2` / `--full`. Every direct child of the grid is a cell.

### OverflowRow

One line of items that never wraps (HAR-3072; TENSOR's member roles). It shows, in order, the items that fit whole and replaces the rest with one counter, so a table row keeps one height and no badge is cut mid-word.

```tsx
<OverflowRow more="+{count}" moreLabel="{count} weitere: {items}">
  {roles.map((r) => <StatusPill key={r.key} tone="neutral">{r.name}</StatusPill>)}
</OverflowRow>
```

- **What it shows:** every item when they fit side by side; otherwise the most that fit whole beside the counter, never fewer than one (`overflowRowFit(widths, available, gap, counterWidth)` is the rule, exported for tests). The first item may shrink, so a single item wider than the row is clipped at its edge: give it its own truncating text for an ellipsis.
- **Accessible:** the hidden items stay in the DOM for measuring but out of the layout and the accessibility tree; the counter's screen-reader text (`moreLabel`, `{count}` and `{items}`) and its `title` name them, so each item is heard once.
- **Measures** with a ResizeObserver and on every render. Before it can (a server render, no ResizeObserver) every item shows and the row clips. In a table cell, give the column or the row a width (`max-width`): a cell sized by its content would grow to fit every item.
- Plain HTML: `.uix-overflow-row` > `.uix-overflow-row__item` (`[data-overflow-hidden]` for a hidden one), `.uix-overflow-row__more`, and the hidden `.uix-overflow-row__probe` holding the widest counter text.

### OrgChart

Reporting lines as a top-down chart (HAR-1807; TENSOR's People directory). Managers sit above their direct reports, joined by lines; each person is a card with photo or initials, name, title, team, location and the number of direct reports, which is also the control that shows or hides them. Data fetching stays in the product: the chart asks for a person's reports through `loadChildren` the first time they are opened.

```tsx
<OrgChart
  aria-label="Organisation"
  nodes={roots}                       // OrgChartNode[]: { id, name, title?, team?, location?, photo?, badge?, reportCount?, children? }
  loadChildren={(node) => api.reports(node.id)}
  expanded={expanded} onToggle={(id, open) => setExpanded(next(expanded, id, open))}
  selected={personId} onSelect={openPerson}
  revealId={searchHit} onReveal={() => setSearchHit(null)}
/>
```

- **Lazy reports:** a person with `reportCount > 0` and no `children` is expandable; on expand a loading row stands in for the reports, and a rejection shows an error row whose Enter, Space or click retries. Results are kept for the life of the chart. Expanding through a controlled `expanded` (a whole reporting line at once) loads each level as it appears.
- **Search:** set `expanded` to the person's reporting line and `revealId` to the person; once their card exists the chart scrolls it into view, focuses it and calls `onReveal`. Set `revealId` back to null there, so the same person can be revealed again.
- **Stacked rows:** a row of people without reports of their own is a column under their manager (`stackLeaves`, default true), so a team of eight takes one card width.
- **Frame:** zoom out / in (25–150 %, around the frame's centre), Fit (the chart's width into the frame), the level button resets to 100 %; drag the background to pan (mouse and pen; touch scrolls). Opening a manager keeps their card where it was while their reports appear. Until the reader moves the view, a chart wider than the frame stays centred on its top, and `defaultZoom={'fit'}` keeps fitting as reports load. `--org-chart-max-height` (default 70vh) caps the frame. The root is an inline-size container: give it a width (a block, or `flex: 1` in a flex row).
- **Narrow:** below 48rem of the chart's **own** width (a container query: a side panel counts as much as a phone) it is an indented vertical tree with guide lines; the toolbar steps aside.
- **Keyboard:** one tab stop (roving tabindex). In the chart ↑ is the manager, ↓ the first report (↓ on a closed manager opens them first), ← → the previous and next person on the same level across teams; in a stacked column ↑ ↓ move along it. In the list the tree keys apply (↑ ↓ visible order, → open / first report, ← close / manager). From a stacked column, ← → go to the next column. Home / End, a letter jumps to the next visible person whose name starts with it, Enter opens the person (`onSelect`), Space shows or hides their reports. A failed load is announced.
- **Words:** `labels` or `UixLabelsProvider` `orgChart` (`DEFAULT_ORG_CHART_LABELS`): the tree's default name (`chart`), loading, error, retry, `reportsOne` / `reportsMany` (`{count}`), expand / collapse, the toolbar and its buttons, `zoomLevel` / `resetZoom` (`{percent}`).
- Plain HTML: `.uix-org-chart` > `__toolbar`, `__viewport` > `__canvas` > `ul.__tree[role=tree]` > `li.__item[role=treeitem]` > `.__node` (+ `ul.__group[role=group]`, `[data-stack]` for a column). The ARIA state on the item drives the styling.

### Select draws its own list

`Select` (HAR-1572) no longer opens the browser's dropdown. It is the WAI-ARIA select-only combobox: a `<button role="combobox">` trigger and a UIx-drawn listbox in the top layer (a bottom sheet on phones). The props did not change, so existing call sites keep working:

```tsx
<Select id="status" name="status" value={status} onChange={(e) => setStatus(e.target.value)}>
  <option value="" disabled hidden>Choose a status</option>
  <optgroup label="Active">{active.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</optgroup>
</Select>
<Select options={teams} value={team} onValueChange={(v) => setTeam(v as string)} searchable="auto" placeholder={t('team')} />
<Select multiple name="labels" options={labels} defaultValue={['network']} />
<Select loadOptions={(q, signal) => api.owners(q, { signal })} searchable options={[owner]} value={owner.value} />
```

- **Forms:** a visually hidden `<select data-uix-select-proxy>` holds `name`, `required`, `form`, `multiple` and the value. `ref` points at it, so `FormData`, `form.reset()`, autofill, react-hook-form `register` and `Controller` work as before. `onChange(e)` gets `e.target.value`, and a failed `required` focuses the trigger.
- **Keyboard:** ↑ ↓ Home End PageUp PageDown and typing move (repeat one letter to cycle). Enter, Space, Tab and Alt+↑ choose. Escape closes and keeps the value. With `multiple`, Space toggles and Delete clears.
- Plain Select for up to about 12 options, `searchable` for longer lists, `EntityPicker` or `SearchSuggest` for records.

### Gaps from the TENSOR migration (2.32.0)

Found on 2026-10-07/08 while TENSOR moved its hand-built UI onto 2.31.0. Everything is optional
unless a line says **Behaviour change**.

#### Anchored overlays stay inside the viewport

A `Popover` / `useAnchoredPosition` panel that fits neither above nor below its anchor used to
leave the viewport (a 384 px panel under a trigger in the middle of a 640 px phone screen got a
negative `top`). It now slides over the anchor and stays inside the 8 px padding, after a scroll
and after a resize as well. Once the anchor itself has left the viewport the panel follows it out.

```tsx
<Popover anchor={triggerRef} capHeight>…</Popover>          // taller than the screen: capped, scrolls inside
useAnchoredPosition(anchorRef, panelRef, {
  open,
  capHeight: true,                 // max-height = viewport − 2 × padding (a smaller own max-height still applies)
  onAnchorHidden: () => setOpen(false),   // what `Popover closeWhenAnchorHidden` is built on
  shiftMainAxis: false,            // opt out: the 2.31.0 placement
});
computePosition(anchor, size, viewport).mainAxisRange   // [min, max] the top is kept in, or null
```

With CSS anchor positioning the browser moves a box with its anchor *after* resolving `top`, so
no value can hold it at the viewport limit while the page scrolls. While a panel is held at the
limit, or within 64 px of it, the hook writes fixed coordinates instead; they cannot drift.

#### Menu: radio and checkbox items, attributes, Escape on the trigger

```tsx
<Menu trigger={<Button>Preset</Button>}>
  <MenuItem id="manage" data-action-id="preset.manage" onSelect={manage}>Manage presets</MenuItem>
  <MenuSeparator />
  <MenuRadioGroup label="Dashboard preset" value={preset} onValueChange={setPreset}>
    <MenuItemRadio value="mine">My queue</MenuItemRadio>
    <MenuItemRadio value="team">Team</MenuItemRadio>
  </MenuRadioGroup>
  <MenuItemCheckbox checked={zebra} onCheckedChange={setZebra}>Alternating rows</MenuItemCheckbox>
</Menu>
```

- `MenuItemRadio` / `MenuItemCheckbox` render `menuitemradio` / `menuitemcheckbox` with
  `aria-checked` and a check column. The menu opens on the checked radio item.
- A click or Enter follows `closeOnSelect` (radio: `true`, checkbox: `false`); Space changes the
  state and leaves the menu open.
- Every item kind forwards `id` and `data-*` to its own element.
- Escape (and Tab) on the trigger closes a menu that has no item to focus (every item disabled).
- The menu is capped to the viewport and scrolls.

#### CollapsibleSection and Steps

```tsx
<CollapsibleSection title="Details" defaultOpen persistKey={`incident:${id}:details`} persistStorage="local">…</CollapsibleSection>
<CollapsibleSection title="SLA" compact headingLevel={3} lazy openRequest={jumpToSla}>…</CollapsibleSection>
```

- `defaultOpen` is the starting state; with `persistKey`, what the person chose wins over it. A
  passed `open` is the same starting state and no longer overrides the remembered state at
  mount; it still applies when the parent changes it.
- `persistStorage`: `'session'` (default) or `'local'`.
- `openRequest` already set at mount is honoured (a deep link), and every request moves focus to
  the summary. `undefined` and `0` mean "no request yet".
- `compact`: a quiet row inside a card. `headingLevel`: the title is a real heading and the body a
  `role="region"` named by it.

```tsx
<Steps progress={false} headingLevel={2} label="New change">
  <Step title="What is changing" description="One sentence is enough."><Field …/></Step>
  <Step title="When"><Field …/></Step>
</Steps>
```

`progress={false}` is a numbered list of sections that are all on screen: no state is drawn or
announced, and each step's children are its content, in a group named by the step title. Without
it `Steps` is the progress indicator it was.

Also: `DescriptionItem termProps` / `descriptionProps` (attributes for the `<dt>` / `<dd>`), and
`closeLabel` is optional on `PromptDialog` and `ConfirmDialog`.

#### Tabs: a name for the tablist

```tsx
<Tabs aria-label="Inbox filters" value={tab} onChange={setTab}>…</Tabs>
<Tabs aria-labelledby="news-heading" overflow="scroll" …>…</Tabs>
```

`Tabs` passes HTML attributes to its `role="tablist"` element, in both overflow modes.

#### Segmented: one tab stop, arrow keys, a radiogroup mode

```tsx
<Segmented aria-label="Row density" value={density} onChange={setDensity}>…</Segmented>
<Segmented selection="radio" aria-labelledby="theme-label" value={theme} onChange={setTheme}>…</Segmented>
```

- **Behaviour change:** a `Segmented` is one tab stop (the selected option, or the first enabled
  one). Arrow Right/Down and Left/Up move and select, wrapping; Home / End jump; Left and Right
  swap in a right-to-left group. Before, every option was a tab stop and no key was handled.
- `selection="radio"` renders `radiogroup` / `radio` / `aria-checked` instead of `group` /
  `aria-pressed`, for a setting with exactly one value.

#### useVirtualRows

```tsx
const v = useVirtualRows(rows, { rowHeight: 44, estimatedViewportHeight: 600, enabled: rows.length > 0 });
```

- `estimatedViewportHeight`: the height to assume until the scroller is measured (and whenever it
  measures 0), so a 5,000-row table mounts with one window, not 5,000 rows.
- When the row count shrinks under a large `scrollTop`, the window is clamped to the new count in
  the same render: the spacer is never taller than the list.
- `enabled: false` returns every row and no spacers. Rows are windowed when
  `rows.length > threshold` (default 100).

#### RuleBuilder for a flat AND-list

```tsx
<RuleBuilder value={rule} onChange={setRule} fields={fields} operators={operators}
  conditionsOnly combinator="and" allowGroups={false} checks={{ emptyGroup: false }} labels={t.ruleBuilder} />
<RuleBuilder … readOnly />              // the builder, every control disabled
<RuleBuilder … readOnly="summary" />    // one sentence
```

- The built-in validation messages are labels (`issueEmptyGroup`, `issueNoActions`,
  `issueMissingField`, …) and `checks` turns individual checks off.
- `conditionsOnly`: no "Then" block; `actions` is then optional.
- `combinator` fixes every group to one value (shown as text, never emits the other);
  `hideCombinator` removes the control. `allowGroups={false}` hides "Add group".
- **Behaviour change:** `readOnly` renders the builder with its controls disabled, not a sentence.
  The sentence is `readOnly="summary"`, and its words are labels.
- `UixLabelsProvider labels={{ ruleBuilder }}` translates every builder below it.

#### Chip

```tsx
<Chip ref={chipRef} onClick={openEditor} onRemove={clear}
  bodyProps={{ 'aria-haspopup': 'dialog', 'aria-expanded': open, 'aria-controls': editorId }}>Status: Open</Chip>
<Chip href="/incidents" current renderLink={link}>Incidents</Chip>
```

- The × is named from `UixLabelsProvider` `chip.remove` (`'{label} entfernen'`); `removeLabel`
  still wins.
- The ref is the body (the button, link or span that carries the chip's action), also on a
  removable chip; `bodyProps` puts attributes there.
- `current` on a link chip: `aria-current="page"` and the filled look.
- `onClick` gets the click event, so a chip can be a `Menu` trigger:
  `<Menu trigger={<Chip variant="add" icon={<PlusIcon />}>Filter</Chip>}>…</Menu>`. A handler that takes no
  argument still works.

#### FileUpload and Attachment

- A long unbroken file name no longer widens `FileUpload` past its container.
- Both read `UixLabelsProvider` (`fileUpload`, `attachment`); a `labels` prop wins per word.
- `sizeBase={1024}` counts in 1024s, `formatSize` takes the product's formatter, and
  `formatFileSize(bytes, locale, { base: 1024, units })` does the same outside a component.

#### Alert, Note, StatusPill, PromptDialog, Popover

```tsx
<Alert ref={errorRef} tone="info" title="…" actions={<Button size="xs" variant="ghost">Details</Button>} onDismiss={hide}>…</Alert>
<StatusPill size="lg" tone="success" dot>Operational</StatusPill>
<PromptDialog … multiline destructive error={serverError} />
<Popover anchor={userRef} openOnHover>…</Popover>
```

- `Alert`: `onDismiss` + `dismissLabel` (`UixLabelsProvider` `alert.dismiss`), a trailing `actions`
  slot, a forwarded ref, and a text column that wraps a long title at 320 px. With less than 14rem
  for the text beside them, the actions move under the text (HAR-4803).
- `Note tone={undefined}` and `tone="neutral"` are the default look.
- `StatusPill size`: `'sm' | 'md' | 'lg'`.
- `PromptDialog`: `multiline` (a textarea; Ctrl/⌘+Enter submits), `destructive` (a danger submit,
  `role="alertdialog"`), an `error` slot, `role`. The field takes focus when the dialog opens.
- `Popover openOnHover`: opens on pointer or focus on its anchor, stays while either is on the
  anchor or the popover, closes after both left and on Escape.

#### Spinner, Meter, Heartbeat

```tsx
<Spinner size="sm" label="Uploading" />
<Meter tone="neutral" value={42} label="Option A, 42% of votes" />
<LiveIndicator state="live">Live</LiveIndicator>   <Heartbeat state="danger" label="Connection lost" />
```

- `Spinner size="sm"` is 16 px.
- `Meter tone="neutral"` (grey) and `tone="accent"` (brand) are fills for a proportion that is not
  a status; both clear 3:1 against the track in light and dark, and no tone word is spoken.
- `Heartbeat` is the pulsing dot (`live`, `idle`, `warning`, `danger`), decorative unless it has a
  `label`; `LiveIndicator` adds the state in text. The ring stops under `prefers-reduced-motion`.

#### ViewMenu

The density options no longer break a label inside a word at phone width ("Großzügig"); options
that do not fit one row wrap as whole options.

### Date fields, InlineEdit and other older gaps (2.36.0)

Older kit issues that TENSOR's triage still found blocking on 2026-10-08. Everything is additive.

#### DatePicker, DateTimePicker, DateRangePicker `mode="field"`

```tsx
<Field label={t('dueDate')} hint={t('workingDaysOnly')}>
  <DatePicker value={due} onValueChange={setDue} name="due" locale={locale} weekStartsOn={1}
    min="2026-11-02" max="2026-12-31" isUnavailable={isWeekend} />
</Field>

<Field label={t('starts')}>
  <DateTimePicker value={starts} onValueChange={setStarts} timeZone="Europe/Vienna" minuteStep={15} />
</Field>

<DateRangePicker mode="field" value={period} onChange={setPeriod} label={t('period')} locale={locale} />
```

- **`DatePicker`** is a text input that shows the date and reads a typed one, with a button that
  opens one month in a popover. The value is ISO `YYYY-MM-DD` or `null`; `name` submits it in a
  hidden input whatever the field shows.
- **Typing:** read on Enter and when focus leaves. ISO is always accepted; otherwise three numbers
  in the locale's order (`3.4.2026` is 3 April in German, `3/4/2026` is 4 March in en-US). Text
  that is not a date, or a date outside `min` / `max` / `isUnavailable`, marks the field invalid,
  says why, and leaves `value` alone (`onInputProblem` tells a form). Clearing the field sets
  `null`.
- **Format:** the locale's numeric date by default. `formatDate` changes what the field writes;
  pass `parseDate` with it when your format is not three numbers, and a `placeholder` so the
  message can name the shape.
- **Calendar keys:** arrows by day and week, Home / End to the ends of the week, PageUp / PageDown
  by month, with Shift by year. Focus never leaves `min` / `max`; a day refused by `isUnavailable`
  can take focus and is read out, but cannot be chosen. ArrowDown in the field opens the
  calendar; Escape closes it, returns focus to the field and does not close a drawer around it.
- **`DateTimePicker`** adds a time input. The value is `YYYY-MM-DDTHH:mm`, the shape
  `datetime-local` holds, so it replaces that input without changing what a form submits. The
  zone the wall clock is in is shown beside the time and is its description: `timeZone` shows
  that zone's short name on the chosen day (it follows daylight saving), `timeZoneLabel` replaces
  the text, and without either the viewer's own zone is shown. The value carries no zone.
- **`DateRangePicker mode="field"`** is a trigger that shows the range and opens the months in a
  popover; it closes when the range has both ends. `DateRangePicker` also takes `weekStartsOn`.
- **Words:** `UixLabelsProvider` `datePicker`, `dateTimePicker` and the three new
  `dateRangePicker` keys (`placeholder`, `fieldStart`, `fieldRange`).
- **Helpers:** `parseDateInput`, `formatDateKey`, `datePattern`, `dateOrder`, `isValidDateKey`,
  `splitDateTime`, `joinDateTime`, `timeZoneName`.

#### InlineEdit

```tsx
<DescriptionItem term={t('title')}>
  <InlineEdit label={t('title')} value={record.title} onSave={(next) => api.rename(record.id, next)}
    validate={(next) => (next.trim() ? undefined : t('titleRequired'))} />
</DescriptionItem>
```

The value is a button named by the value and "Edit {label}". Activating it swaps in an editor with
Save and Cancel: Enter saves (Ctrl/⌘+Enter in `multiline`), Escape cancels without reaching a
drawer around it, and nothing is saved on blur. A promise from `onSave` shows the busy state; a
rejection keeps the draft and shows the reason. Afterwards focus is back on the value.
`renderView` and `renderEditor` replace either half (a `Select`, a `DatePicker`); `disabled`
renders plain text. Words: `labels` or `UixLabelsProvider` `inlineEdit`.

#### RadioCard

```tsx
<RadioGroup variant="card" label={t('rollout')}>
  <RadioCard name="rollout" value="team" title={t('oneTeam')} description={t('oneTeamHint')}
    checked={rollout === 'team'} onChange={() => setRollout('team')} />
  …
</RadioGroup>
```

A native radio inside a card: one tab stop for the group, arrow keys choose, the whole card is
the target. The choice is a border and a check mark, not colour alone. `media` puts a preview
above the text. The grid wraps to one column on a phone.

#### Tree loads children on expand

```tsx
<Tree nodes={roots} loadChildren={(node) => api.org.children(node.id)} />   // roots: { id, label, hasChildren: true }
```

A node with `hasChildren` and no `children` is expandable. The first time it is expanded
`loadChildren` runs: the node is `aria-busy` and shows a loading row; a rejection shows an error
row whose Enter, Space or click retries. Focus follows the row that replaces the one it was on,
and lands on the node once its children are there. The tree keeps the loaded children; pass them
back in `nodes` when you own the data. Words: `labels` or `UixLabelsProvider` `tree`.

#### Avatar presence

```tsx
<Avatar presence="busy" src={user.photo} alt={user.name} />   <PresenceDot presence="away" />
```

`presence` is `online` (a filled dot), `busy` (a dot with a bar), `away` and `offline` (two
rings): a shape as well as a colour, and the state in visually hidden text (`presenceLabels`
translates it). `status` is still `presence="online"`. `PresenceDot` is the dot alone, named by
its state (`label={null}` makes it decorative). Fixed: the dot was clipped to a quarter by the avatar's round
mask; an avatar with a dot no longer clips it.

#### EntityPicker and CommandPalette words

- `EntityPicker onSearch` may resolve `{ options, hasMore: true }` when its list was cut off: the
  list ends with a row that says more match (not an option; arrow keys skip it) and the polite
  status says so too. Below `minQueryLength` the open list shows "Type at least {count}
  characters." Both, and every other word, come from `labels` or `UixLabelsProvider`
  `entityPicker`. `SearchSuggest` has the two slots these use: `idle` and `note`.
- `CommandPalette` announces its result count through `UixLabelsProvider` `commandPalette`
  (`resultsOne`, `resultsMany`, `{count}`) or a `resultsLabel(count)` prop; English is unchanged.

### Codes, contacts and paper (batch 5)

#### QrCode

`QrCode` draws `value` as a scannable SVG QR code with the standard four-module quiet zone.
Name it for where it leads (`label`), pick `errorCorrection` (`M` by default; `Q` or `H` for a
poster that may be creased or partly covered) and a `size`: CSS pixels, or a length such as
`'32mm'` on paper. Keep at least 2 px per module on a screen and 0.4 mm per module on paper.
The symbol is ink on paper in light, dark, print and forced colours, because scanners read dark
on light. The encoder is the kit's own (`encodeQr`, `qrPath`), with no runtime dependency.

```tsx
<QrCode value={campaignUrl} label={t('qrOpensCampaign')} errorCorrection="Q" size="40mm" />
```

#### CodeDisplay

`CodeDisplay` shows a one-time code large enough to read across a counter: monospace groups
(`groupSize`, or the code's own spaces and hyphens), a visible `label`, and a screen-reader
spelling character by character (`spell` for a spelling alphabet or to tell O from 0).
`expiresAt` adds a countdown that is never a live region: a screen reader hears "{time} left"
once at `warnBefore` seconds (60) and "expired" once, and `onExpire` runs once. An expired code
is struck through and says so in words; `copyable` adds a `CopyButton` while the code is live.
The product makes the code and enforces its expiry.

```tsx
<CodeDisplay code={pairing.code} label={t('pairingCode')} expiresAt={pairing.expiresAt} copyable onExpire={refresh} />
```

#### ContactCard

`ContactCard` renders `.uix-contact` in a card (`bare` for a peek, a popover or a card body that
already has padding): avatar, `name` (a quiet link with `href` / `renderLink`), `role`, the
`email` and `phone` as selectable text, and Email / Call as `mailto:` / `tel:` `ButtonLink`s
named for the person ("Email Amra Hadžić"), then your own `actions` and `stats`.
`state="purged"` (the person's data was erased) shows a neutral placeholder and nothing that
reaches anyone, even when stale props still carry an address; `state="unavailable"` keeps the
name and says the details are unavailable. Words: `labels` or `UixLabelsProvider` `contactCard`.

```tsx
<ContactCard name={p.name} role={p.role} avatar={<Avatar size="lg" src={p.photo} alt="" />} email={p.email} phone={p.phone}
  state={p.erasedAt ? 'purged' : 'active'} href={`/people/${p.id}`} renderLink={(props) => <Link {...props} />} />
```

#### EventRow slots

`EventRow` takes `weekday`, `year` and `time` in its date tile (the tile widens to its longest
line), `dateTime` to make the tile a `<time>` with a machine-readable date, and `media` for a
thumbnail at the row's end: an `<img>` drawn 4:3 and cropped to fill, moved under the text on a
phone. Without them the markup is unchanged.

```tsx
<EventRow weekday="Wed" month="Oct" day="22" year="2026" time="18:00" dateTime="2026-10-22T18:00+02:00"
  title={<Link href="/program/42">Book launch</Link>} meta="National library" media={<img src={cover} alt="" />} />
```

#### PrintLayout

`PrintLayout` is a print document frame for the browser's own print (`window.print()`): `size`
`A4` (default) or `A5`, `orientation`, a `header` and a `footer` that repeat on every printed page
(it renders a layout `<table>`: Chromium repeats a real `<thead>` / `<tfoot>`, not a CSS table of
divs), "page / pages" in the bottom-right margin (`pageNumbers`), and ink-on-paper tokens for
everything inside, also as a paper preview on screen in the dark theme. While it is on the page,
printing shows only the documents (`isolate`, default): the app shell, toolbars and toasts are
left out and scroll boxes cannot cut the document. `singlePage` keeps a poster or a one-page
readout in one piece; when its content does not fit, the preview is outlined and
`onOverflowChange(true)` is called. `PrintSignature` is a signature line with place and date and
an optional stamp box (never split across pages); `PrintPageBreak` starts a new page. Utilities:
`.uix-print-keep`, `.uix-print-hide`, `.uix-print-only`.

```tsx
<PrintLayout header={<PracticeHeader />} footer={<DoctorFooter />}>
  <h1>{t('findings')}</h1>
  <DescriptionList items={patient} />
  <PrintSignature placeAndDate={placeAndDate} name={doctor} stamp />
</PrintLayout>
```

#### QrScanner

`QrScanner` is a camera viewfinder for a decoder you supply: `decode(frame)` gets
`{ imageData, video }` (frames at most `maxFrameSize` px on the long side, every `interval` ms)
and returns the text it read; the kit ships no decoder and makes no network request.
`onResult(value)` is called once per new text (the same text again within `repeatAfter` ms is
not repeated), and a status message says it once. Before the browser's prompt the scanner shows
your `explainer` and a start button (with `autoStart`, a camera the browser already allows starts
at once); after a refusal it says how to allow the camera again; it says so when the browser has
no camera API, no camera is found, or the camera sends no picture. `manualEntry` is rendered in
every state. A hint appears after `hintAfter` ms of frames without a code; a torch toggle appears
when the camera has one. The camera stops on Stop, on unmount and while the page is hidden.

```tsx
<QrScanner decode={({ imageData }) => wasmDecoder.read(imageData)} onResult={redeem}
  explainer={<p>{t('cameraWhy')}</p>} manualEntry={<VoucherCodeField />} />
```

A scan trail (what was read, what the product did with it, what to do next) is the product's:
keep `onResult` and `onStatusChange` in state and show the last few as a `Timeline` under the
scanner, newest first, with the outcome in words ("Not changed: already lent").

#### SchedulingCalendar: the day by resource

`view="day"` with `resources` draws one column per resource (a practitioner, a room) on a slot
axis in `timeZone`: `resourceSpans` are the free, booked and off stretches the server composed;
a free span is cut into bookable slots of `slotMinutes` (15), a booking and time off stay whole,
and a time no span covers is hatched "no schedule" (never free; nothing is inferred). `dayStart`
/ `dayEnd` set the axis (07:00–19:00). `onSelectSlot` gets `{ resourceId, start, end, kind, span }`
for a click, Enter or Space on a slot or a booking; `selectedSlot` marks one. The view is one tab
stop: arrows move between slots and resources, Home / End to a column's ends. The gutter and the
heads stay in view while the grid scrolls. `loading` shows skeletons on the first load and dims
what is on screen on a refetch. Below `resourceListBelow` (480 px of its own width) the day is a
list, one resource after another (`resourceLayout` fixes either).

```tsx
<SchedulingCalendar view="day" anchorDate={day} timeZone={tenantZone} entries={[]}
  resources={practitioners} resourceSpans={spans} slotMinutes={15} dayStart="07:30" dayEnd="17:00"
  onSelectSlot={openSlotPopover} selectedSlot={open && { resourceId: open.resourceId, start: open.start }} loading={isFetching} />
```

#### RelationshipGraph: gaps on the map

For a map of what is expected and what is there (TENSOR's K3 gaps): an edge takes
`variant: 'dashed'` (an expected relation that is missing), a `tone` and a `description` that
both nodes say to a screen reader ("covers, from Control K3.2 (expected, missing)"); a node takes
a `tone`; a legend item takes the same `tone`, a `shape` (`edge` or `node`) and a `variant`, so
it matches what it explains. Say a tone's meaning in words too (`description`, the node's text).
`revealId` scrolls a node into view without moving focus (a table row beside the map), and with
reduced motion it jumps. Without `rootId` no node gets the root border (`markRoot` forces it
either way). `controls="none"` hides the toolbar in the radial layout as well. Edge labels that
would overlap in a dense column are moved apart, or left out when they would drift too far (the
relationship stays in the nodes' descriptions and the list). An edge across more than one column
is a solid "skip" edge in a channel under the columns it crosses, no longer dashed or flagged as a
cycle; `LayeredEdgeKind` gains `skip` and `back`.

`RelationshipGraph layout="layered"` was measured at CMDB topology sizes (HAR-1387; 300 and 600
items): no items overlap; a column that takes many forward edges says their common relation once
in its header and only edges that differ keep a label; a busy node fans out along one bus; a
node's description names five relationships and points to the list, whose rows list at most eight
neighbours until "Show all N" (`connectedHeading`, `showAllRelations`, `showFewerRelations`,
`moreRelations`); a pan or a zoom only moves the stage, so dragging stays at the display's frame
rate. A force layout was not needed.

### Form fields (HAR-1812, HAR-1799, …)

#### CheckboxGroup

```tsx
<CheckboxGroup label={t('tags')} hint={t('tagsHint')} error={errors.tags} columns={3} required>
  {tags.map((tag) => (
    <Checkbox key={tag.id} name="tags" value={tag.id} label={tag.name}
      checked={chosen.includes(tag.id)} onChange={() => toggle(tag.id)} />
  ))}
</CheckboxGroup>
```

The checkbox counterpart of `<RadioGroup label>`: a `<fieldset>` whose `<legend>` names the group,
so it is announced with each box, and the field's message slot below (`hint`, or `error` with
`role="alert"`, tied to the group with `aria-describedby`). `columns` is a ceiling: no column is
narrower than 10rem, so a phone gets one. `disabled` disables every box; `required` draws the
marker (which boxes must be ticked is your rule).

#### PasswordInput and OtpInput

```tsx
<Field label={t('password')} error={errors.password}>
  <PasswordInput name="password" autoComplete="current-password" />
</Field>
<Field label={t('code')} hint={t('codeHint')} error={errors.code}>
  <OtpInput name="code" length={6} groupSize={3} onComplete={(code) => verify(code)} />
</Field>
```

`PasswordInput` is an `Input type="password"` with a reveal toggle inside its end: a button with
`aria-pressed` whose name stays "Show password" (`labels.show`, or `UixLabelsProvider`
`passwordInput`). A pointer press keeps the caret in the field; Tab reaches the toggle. When the
form submits, a revealed password is hidden first, so the browser still offers to save it.
`revealed` / `defaultRevealed` / `onRevealedChange`, `size`, and every `Input` prop pass through.

`OtpInput` is ONE input (`inputMode="numeric"`, `autoComplete="one-time-code"`, `pattern`;
no `maxLength`, so an autofilled "ABCD-EFGH" is cleaned before it is cut) drawn as `length` cells, so the phone's code autofill, password managers and screen
readers see one field. Typing or pasting "123 456" keeps the characters, and a pasted whole code
replaces a half-typed one wherever the caret is, so pasting fills every cell (WCAG 3.3.8); `onComplete(code)` runs
once each time the code fills. `mode="alphanumeric"` takes letters (upper-cased); `groupSize`
draws a gap; `aria-invalid` (from `Field error`) turns the cells red.

`InputGroup` gains `trailingAction`: a real control inside the field's end (class
`uix-input-group__action`, square, the field's height less 4 px a side), which both use.

#### TimePicker

```tsx
<Field label={t('opensAt')} hint={t('businessHours')}>
  <TimePicker name="opens" value={opens} onValueChange={setOpens} locale={locale} minuteStep={30} min="08:00" max="18:00" />
</Field>
```

A time of day beside `DatePicker`; the value is `HH:mm` (what `<input type="time">` holds) or
`null`. The field shows the locale's clock (14:30 in `de`, 2:30 PM in `en-US`; `hour12` overrides)
and reads a typed time on Enter or blur: `1430`, `14.30`, `9`, `2:30 pm`. ArrowUp / ArrowDown step
the part under the caret (the hour, or the minutes to the next `minuteStep`), PageUp / PageDown the
hour, Alt+ArrowDown opens the list. The clock button lists the times at `minuteStep` between `min`
and `max`; the list takes focus on the chosen time, Enter picks, Escape closes and focus goes back
to the field. Text that is not a time, or one before `min` / after `max`, marks the field invalid and
says why. `name` submits `HH:mm` through a hidden input. Words: `labels` or `UixLabelsProvider`
`timePicker`. `DateTimePicker` now uses it for its time (no native `type="time"` is left);
`minuteStep` defaults to 15 there and only steps the keys and the list, any typed minute is kept.

#### Date fields without call-site workarounds (HAR-2432)

```tsx
<UixLabelsProvider labels={{
  dateFormat: { locale: 'de', formatDate: toDDMMYYYY, parseDate: fromDDMMYYYY, placeholder: 'TT.MM.JJJJ' },
  dateRangePicker: { label: t('chooseRange'), invalidMessage: t('rangeInvalid') },
}}>
```

- `dateFormat` sets `locale`, `formatDate`, `parseDate` and `placeholder` for every `DatePicker`,
  `DateTimePicker`, `DateRangePicker` (and the `locale` of `TimePicker`) below the provider; a prop
  on one field still wins.
- `FilterPopover type="date"` renders the kit `DatePicker`; the value stays `YYYY-MM-DD` (`''` for
  none).
- `DateRangePickerLabels` has `label` and `invalidMessage`, so no English default is left outside
  the labels group; the props still win.
- `DateTimePicker` names its time from the label's accessible text (an `aria-hidden` "*" is left
  out) and follows the label when its text changes after mount.

#### Combobox at parity with Select (HAR-1588)

```tsx
<span id="cat-label" className="uix-field__label">{t('category')}</span>
<Combobox aria-labelledby="cat-label" label={t('category')} emptyLabel={t('noMatch')} value={category} onValueChange={setCategory}
  options={[{ label: t('hardware'), options: hardware }, { label: t('software'), options: software }, other]} />
```

The list is a top-layer popover placed with `useAnchoredPosition` (like `Select`), so a Drawer, a
Popover or an `overflow: hidden` cell never clips it. ↑ ↓ PageUp PageDown move (Home End too while
an option is active), disabled options are skipped and the list does not wrap; Enter chooses;
Escape closes it and puts the chosen option's text back, as leaving the field does. `options` take
groups (`{ label, options, disabled }`, rendered as `role="group"`); the no-match row is outside the
listbox; the chosen option has a check mark. New: `aria-labelledby` (replaces `label` as the name),
`aria-describedby`, `aria-invalid` and `inputId` land on the input; `placement`;
`filterComboboxItems`.

#### TagInput

```tsx
<Field label={t('labels')} hint={t('labelsHint')}>
  <TagInput name="labels" value={labels} onValueChange={setLabels} suggestions={known} maxTags={10}
    validate={(tag) => (tag.length > 40 ? t('tooLong') : null)} />
</Field>
```

Type and press Enter or a comma to add a chip; a paste of "a, b, c" adds three. A duplicate (ignoring
case and accents), a `validate` refusal or one past `maxTags` keeps the text and says why under the
field. Suggestions (those not added yet) open in a top-layer list once the person types or presses
ArrowDown; Enter adds the active one. Backspace in the empty field reaches the last chip; ArrowLeft /
ArrowRight move between chips and back; Backspace or Delete removes the focused chip and focus stays
with the tags; the field is the only tab stop. Each change is announced politely. Inside `Field` the
text input gets the label, hint and error; `name` submits one value per tag. Words: `labels` or
`UixLabelsProvider` `tagInput`.

#### SearchSuggest freeText (HAR-2465)

```tsx
<label className="uix-field__label" htmlFor="maker">{t('manufacturer')}</label>
<SearchSuggest freeText inputId="maker" name="manufacturer" label={t('manufacturer')}
  value={maker} onValueChange={setMaker} options={spellings} loading={loading} />
```

A text field with suggestions: the value is the text. Enter keeps what was typed and never submits
the surrounding form (also while `loading`); no row is picked unless the person moves to it
(ArrowDown / ArrowUp, then Enter) or clicks it, and then its title replaces the text through
`onValueChange`, again without submitting. Blur, Tab and Escape keep the text (a second Escape does
not clear it). No magnifier is drawn. `onSelect` is optional. Without `freeText` the search mode is
unchanged. Decision: `Docs/adr/0004-search-suggest-free-text.md`.

#### EntityPicker and SearchSuggest gaps (HAR-1834)

- A failure Retry cannot fix: reject `onSearch` with `{ retryable: false, message? }`, or pass
  `isRetryable(error)`. The list shows the message (or `labels.forbidden`) and no Retry row.
- `SearchSuggest` takes `disabled` and `invalid`; `EntityPicker` forwards them, so an empty disabled
  picker cannot be typed in and an empty required one with an error is announced invalid.
- Clear starts a new search: the old query and rows are gone and the field has focus.
- A visible label names the field: with a `<label for>` (a `Field`) or `aria-labelledby`
  (`EntityPicker`) / `inputLabelledBy` (`SearchSuggest`), no `aria-label` overrides it.
- While the next query loads the last rows stay in view (`aria-busy` at once), and the spinner waits
  300 ms (`useDelayedPending`), so a fast answer shows none; Enter during a search picks nothing and
  submits nothing.
### Calm status colour, the app shell and display preferences (2.48)

#### StatusPill treatments, Stat sentiment, quiet Alert (HAR-1563)

```tsx
<StatusPill tone="danger" treatment="dot">Breached</StatusPill>       // a table cell
<StatusPill tone="progress">In progress</StatusPill>                  // the record's header (soft, the default)
<StatusPill tone="warning" treatment="outline">Due in 2h</StatusPill> // a flag among other chrome
<Stat label="Breached SLAs" value={7} trend={{ direction: 'up', label: '2', sentiment: 'negative' }} />
```

- `StatusPill treatment`: `'soft'` (default, the tinted wash; `'filled'` is its old name and still works), `'dot'`
  (no fill, a neutral label, the tone only in the dot: for tables) and `'outline'` (a neutral hairline, a hushed
  label and the dot; only `critical` keeps a toned border). `dot` and `outline` always draw the dot. **Changed:**
  `outline` used to colour the label and a 40 % border in the tone's hue.
- `StatusPill tone="progress"`: in flight, the same blue as `info`.
- `Stat trend.sentiment`: `'positive'` (green), `'negative'` (red) or `'neutral'` (grey, the default). **Changed:** the
  chip used to be green for `up` and red for `down`, so a rise in breached SLAs showed green. Pass the sentiment the
  change has for your metric.
- `Stat tone`: the border stays neutral and a dot leads the toned value (**changed:** the border was toned).
- `Alert`: the borders are a 24 % hairline of the tone (**changed:** 30 to 40 %); the warning icon is the text
  role, at least 3:1 on its tint in both themes.

#### A Stat link tile looks like a link at rest (HAR-1803)

A tablet has no hover, so a tile that leads somewhere has to show it before it is touched. A link tile
(`href`) draws a trailing chevron (`ChevronRightIcon`) in its label row; a tile that opens a dialog or menu
keeps its down chevron; an in-place action tile (`onActivate` with `haspopup={false}`, class
`.uix-stat--action`) underlines its value with a dotted line. All three are shapes, so they read without
colour and in forced-colours mode, and none depends on hover. A plain figure tile is unchanged. The
hover tint of interactive tiles now applies only where the device can hover (`@media (hover: hover)`).

```tsx
<Stat label={t('overdue')} value={4} href="/loans?overdue" renderLink={toRoute} />  // › at rest
```

#### Inset: a well inside a card body (HAR-1818)

```tsx
<Card title={t('current')}>
  <Inset role="group" aria-label={t('headerPreview')}><BrandBar brand={brand} /></Inset>
  <Inset padding="sm"><code>{css}</code></Inset>
</Card>
```

`Inset` (`.uix-inset`) frames a preview or a specimen inside a card body: a hairline border, the md radius,
the subtle background and `--uix-space-4` padding (`padding="sm"`: `--uix-space-3`). Use it instead of a `Card`
in a `Card`, which brings a second shadow, card padding and card semantics. `tone="surface"` is for a well on
a panel that is already subtle. It lays out nothing; give it a `role="group"` and a name when the preview needs
one.

#### Icons, not text glyphs (HAR-1576)

Toast, Pagination, MetricInput, SavedViewMenu and Steps draw the icon set (`XIcon`, the chevrons, `PlusIcon`
/ `MinusIcon`, `StarIcon`) where they drew `× ‹ › « + − ★ !`. The table sort arrows and the `Select` trigger's
chevron are the icon set's glyphs through a CSS mask in `currentColor`, so they follow the theme; plain CSS gets
the same through `.uix-glyph`:

```html
<span class="uix-glyph uix-glyph--chevron-down" aria-hidden="true"></span>
```

`node packages/react/scripts/glyph-icons.mjs` is the guard (it runs in `npm test`): a glyph as the whole content
of a button, a link or an icon slot, or in a CSS `content:`, fails with its file and line. Text that only looks
like an icon (a Kbd legend, a diff sign) goes in `glyph-icons.allow.json` with a reason.

#### The staff shell: full viewport and the type presets (HAR-1815)

```tsx
<AppShell layout="viewport" sidebar={<StaffNav />}>
  <PageHeader size="display" eyebrow={t('today')} title={t('overview')} subtitle={t('overviewLead')} actions={actions} />
</AppShell>
<DetailPage variant="staff" back={{ href: '/loans', label: t('allLoans') }} title={loan.code} metrics={metrics}>
  <Card><SectionHead size="compact" as="h3" title={t('copies')} /><Table>…<CellSub tabular>{copy.inventory}</CellSub>…</Table></Card>
</DetailPage>
```

- `AppShell layout="viewport"`: no frame, `100dvh`, no top-bar row (a `topbar` sits at the top of the main
  column), staff padding (`space-7 space-6 space-6`, `space-8` at the sides from 80rem), and below 40rem one
  column with the sidebar hidden. `layout="frame"` is the default and the old look.
- `PageHeader size="display"`: 40 px heading-font title, bold hushed eyebrow, body-size hushed subtitle (42rem),
  actions on the bottom line.
- `DetailPage variant="staff"`: h2 / 1.15 title, un-underlined hushed back link, eyebrow metric labels over
  regular tabular h3 values.
- `SectionHead size="compact"` (15 px / 1.3 / 600) and `as="h3"`; `CellSub tabular`.

#### Eyebrow section labels that link, and 24 px link targets (HAR-3097, HAR-3084, HAR-3091)

```tsx
<SectionHead size="eyebrow" as="h3" title={t('incidents')} href="/settings/c/incidents" renderLink={(p) => <NextLink {...p} />} />
<Peek open={open} onClose={close} title={title} footer={<NextLink href={recordHref}>{t('openRecord')}</NextLink>}>…</Peek>
```

- `SectionHead size="eyebrow"`: the 11 px / 700 uppercase hushed label over a group of tiles, on a 24 px row
  (`.uix-section-head--eyebrow`; the text style alone is `.uix-eyebrow`). With `href` the title is the link
  (`.uix-section-title__link`), a 24 px target; a linked and an unlinked label put their text in the same place.
- A link that stands on its own in a kit slot is a 24 px target, with no utility classes: a sort button, a cell's
  link (`.uix-cell-link` or a classless anchor), a link in the Peek footer (a classless anchor, or
  `.uix-peek__footer-link` when it must carry a class) and `.uix-section-link`.

#### Sidebar actions and search, AccountMenu, the rail hotkey and the phone nav tier (HAR-1371)

```tsx
const [nav, setNav] = useState<ShellNav>('full');
<AppShell layout="viewport" navHotkey="[" navTierStorageKey="staff-nav" onNavChange={setNav} phoneNav="drawer"
  sidebar={(
    <Sidebar brand={brand} nav={nav === 'rail' ? 'rail' : 'full'}
      actions={<><ModeToggle /><Menu trigger={<Button icon size="sm" variant="ghost" aria-label={t('tools')}><EllipsisIcon /></Button>}>…</Menu></>}
      search={{ label: t('search'), shortcut: ['Mod', 'K'], onActivate: openPalette }}
      footer={<AccountMenu collapsed={nav === 'rail'} user={{ name, sub: email, status: 'online' }} items={<>
        <MenuItem href="/profile">{t('profile')}</MenuItem>
        <MenuItem onSelect={signOut} tone="danger">{t('signOut')}</MenuItem>
      </>} />}>
      {navItems}
    </Sidebar>
  )}>
  {page}
</AppShell>
```

- `Sidebar actions` sit beside the brand (hidden in the rail); `search` is a row that opens your search and shows
  its keys (it does not bind them: your command palette listens); `footer` is pinned to the bottom.
- Key caps are for a keyboard: on a touch phone or tablet (`(hover: none) and (pointer: coarse)`) the kit draws
  none, in the search row, Menu and CommandPalette rows, Tooltips, SearchSuggest and a Button's hint. What a
  screen reader hears is unchanged (`aria-keyshortcuts`, the spoken keys and descriptions stay).
- `AccountMenu`: avatar (photo, your node, or initials), name and a second line as a `Menu` trigger;
  `collapsed` in the rail.
- `navHotkey` switches full ↔ rail instantly, never while typing; `navTierStorageKey` remembers the tier before
  the first paint and reports it through `onNavChange`.
- `phoneNav="drawer"`: at 40rem and under, a menu button opens the sidebar in a start-side `Drawer`.

#### Display preferences: theme, contrast, text size, motion, transparency, density (HAR-1372)

```tsx
// app/layout.tsx: before the stylesheets, so nothing flashes. The script sets attributes on <html>
// before React hydrates, so <html> needs suppressHydrationWarning; under a Content-Security-Policy
// give the inline script your per-request nonce (or allow its hash).
<html lang="bs" suppressHydrationWarning>
  <head>
    <script nonce={nonce} dangerouslySetInnerHTML={{ __html: displayPreferencesScript('staff-display') }} />
  </head>
  <body>{children}</body>
</html>

// a settings page, or a dialog from AccountMenu
<DisplayPreferences storageKey="staff-display" />
// the header
<ThemeSwitcher storageKey="staff-display" display="icons" />
// your own control
const { preferences, setPreference, resolvedTheme } = useDisplayPreferences({ storageKey: 'staff-display' });
```

The tokens read seven attributes on `<html>`: `data-theme` (light / dark), `data-contrast="more"`,
`data-text-scale="sm|lg|xl"`, `data-motion="reduce"`, `data-transparency="reduce"`,
`data-density="compact|comfortable"` and `data-focus-ring="always"` (keeps the 2 px `--uix-ring` focus
outline visible on every focused control after a pointer click as well as keyboard navigation, while
leaving programmatic `tabindex="-1"` targets alone). A choice applies at once (transitions are suspended for that frame), is
stored, and `system` follows the OS. The head script and the hook read the same key and the same defaults; pass
both the same. `useReducedMotion` honours `data-motion`.

Transparency (`standard | reduce | system`) is the kit's answer to iOS "Reduce Transparency" and One UI
"Reduce transparency and blur". Under `reduce`, every blur the kit draws is gone: `--uix-scrim-blur`,
and `--uix-arrive-blur` are `0px`, the progress overlay stops blurring, and the modal and
drawer scrims turn firmer (`.5` → `.6` black) so the layer still stands apart from the sharp page behind it.
Rows still fade and move in; only the blur goes. `data-contrast="more"` implies it. `system` follows
`prefers-reduced-transparency: reduce`, which only Chromium reports (Firefox ships it off, WebKit declines),
so the in-app choice is the one that works everywhere. It is binary on purpose: no intensity slider.
For blur or glass of your own, read `useReducedTransparency()` (or `prefersReducedTransparency()` in an
event handler), or use the `--uix-*-blur` tokens, which already resolve to `0px`.

#### StatRow: a row of tiles that reflows

```tsx
<StatRow>{facts.map((f) => <Stat key={f.id} size="compact" {...f} />)}</StatRow>
<StatRow className="uix-stat-row--hero">{kpis}</StatRow>  // 12rem tiles for 34 px values
```

`StatRow` (`.uix-stat-row`) puts as many tiles side by side as fit at 8.5rem each (12rem with
`.uix-stat-row--hero`, or as soon as a hero tile is in the row; `minTileWidth` / `--stat-row-min` to
choose), all the same height, down to one per row on a phone. A fixed column count squeezed six tiles
into 320 px until their labels broke letter by letter. Labels now wrap at a space and break inside a
word only when that word alone is wider than the tile.
