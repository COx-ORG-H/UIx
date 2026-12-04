"use client";

import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import type { CSSProperties, HTMLAttributes, ReactNode } from 'react';
import { cx } from '../cx.js';
import { Button } from './Button.js';

const useIsomorphicLayoutEffect = typeof document !== 'undefined' ? useLayoutEffect : useEffect;

export interface ExpandableTextLabels {
  /** The toggle while the text is clamped. */
  more: string;
  /** The toggle while the text is shown whole. */
  less: string;
}

export const DEFAULT_EXPANDABLE_TEXT_LABELS: ExpandableTextLabels = {
  more: 'Show more',
  less: 'Show less',
};

/**
 * Is a body this tall worth clamping? Only when it runs past `lines` by more than `slackLines`:
 * a text one line over the limit is shown whole, since a toggle would hide almost nothing.
 */
export function expandableTextCollapses(scrollHeight: number, lineHeightPx: number, lines = 3, slackLines = 1): boolean {
  if (!(lineHeightPx > 0)) return false;
  return scrollHeight > lineHeightPx * (lines + slackLines);
}

export interface ExpandableTextProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
  /** The prose. Paragraphs stay paragraphs; nothing is cut mid-line or rewritten. */
  children: ReactNode;
  /** Lines shown while clamped. Default 3. */
  lines?: number;
  /** Lines that must be hidden before clamping is worth a toggle. Default 1. */
  slackLines?: number;
  /**
   * The guess for the server render and first paint, before the body is measured. Guess
   * generously short (`false`) so a short text never flashes a clamp. Default `false`.
   */
  defaultCollapsible?: boolean;
  /** A class for the measured body (the element that carries the type). */
  bodyClassName?: string;
  labels?: Partial<ExpandableTextLabels>;
}

/**
 * Long prose that shows its first lines and fades out softly under a "Show more" toggle. The body
 * is measured, not counted in characters, and measured again when its width changes; it clamps
 * only when the rendered text runs past `lines` by more than `slackLines`. The fade is an alpha
 * mask, so it works over any surface and theme; forced colours drop it. The toggle is a real
 * button with `aria-expanded` and `aria-controls`.
 */
export function ExpandableText({
  children, lines = 3, slackLines = 1, defaultCollapsible = false, bodyClassName, labels: labelOverrides,
  className, ...props
}: ExpandableTextProps) {
  const labels = { ...DEFAULT_EXPANDABLE_TEXT_LABELS, ...labelOverrides };
  const bodyId = useId();
  const bodyRef = useRef<HTMLDivElement>(null);
  const [expanded, setExpanded] = useState(false);
  const [collapsible, setCollapsible] = useState(defaultCollapsible);

  // `scrollHeight` is the full height even while clamped, so the answer does not flip when the
  // clamp lands. A ResizeObserver fires on size changes only, never while the reader scrolls.
  useIsomorphicLayoutEffect(() => {
    const el = bodyRef.current;
    if (!el) return;
    const measure = () => {
      const lineHeight = Number.parseFloat(getComputedStyle(el).lineHeight);
      setCollapsible(expandableTextCollapses(el.scrollHeight, lineHeight, lines, slackLines));
    };
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, [lines, slackLines]);

  const clamped = collapsible && !expanded;
  return (
    <div className={cx('uix-expandable-text', className)} {...props}>
      <div
        id={bodyId}
        ref={bodyRef}
        className={cx('uix-clamped', bodyClassName)}
        data-clamped={clamped ? 'true' : 'false'}
        style={{ '--uix-clamp-lines': lines } as CSSProperties}
      >
        {children}
      </div>
      {collapsible && (
        <Button
          type="button"
          variant="ghost"
          size="sm"
          aria-expanded={expanded}
          aria-controls={bodyId}
          onClick={() => setExpanded((open) => !open)}
        >
          {expanded ? labels.less : labels.more}
        </Button>
      )}
    </div>
  );
}
