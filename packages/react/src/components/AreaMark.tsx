import { forwardRef } from 'react';
import type { HTMLAttributes, ReactNode } from 'react';
import { cx } from '../cx.js';

/** Fixed six-slot area orientation palette (`--uix-area-1`..`--uix-area-6`). */
export type AreaSlot = 1 | 2 | 3 | 4 | 5 | 6;

/** `sm` 20px (inline / breadcrumbs / palette / mixed lists), `md` 24px (rows / widgets), `lg` 32px (page headers). */
export type AreaMarkSize = 'sm' | 'md' | 'lg';

export interface AreaMarkProps extends Omit<HTMLAttributes<HTMLSpanElement>, 'children'> {
  /** Which area palette slot (`1`..`6`) to paint via `data-area`. */
  area: AreaSlot;
  /** Icon rendered inside the tinted rounded-square tile. */
  icon: ReactNode;
  /** Tile size: `sm` (20px), `md` (24px, default), `lg` (32px). */
  size?: AreaMarkSize;
  /**
   * Accessible label for the area when no adjacent visible text names it.
   * When omitted, the mark is decorative (`aria-hidden="true"`).
   */
  label?: string;
  /** Omit the subtle `--uix-area-border` hairline. Default `false` (hairline shown). */
  plain?: boolean;
}

/**
 * Recurring spatial-orientation tile (UIx 2.79): a rounded-square tinted icon tile backed by the
 * dedicated `--uix-area-1..6` palette. Shape-distinct from `StatusDot` (circle) and `StatusPill`
 * (capsule) so place identity never collides with status or actions. Server-renderable.
 */
export const AreaMark = forwardRef<HTMLSpanElement, AreaMarkProps>(function AreaMark(
  { area, icon, size = 'md', label, plain = false, className, ...props },
  ref,
) {
  return (
    <span
      ref={ref}
      className={cx('uix-area-mark', size !== 'md' && `uix-area-mark--${size}`, className)}
      data-area={area}
      data-plain={plain ? '' : undefined}
      role={label ? 'img' : undefined}
      aria-label={label || undefined}
      aria-hidden={label ? undefined : true}
      {...props}
    >
      {icon}
    </span>
  );
});
AreaMark.displayName = 'AreaMark';
