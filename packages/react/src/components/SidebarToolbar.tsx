import type { HTMLAttributes, ReactNode } from 'react';
import { cx } from '../cx.js';

export interface SidebarToolbarProps extends HTMLAttributes<HTMLDivElement> {
  /**
   * The sidebar is a rail: the buttons stack in one column on the rail's icon track instead of
   * sitting in a row. Inside a collapsed `Sidebar` the kit stacks them on its own.
   */
  rail?: boolean;
  children?: ReactNode;
}

/**
 * The row of icon buttons at the top of an application sidebar (Home, notifications, search,
 * the collapse toggle), placed beside or above `Sidebar`. In a row when the sidebar is wide; one
 * column, aligned to the rail's icons, when `rail` is set.
 */
export function SidebarToolbar({ rail = false, className, children, ...props }: SidebarToolbarProps) {
  return (
    <div className={cx('uix-sidebar__toolbar', className)} data-rail={rail ? '' : undefined} {...props}>
      {children}
    </div>
  );
}

export interface SidebarToolbarBadgeProps extends Omit<HTMLAttributes<HTMLSpanElement>, 'children'> {
  /** The unread count. Nothing renders at 0 or below. */
  count: number;
  /** Counts above this show as `{max}+`. Default 99. */
  max?: number;
}

/**
 * The unread count pinned to the top corner of a `SidebarToolbar` icon button (a notifications
 * bell). Decorative (`aria-hidden`): put the count in the button's accessible name too
 * ("Notifications, 3 unread").
 */
export function SidebarToolbarBadge({ count, max = 99, className, ...props }: SidebarToolbarBadgeProps) {
  if (!(count > 0)) return null;
  return (
    <span className={cx('uix-sidebar__toolbar-badge', className)} aria-hidden="true" {...props}>
      {count > max ? `${max}+` : count}
    </span>
  );
}

export interface SidebarIdentityProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
  /** The organisation or workspace this sidebar belongs to. */
  name: string;
  /** A logo in place of the first letter of the name. */
  mark?: ReactNode;
  /** The sidebar is a rail: only the mark shows; the name stays for screen readers. */
  rail?: boolean;
}

/**
 * Whose workspace this is, at the top of an application sidebar (2.80): a small mark and the name.
 * It only says where you are; it is not a control. For switching organisations use a `Menu`.
 */
export function SidebarIdentity({ name, mark, rail = false, className, ...props }: SidebarIdentityProps) {
  return (
    <div className={cx('uix-sidebar__identity', className)} data-rail={rail ? '' : undefined} title={rail ? name : undefined} {...props}>
      <span className="uix-sidebar__identity-mark" aria-hidden="true">{mark ?? [...name.trim()][0]?.toLocaleUpperCase()}</span>
      <span className={rail ? 'uix-visually-hidden' : 'uix-sidebar__identity-name'}>{name}</span>
    </div>
  );
}
