import { forwardRef, useId } from 'react';
import type { CSSProperties, ReactNode, HTMLAttributes, Ref } from 'react';
import { cx } from '../cx.js';
import { renderUixLink } from '../link.js';
import type { UixRenderLink } from '../link.js';
import { ChevronRightIcon } from '../icons/components.js';

export interface StatTrend {
  /** Which way the figure moved: the arrow, and the spoken "up" / "down". */
  direction: 'up' | 'down';
  label: ReactNode;
  /**
   * What the change means, which sets the colour (HAR-1563): `positive` green, `negative` red,
   * `neutral` (default) grey. A rise in breached SLAs is `negative`; direction never picks the
   * colour.
   */
  sentiment?: 'positive' | 'negative' | 'neutral';
}

export interface StatProps extends HTMLAttributes<HTMLElement> {
  label: ReactNode;
  value: ReactNode;
  /** Optional icon shown at the trailing edge of the label row. */
  icon?: ReactNode;
  /** Supporting line under the value (e.g. "vs last week"). */
  meta?: ReactNode;
  /** Trend chip rendered before the meta text. */
  trend?: StatTrend;
  /**
   * `warning` / `danger` colour the value and put a dot of that tone before it; the border stays
   * neutral (HAR-1563). `neutral` (default) is the plain tile.
   */
  tone?: 'neutral' | 'warning' | 'danger';
  /** `hero` (default) is today's KPI size; `compact` is for dense fact bands. */
  size?: 'hero' | 'compact';
  /**
   * Makes the whole tile a `<button>` that opens an editor (a popover or dialog). It gets
   * `aria-haspopup="dialog"` and a trailing chevron.
   */
  onActivate?: () => void;
  /** Action word appended to the accessible name, e.g. "change" → "Priority: P1, change". */
  activateLabel?: string;
  /** TENSOR RX-125 (UIX-04): the spoken trend direction; English defaults. */
  trendLabels?: { up?: string; down?: string };
  /** Whether the editor this tile opens is currently open (`aria-expanded`). */
  expanded?: boolean;
  /**
   * What the tile started is still running (HAR-1753). The button is announced as busy and
   * unavailable (`aria-busy`, `aria-disabled`) and stays focusable; `onActivate`, `onClick` and
   * `onKeyDown` are not called until it ends. Only with `onActivate`: a read-only tile and a
   * link tile ignore it.
   */
  pending?: boolean;
  /**
   * What `onActivate` opens, for `aria-haspopup` (HAR-1350; TENSOR B6). Default `'dialog'`;
   * `'menu'` for a status menu; `false` for an in-place action (no chevron either).
   */
  haspopup?: 'dialog' | 'menu' | 'listbox' | false;
  /**
   * Makes the whole tile a link (HAR-1350; TENSOR B7, MOTUS B-A7). Server-renderable, unlike
   * `onActivate`. Ignored when `onActivate` is set. The forwarded ref reaches the `<a>` only
   * without `renderLink`. A trailing chevron in the label row marks the tile as a link at rest,
   * since a touch screen has no hover (HAR-1803).
   */
  href?: string;
  /** The link tile is the current page (`aria-current="page"`). */
  current?: boolean;
  /** Your router's link for `href`; default a plain `<a>`. */
  renderLink?: UixRenderLink;
}

const Chevron = () => (
  <span className="uix-stat__chevron" aria-hidden="true">
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="m6 9 6 6 6-6" />
    </svg>
  </span>
);

/** The link tile's resting cue (HAR-1803): a shape, not a colour, and there before any hover. */
const Go = () => <span className="uix-stat__go" aria-hidden="true"><ChevronRightIcon /></span>;

/**
 * KPI / stat tile over `.uix-stat`. With `onActivate` the tile is a button; the forwarded
 * ref then points at that button, so a popover can anchor to it.
 */
