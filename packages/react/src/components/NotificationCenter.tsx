"use client";

import { useEffect, useId, useRef, useState } from 'react';
import type { HTMLAttributes, KeyboardEvent, ReactNode } from 'react';
import { cx } from '../cx.js';
import { BellIcon } from '../icons/components.js';
import { useUixLabels } from '../labels-context.js';
import { renderUixLink } from '../link.js';
import type { UixRenderLink } from '../link.js';
import { Button } from './Button.js';
import { Skeleton } from './States.js';

export interface NotificationCenterItem {
  id: string;
  title: string;
  time: string;
  unread: boolean;
  href?: string;
}

export interface NotificationCenterLabels {
  bell: string;
  title: string;
  empty: string;
  error: string;
  retry: string;
  markAllRead: string;
  unread: string;
}

export const DEFAULT_NOTIFICATION_CENTER_LABELS: NotificationCenterLabels = {
  bell: 'Notifications',
  title: 'Notifications',
  empty: 'No notifications',
  error: 'Could not load notifications.',
  retry: 'Try again',
  markAllRead: 'Mark all as read',
  unread: 'unread',
};

export interface NotificationCenterProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
  /** Unread count supplied by the host: `0` hides the badge; values above `99` show `99+`. */
  count: number;
  /** Notices in display order. */
  items: readonly NotificationCenterItem[];
  status: 'idle' | 'loading' | 'error';
  onOpenChange?: (open: boolean) => void;
  onItemSelect?: (item: NotificationCenterItem) => void;
  /** Hidden when omitted. */
  onMarkAllRead?: () => void;
  /** Shown in the `error` state. */
  onRetry?: () => void;
  /** Optional footer slot (e.g. a "Show all" link). */
  footer?: ReactNode;
  labels?: Partial<NotificationCenterLabels>;
  /** Link adapter for items that carry `href`. */
  renderLink?: UixRenderLink;
}

/**
 * In-app notification bell with a host-owned unread badge and a non-modal panel of notices
 * (PERSOx HAR-4196): keyboard navigation (Arrow keys, Home/End, Escape returning focus to the
 * bell), error/loading/empty states, and full-width phone layout below 480 px.
 */
