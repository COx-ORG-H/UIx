---
"@tensor_1/tokens": minor
"@tensor_1/react": minor
---

Report-page kit gaps (TENSOR HAR-5577):

- **Flush table in a section.** A table (`TableWrap`, or a `DataWorkspace`'s wrap) that is the direct content of a `CollapsibleSection` or `Card` body drops its own frame, runs to the section's edges and puts its edge cells' text on the section's content edge. `TableWrap flush` / `DataWorkspace flush` asks for it anywhere; `flush={false}` keeps the frame. Sections publish their inset as `--uix-flush-inline / -start / -end`.
- **Column widths above 240 px, grow and fit.** New tiers `--uix-col-w-2xl` (320 px) and `--uix-col-w-3xl` (400 px) with `.uix-col--w-2xl` / `.uix-col--w-3xl` (exported as `COLUMN_WIDE_TIERS`; not resize stops). A `DataWorkspace` column takes `size: 'grow'` (`.uix-col--grow`, takes the spare width) or `size: 'fit'` (`.uix-col--fit`, as wide as its content on one line, measured in a fixed layout). Existing tables render unchanged.
- **A visible link in a title cell.** New `CellLink` (`href`, `renderLink`, `tone?: 'quiet' | 'link'`); `tone="link"` (`.uix-cell-link--link`) draws the link colour at rest.
- **Sort arrow only where it means something.** An unsorted sortable header shows no arrow at rest, a faint one on hover and on keyboard focus; `aria-sort` and the hit area are unchanged.
- **ListItem chevron and trailing-action slot.** `ListItem` takes `href` / `renderLink` (the title is the row link), `chevron` (on with `href`) and `action` (a fixed-width trailing slot; `null` keeps an empty one); `List actionWidth` sets the slot width.
- **`DescriptionList columns={2}`**: two pairs on a line, one below 40rem.
- **ChartCard `title`**: the panel heading matches the Card title; the question becomes the line under it. `question` is now optional.
- **`Alert tone="attention"`**: amber with a flag icon; only the icon carries the tone.
- **Pager range announced.** The `DataWorkspace` footer range and `Pagination`'s cursor summary are polite live regions (`role="status"`).
