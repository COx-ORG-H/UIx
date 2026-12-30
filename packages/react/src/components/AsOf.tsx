"use client";

import { useCallback, useSyncExternalStore } from 'react';
import type { HTMLAttributes } from 'react';
import { cx } from '../cx.js';
import { useUixLabels, useUixLocale } from '../labels-context.js';
import { readRelativeClock, subscribeRelativeClock } from '../relative-time-clock.js';
import { RelativeTime } from './RelativeTime.js';
import { StatusPill } from './StatusPill.js';

export interface AsOfLabels {
  /** Text before the date (default: `'Data as of'`). */
  prefix: string;
  /** Shown when `date` is `null` (default: `'No data yet'`). */
  none: string;
  /** Pill text when `date` is older than `staleAfterDays` (default: `'Out of date'`). */
  stale: string;
}

export const DEFAULT_AS_OF_LABELS: AsOfLabels = {
  prefix: 'Data as of',
  none: 'No data yet',
  stale: 'Out of date',
};

export interface AsOfProps extends Omit<HTMLAttributes<HTMLSpanElement>, 'children'> {
  /** The date the data reaches, as an ISO date (`yyyy-mm-dd`); `null` when there is none. */
  date: string | null;
  /** Days after which the stale attention pill appears. Default `10`. */
  staleAfterDays?: number;
  /** How to print the date; default `dd.mm.yyyy.` with a trailing full stop. */
  formatDate?: (isoDate: string) => string;
  labels?: Partial<AsOfLabels>;
  /** For tests and deterministic SSR: the current instant. */
  now?: Date;
}

const MS_PER_DAY = 86_400_000;
const REFRESH_INTERVAL_MS = 30_000;
const ISO_DATE_ONLY = /^(\d{4})-(\d{2})-(\d{2})$/;

function defaultFormatDate(isoDate: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(isoDate);
  if (!m) return isoDate;
  return `${m[3]}.${m[2]}.${m[1]}.`;
}

function parseIsoDay(isoDate: string): { date: Date; dateOnly: boolean } | null {
  const m = ISO_DATE_ONLY.exec(isoDate);
  if (m) {
    const year = Number(m[1]);
    const month = Number(m[2]) - 1;
    const day = Number(m[3]);
    const d = new Date(Date.UTC(year, month, day));
    if (d.getUTCFullYear() === year && d.getUTCMonth() === month && d.getUTCDate() === day) {
      return { date: d, dateOnly: true };
    }
    return null;
  }
  const d = new Date(isoDate);
  return Number.isNaN(d.getTime()) ? null : { date: d, dateOnly: false };
}

/**
 * Shows "data as of ‹date›" with a relative time and an attention-toned stale pill once the date
 * exceeds `staleAfterDays` (HAUSx HAR-3718). Renders as one readable inline run for screen readers.
 */
export function AsOf({
  date,
  staleAfterDays = 10,
  formatDate = defaultFormatDate,
  labels: labelsProp,
  now,
  className,
  ...props
}: AsOfProps) {
  const kitLabels = useUixLabels();
  const locale = useUixLocale();
  const text: AsOfLabels = { ...DEFAULT_AS_OF_LABELS, ...kitLabels.asOf, ...labelsProp };

  const fixedNow = now == null ? undefined : now.getTime();
  const subscribe = useCallback(
    (listener: () => void) => (fixedNow == null ? subscribeRelativeClock(REFRESH_INTERVAL_MS, listener) : () => {}),
    [fixedNow],
  );
  const getSnapshot = useCallback(() => fixedNow ?? readRelativeClock(REFRESH_INTERVAL_MS), [fixedNow]);
  const getServerSnapshot = useCallback(() => fixedNow ?? Date.now(), [fixedNow]);
  const clock = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  const parsed = date == null ? null : parseIsoDay(date);
  if (date == null || !parsed) {
    return (
      <span
        className={cx('uix-as-of', 'uix-as-of--none', className)}
        data-invalid={date != null ? 'true' : undefined}
        {...props}
      >
        {text.none}
      </span>
    );
  }

  const ageDays = (clock - parsed.date.getTime()) / MS_PER_DAY;
  const isStale = ageDays > staleAfterDays;
  const printed = formatDate(date);

  return (
    <span
      className={cx('uix-as-of', isStale && 'uix-as-of--stale', className)}
      data-stale={isStale ? '' : undefined}
      {...props}
    >
      <span className="uix-as-of__text">
        {`${text.prefix} ${printed}, `}
        <RelativeTime
          value={parsed.date}
          now={now}
          locale={locale}
          timeZone={parsed.dateOnly ? 'UTC' : undefined}
        />
      </span>
      {isStale && (
        <StatusPill tone="attention" size="sm" className="uix-as-of__pill">
          {text.stale}
        </StatusPill>
      )}
    </span>
  );
}