export function NotificationCenter({
  count,
  items,
  status,
  onOpenChange,
  onItemSelect,
  onMarkAllRead,
  onRetry,
  footer,
  labels: labelsProp,
  renderLink,
  className,
  ...props
}: NotificationCenterProps) {
  const kitLabels = useUixLabels();
  const text: NotificationCenterLabels = {
    ...DEFAULT_NOTIFICATION_CENTER_LABELS,
    ...kitLabels.notificationCenter,
    ...labelsProp,
  };
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const headingId = useId();
  const panelId = useId();

  const setOpenState = (next: boolean) => {
    setOpen(next);
    onOpenChange?.(next);
  };

  useEffect(() => {
    if (!open) return;
    const doc = rootRef.current?.ownerDocument ?? document;
    const onPointerDown = (event: Event) => {
      const target = event.target as Node | null;
      if (rootRef.current && target && !rootRef.current.contains(target)) {
        setOpenState(false);
      }
    };
    const onKeyDown = (event: KeyboardEvent | globalThis.KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      event.preventDefault();
      event.stopPropagation();
      setOpenState(false);
      triggerRef.current?.focus();
    };
    doc.addEventListener('pointerdown', onPointerDown);
    doc.addEventListener('keydown', onKeyDown);
    return () => {
      doc.removeEventListener('pointerdown', onPointerDown);
      doc.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  const badgeText = count > 99 ? '99+' : count > 0 ? String(count) : null;
  const triggerLabel = count > 0 ? `${text.bell}, ${count} ${text.unread}` : text.bell;

  const onListKeyDown = (event: KeyboardEvent<HTMLUListElement>) => {
    if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) return;
    const controls = Array.from(
      listRef.current?.querySelectorAll<HTMLElement>('.uix-notif-center__item-control') ?? [],
    );
    if (controls.length === 0) return;
    const active = listRef.current?.ownerDocument.activeElement as HTMLElement | null;
    const index = active ? controls.indexOf(active) : -1;
    let next = 0;
    if (event.key === 'ArrowDown') next = index < 0 ? 0 : (index + 1) % controls.length;
    else if (event.key === 'ArrowUp') next = index < 0 ? controls.length - 1 : (index - 1 + controls.length) % controls.length;
    else if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = controls.length - 1;
    event.preventDefault();
    controls[next]?.focus();
  };

  return (
    <div ref={rootRef} className={cx('uix-notif-center', className)} {...props}>
      <button
        ref={triggerRef}
        type="button"
        className="uix-btn uix-btn--ghost uix-btn--icon uix-notif-center__trigger"
        aria-label={triggerLabel}
        aria-expanded={open}
        aria-haspopup="dialog"
        aria-controls={open ? panelId : undefined}
        onClick={() => setOpenState(!open)}
      >
        <BellIcon />
        {badgeText !== null && (
          <span className="uix-notif-center__badge" aria-hidden="true">{badgeText}</span>
        )}
      </button>

      {open && (
        <div
          id={panelId}
          role="dialog"
          aria-modal="false"
          aria-labelledby={headingId}
          className="uix-notifs uix-notif-center__panel"
        >
          <div className="uix-notifs__head uix-notif-center__head">
            <h2 id={headingId} className="uix-notif-center__title">{text.title}</h2>
            {onMarkAllRead && (
              <Button
                type="button"
                size="sm"
                variant="ghost"
                className="uix-notif-center__mark-all"
                onClick={onMarkAllRead}
              >
                {text.markAllRead}
              </Button>
            )}
          </div>

          <div className="uix-notif-center__body">
            {status === 'error' ? (
              <div className="uix-notif-center__state" role="alert">
                <p className="uix-notif-center__message">{text.error}</p>
                {onRetry && (
                  <Button type="button" size="sm" variant="secondary" className="uix-notif-center__retry" onClick={onRetry}>
                    {text.retry}
                  </Button>
                )}
              </div>
            ) : status === 'loading' && items.length === 0 ? (
              <div className="uix-notif-center__loading" aria-busy="true">
                <Skeleton height="1rem" width="80%" />
                <Skeleton height="1rem" width="65%" />
                <Skeleton height="1rem" width="75%" />
              </div>
            ) : items.length === 0 ? (
              <p className="uix-notif-center__state uix-notif-center__message">{text.empty}</p>
            ) : (
              <ul
                ref={listRef}
                className="uix-notif-center__list"
                onKeyDown={onListKeyDown}
              >
                {items.map((item) => {
                  const content = (
                    <>
                      <span className="uix-notif__dot" aria-hidden="true" />
                      <span className="uix-notif-center__item-copy">
                        <span className="uix-notif-center__item-title">
                          {item.unread && <span className="uix-visually-hidden">{`${text.unread}: `}</span>}
                          {item.title}
                        </span>
                        <span className="uix-notif__meta">{item.time}</span>
                      </span>
                    </>
                  );
                  return (
                    <li
                      key={item.id}
                      className="uix-notif uix-notif-center__item"
                      data-unread={item.unread ? '' : undefined}
                    >
                      {item.href ? (
                        renderUixLink(renderLink, {
                          href: item.href,
                          className: 'uix-notif-center__item-control',
                          onClick: () => onItemSelect?.(item),
                          children: content,
                        })
                      ) : (
                        <button
                          type="button"
                          className="uix-notif-center__item-control"
                          onClick={() => onItemSelect?.(item)}
                        >
                          {content}
                        </button>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          {footer && <div className="uix-notif-center__foot">{footer}</div>}
        </div>
      )}
    </div>
  );
}
