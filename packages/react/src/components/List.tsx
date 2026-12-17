import type { CSSProperties, ReactNode, HTMLAttributes } from 'react';
import { cx } from '../cx.js';
import { renderUixLink } from '../link.js';
import type { UixRenderLink } from '../link.js';
import { ChevronRightIcon } from '../icons/components.js';
import { RovingList } from './ListRoving.js';

export interface ListProps extends HTMLAttributes<HTMLDivElement> {
  children?: ReactNode;
  /**
   * The width of the rows' trailing-action slot (`ListItem action`), a CSS length such as `7rem`
   * (TENSOR HAR-5577). Default 6rem: a small quiet button with a short German verb.
   */
  actionWidth?: string;
  /**
   * Makes the list one tab stop: ArrowUp and ArrowDown move between its `ListItem`s, Home and
   * End go to the first and last, Enter and Space activate the focused item (its `onClick`; Enter
   * on a linked `ListItem` follows its link, which is then not a tab stop of its own).
   * Focus stays on the same item across re-renders with the same keys. A roving list is a
   * client component; without `roving` the list stays server-renderable.
   */
  roving?: boolean;
}

/** Bordered, rounded list container over `.uix-list`. */
export function List({ children, className, roving, actionWidth, style, ...props }: ListProps) {
  const sized = actionWidth ? ({ ...style, '--uix-list-action-w': actionWidth } as CSSProperties) : style;
  if (roving) return <RovingList className={className} style={sized} {...props}>{children}</RovingList>;
  return (
    <div className={cx('uix-list', className)} style={sized} {...props}>
      {children}
    </div>
  );
}

export interface ListItemProps extends Omit<HTMLAttributes<HTMLDivElement>, 'title'> {
  title?: ReactNode;
  meta?: ReactNode;
  /** Right-aligned trailing content (status, actions). */
  trail?: ReactNode;
  /** Leading content (icon/avatar) rendered before the title block. */
  leading?: ReactNode;
  /**
   * Makes the row one link (TENSOR HAR-5577), as `ContentListItem` does: the title renders as the
   * anchor, its hit area covers the row, and the focus ring draws around the row. Pass a
   * plain-text `title` with it, not a link of your own (without a `title` there is no link). The
   * controls in `leading`, `meta` and `action`, anything there with a hover of its own (a `title`,
   * a `Tooltip`), and the whole `trail` stay their own; the rest of the row opens the link. In a `List roving` the row is the tab stop: Enter follows its link.
   */
  href?: string;
  /** Renders the row's link with your router, as on `ButtonLink`. Default: `<a>`. */
  renderLink?: UixRenderLink;
  /**
   * A trailing chevron that says the row opens something. Default: on for a row with `href` and
   * `title` (a linked row), off otherwise; `false` hides it, `true` shows it on a row whose own click opens a page.
   */
  chevron?: boolean;
  /**
   * The row's one trailing action (a quiet small button: "Erstellen"), in a slot of a fixed width
   * just before the chevron, so rows with and without one line up (HAR-5577). Pass it on every row
   * of the list: `null` (or `false`) keeps the empty slot; leave the prop out for no slot at all.
   * The width is `List actionWidth` (default 6rem); a wider action widens only its own row.
   */
  action?: ReactNode;
  children?: ReactNode;
}

/** A single `.uix-list__item`. Provide `title`/`meta`, or arbitrary `children`. */
export function ListItem({ title, meta, trail, leading, href, renderLink, chevron, action, children, className, ...props }: ListItemProps) {
  // the title is the link: without one, nothing renders the anchor, so the row is not linked
  const linked = href !== undefined && title != null;
  const hasTitleBlock = title != null || meta != null;
  const showChevron = chevron ?? linked;
  return (
    <div className={cx('uix-list__item', linked && 'uix-list__item--link', className)} {...props}>
      {leading}
      {hasTitleBlock && (
        <div style={{ minWidth: 0 }}>
          {title != null && (
            <div className="uix-list__title">
              {linked ? renderUixLink(renderLink, { href, className: 'uix-list__link', children: title }) : title}
            </div>
          )}
          {meta != null && <div className="uix-list__meta">{meta}</div>}
        </div>
      )}
      {children}
      {trail != null && <div className="uix-list__trail">{trail}</div>}
      {action !== undefined && <div className="uix-list__action">{action || null}</div>}
      {showChevron && <span className="uix-list__chevron" aria-hidden="true"><ChevronRightIcon /></span>}
    </div>
  );
}
