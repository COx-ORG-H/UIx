import type { CSSProperties, ReactNode, HTMLAttributes } from 'react';
import { Fragment } from 'react';
import { cx } from '../cx.js';

/**
 * Key-value description list — the `uix-dl` two-column grid (label / value).
 * The house body primitive for detail surfaces: the side-peek drawer, the
 * record detail header, summary cards.
 *
 * UIx owns the LOOK + this controlled contract; the consumer owns the data —
 * WHICH fields to show and how to format each value (a raw `sev_3` enum or an
 * assignee UUID is the app's job to resolve into "SEV 3" / a display name
 * before it reaches `description`). So in a Tensor peek surface:
 *
 *   <DescriptionList items={[
 *     { term: 'State',    description: <StatusPill tone="neutral">Closed</StatusPill> },
 *     { term: 'Severity', description: formatSeverity(row.severity) }, // app formats
 *     { term: 'Assignee', description: assigneeName ?? <em>Unassigned</em> },
 *   ]} />
 *
 * Use `items` for data-driven lists (the common case) or the `DescriptionItem`
 * compound child for hand-authored content. Both render `<dt>`/`<dd>` pairs as
 * direct children of the grid `<dl>`, so they align into the same columns.
 *
 * In two columns, terms take at most half the list and wrap; short terms retain
 * their natural width. This keeps long labels from crushing the value column.
 *
 * Several lists on one page (a record's cards) size their term columns apart, so
 * their values start at different edges. Give them one `termWidth` (a CSS length,
 * e.g. `11rem`) and every list's values start at the same distance from its left
 * edge. The width is still capped at half the list, and a narrow list still stacks.
 * Below 22rem of its own width (a phone, a side rail, a narrow column) each label
 * sits above its value and both take the full width (HAR-2032), so a long label
 * never squeezes the value. A `DetailLayout` side column always stacks.
 *
 * The list is an inline-size container for this, so its content no longer sizes
 * it: in a box sized by its content (a flex row, a `Popover` or hover card, a
 * `max-content` tooltip, an auto-layout table cell, inline-block, a float) it is
 * 12rem wide, and stacked, unless you size it (`flex: 1`, a width). And an
 * unnamed `@container` query or a `cqi` unit inside a value now measures the
 * list: name the container you mean (`@container/card`).
 */
export interface DescriptionListItem {
  /** Stable identity for the row; falls back to the list index when omitted. */
  id?: string;
  term: ReactNode;
  description: ReactNode;
  /** Attributes for this row's `<dt>` (an `id` to anchor to, `data-*`). */
  termProps?: HTMLAttributes<HTMLElement>;
  /** Attributes for this row's `<dd>`. */
  descriptionProps?: HTMLAttributes<HTMLElement>;
}

export interface DescriptionListProps extends HTMLAttributes<HTMLDListElement> {
  items?: DescriptionListItem[];
  children?: ReactNode;
  /**
   * One term-column width (a CSS length such as `11rem`) shared by the lists of a page, so
   * their values line up. At most half the list; omitted, terms keep their natural width.
   */
  termWidth?: string;
  /**
   * `2` sets the pairs in two columns of one grid (TENSOR HAR-5577), so the pairs side by side
   * share their rows and line up row by row, instead of two lists that drift apart. The items flow
   * row by row: the first pair on the left, the second on the right, then the next row (also the
   * reading order). Below 40rem of the list's own width it is one column again, below 22rem the
   * pairs stack. A `termWidth` is capped at a quarter of the list (half of it below 40rem, as in one
   * column). Default `1`.
   */
  columns?: 1 | 2;
}

export function DescriptionList({ items, children, className, termWidth, columns = 1, style, ...props }: DescriptionListProps) {
  const sized = termWidth
    ? ({ ...style, '--uix-dl-terms': `min(${termWidth}, ${columns === 2 ? 'var(--uix-dl-term-cap, 25%)' : '50%'})` } as CSSProperties)
    : style;
  return (
    <dl className={cx('uix-dl', columns === 2 && 'uix-dl--cols-2', className)} style={sized} {...props}>
      {items?.map((item, i) => (
        <Fragment key={item.id ?? i}>
          <dt {...item.termProps}>{item.term}</dt>
          <dd {...item.descriptionProps}>{item.description}</dd>
        </Fragment>
      ))}
      {children}
    </dl>
  );
}

export interface DescriptionItemProps {
  term: ReactNode;
  children?: ReactNode;
  /**
   * Attributes for the `<dt>`: an `id` a deep link or `aria-describedby` points at, `data-*`,
   * a `className` (HAR-1628). The pair has no wrapper element, so this is where they go.
   */
  termProps?: HTMLAttributes<HTMLElement>;
  /** Attributes for the `<dd>`. */
  descriptionProps?: HTMLAttributes<HTMLElement>;
}

/**
 * One hand-authored row. Renders a `<dt>`/`<dd>` fragment so the pair lands as
 * direct grid children of the enclosing `<DescriptionList>` (never wrap it in
 * an element — that breaks the two-column alignment).
 */
export function DescriptionItem({ term, children, termProps, descriptionProps }: DescriptionItemProps) {
  return (
    <>
      <dt {...termProps}>{term}</dt>
      <dd {...descriptionProps}>{children}</dd>
    </>
  );
}