export const Stat = forwardRef<HTMLElement, StatProps>(function Stat(
  { label, value, icon, meta, trend, tone = 'neutral', size = 'hero', onActivate, activateLabel, expanded, trendLabels, haspopup = 'dialog', href, current, renderLink, className, onClick, onKeyDown, pending = false, ...props },
  ref,
) {
  const id = useId();
  const interactive = onActivate != null;
  const linked = !interactive && href != null;
  const classes = cx(
    'uix-stat',
    tone !== 'neutral' && `uix-stat--${tone}`,
    size === 'compact' && 'uix-stat--compact',
    (interactive || linked) && 'uix-stat--interactive',
    linked && 'uix-stat--link',
    // an in-place action has no chevron: its value is underlined at rest instead (HAR-1803)
    interactive && haspopup === false && 'uix-stat--action',
    className,
  );

  // a <button> or <a> holds the tile, so the rows are block spans rather than divs
  const Row = interactive || linked ? 'span' : 'div';
  const body = (
    <>
      <Row className="uix-stat__label">
        <span id={interactive ? `${id}-label` : undefined}>{label}</span>
        {interactive && <span id={`${id}-sep`} className="uix-visually-hidden">{': '}</span>}
        {icon}
        {interactive && haspopup !== false && <Chevron />}
        {linked && <Go />}
      </Row>
      {/* Keep text boundaries in DOM order as well as in the computed name (both button and link tiles). */}
      {linked && <span className="uix-visually-hidden">{': '}</span>}
      {(interactive || linked) && ' '}
      <Row className="uix-stat__value" id={interactive ? `${id}-value` : undefined}>{value}</Row>
      {(meta != null || trend != null) && (
        <>
          {(interactive || linked) && ' '}
          <Row className="uix-stat__meta" id={interactive ? `${id}-meta` : undefined}>
            {trend != null && (
              <span className={cx('uix-stat__trend', `uix-stat__trend--${trend.direction}`, trend.sentiment != null && trend.sentiment !== 'neutral' && `uix-stat__trend--${trend.sentiment}`)}>
                {/* direction glyph + hidden text — the chip is otherwise colour-only (UIX-A11Y-4) */}
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  {trend.direction === 'up' ? <path d="M12 19V5m-6 6 6-6 6 6" /> : <path d="M12 5v14m6-6-6 6-6-6" />}
                </svg>
                <span className="uix-visually-hidden">{trend.direction === 'up' ? (trendLabels?.up ?? 'up') : (trendLabels?.down ?? 'down')}</span>
                {trend.label}
              </span>
            )}
            {(interactive || linked) && trend != null && meta != null && ' '}
            {meta}
          </Row>
        </>
      )}
      {interactive && activateLabel && <span id={`${id}-action`} className="uix-visually-hidden">, {activateLabel}</span>}
    </>
  );

  if (linked) {
    const linkProps = { ...(props as HTMLAttributes<HTMLAnchorElement>), href, className: classes, onClick, onKeyDown, 'aria-current': current ? 'page' as const : undefined, children: body };
    return <>{renderLink ? renderUixLink(renderLink, linkProps) : <a ref={ref as Ref<HTMLAnchorElement>} {...linkProps} />}</>;
  }

  if (!interactive) {
    return <div ref={ref as Ref<HTMLDivElement>} className={classes} onClick={onClick} onKeyDown={onKeyDown} {...(props as HTMLAttributes<HTMLDivElement>)}>{body}</div>;
  }

  // Visible text belongs in the name, so voice-control users can say what they see.
  // A caller's aria-describedby remains available for additional, non-visible context.
  return (
    <button
      type="button"
      {...(props as HTMLAttributes<HTMLButtonElement>)}
      ref={ref as Ref<HTMLButtonElement>}
      className={classes}
      aria-haspopup={haspopup === false ? undefined : haspopup}
      aria-expanded={expanded}
      aria-labelledby={`${id}-label ${id}-sep ${id}-value${meta != null || trend != null ? ` ${id}-meta` : ''}${activateLabel ? ` ${id}-action` : ''}`}
      // spread, so a tile that is not pending keeps an aria-busy the consumer set itself
      {...(pending ? { 'aria-busy': true, 'aria-disabled': true } : null)}
      onClick={(e) => {
        if (pending) return;
        onClick?.(e);
        if (!e.defaultPrevented) onActivate();
      }}
      onKeyDown={pending ? undefined : onKeyDown}
    >
      {body}
    </button>
  );
});

export interface StatRowProps extends HTMLAttributes<HTMLDivElement> {
  /**
   * The narrowest a tile may get before the row puts fewer tiles side by side, as a CSS length
   * (`--stat-row-min`). Default `8.5rem`, and `12rem` once a hero tile is in the row.
   */
  minTileWidth?: string;
  children?: ReactNode;
}

/**
 * A row of `Stat` tiles over `.uix-stat-row` (HAR-1803 review): as many tiles per row as fit at
 * `minTileWidth`, all the same height, down to one per row on a phone. Use it instead of a fixed
 * column count, which squeezes tiles until their labels break letter by letter.
 */
export function StatRow({ minTileWidth, className, style, children, ...props }: StatRowProps) {
  const rowStyle = minTileWidth ? { ...style, '--stat-row-min': minTileWidth } as CSSProperties : style;
  return <div className={cx('uix-stat-row', className)} style={rowStyle} {...props}>{children}</div>;
}

