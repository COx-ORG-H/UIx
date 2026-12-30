---
"@tensor_1/tokens": minor
"@tensor_1/react": minor
---

Tables: the density setting now also spaces rows taller than one line.

- **`--uix-row-pad`** (8 px) is the space above and below a cell's content, with `-compact` (4 px), `-standard` (8 px) and `-comfortable` (12 px) steps. The row height tokens stay a minimum, so a one-line text row keeps its 44 / 56 / 68 px (cells containing taller controls such as a 36 px button expand with `--uix-row-pad`). Before, cells had no block padding: a row of two or more lines looked the same at every density and its text sat on the row lines.
- **StatusPill / `.uix-pill`**: a label that wraps keeps the corner of a one-line pill instead of turning into a circle. A one-line pill is unchanged.
- **Tabs that are links**: `.uix-tab` with `aria-current="page"` (a `<nav>` of route links) now gets the same mark as a `role="tab"` tab with `aria-selected`, in every variant, and `DetailPage` draws its tabs as the line variant. Before, a link tab had no mark, so apps drew their own. A disabled tab is dimmed.
