import type { DetailsHTMLAttributes, ReactNode } from 'react';
import { cx } from '../cx.js';
import { ChevronDownIcon } from '../icons/components.js';

export interface CommentActivityGroupProps extends Omit<DetailsHTMLAttributes<HTMLDetailsElement>, 'children'> {
  /** How many events the group folds, shown before the label ("4 changes"). */
  count: number;
  /** What the folded rows are, already pluralised by the product ("changes", "Änderungen"). */
  label: ReactNode;
  /** The folded events, as `TimelineItem`s: they render in their own `Timeline` list. */
  children?: ReactNode;
}

/**
 * A quiet disclosure that folds a run of consecutive system events (status changes, field edits)
 * in a comment feed, so the conversation reads as messages with the audit trail one click away.
 * Put it in a `TimelineItem` on the feed's rail. A native `<details>`: it toggles without
 * JavaScript and with the keyboard, and is closed unless `open`/`defaultOpen` says otherwise.
 */
export function CommentActivityGroup({ count, label, children, className, ...props }: CommentActivityGroupProps) {
  return (
    <details className={cx('uix-comment-activity-group', className)} {...props}>
      <summary className="uix-comment-activity-group__summary">
        <span className="uix-comment-activity-group__chevron" aria-hidden="true"><ChevronDownIcon size="sm" /></span>
        <span className="uix-comment-activity-group__count">{count}</span>{' '}
        <span>{label}</span>
      </summary>
      <ol className="uix-timeline uix-comment-activity-group__list">{children}</ol>
    </details>
  );
}
