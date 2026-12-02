/**
 * Pure model for `SchedulingTimeline` (HAR-1364; TENSOR C8): ticks on a time axis, where a
 * bar sits on it, which bars in a lane overlap (and so stack and are flagged), and how a
 * keyboard or pointer move snaps. Instants are ISO 8601 strings or epoch milliseconds; the
 * axis is linear in real time, and only labels depend on the time zone.
 *
 * HAR-1521: lanes are packed by `packLanes` and nothing else, and the sub-ticks, the offset of
 * a repeated hour and every other zone question go through `calendar-model.ts`. The row
 * geometry of the component is in `scheduling-timeline-rows.ts`.
 */
import { addCalendarDays, cachedDateTimeFormat, enumerateDateKeys, packLanes, zonedDateKey, zonedDayBounds, zonedDaySpan, zonedHourSlots, zonedTimeOfDay } from './calendar-model.js';
import type { ZonedHourSlot } from './calendar-model.js';

/** The unit of one tick of the axis. */
export type TimelineScale = 'hour' | 'day' | 'week' | 'month';

export interface TimelineRange {
  start: string;
  end: string;
}

export interface TimelineTick {
  /** Epoch ms of the tick. */
  at: number;
  /** Position on the axis, 0–100. */
  offset: number;
  /** A major tick starts a larger unit (a new day on an hour axis, a new month on a day axis). */
  major: boolean;
  /**
   * On an hour axis, the UTC offset (`'+02:00'`) of an hour that occurs twice that day (the
   * clocks went back), on both occurrences. Not set otherwise.
   */
  offsetLabel?: string;
}

/** A minor tick inside a day: a local hour the consumer asked for. */
export interface TimelineSubTick {
  /** Epoch ms of the tick. */
  at: number;
  /** Position on the axis, 0–100. */
  offset: number;
  /** The local hour (0–23). */
  hour: number;
  /** The local hour, two digits (`'06'`). */
  label: string;
}

export interface TimelineSpan {
  id: string;
  start: string;
  end: string;
}

export interface PlacedSpan<T extends TimelineSpan = TimelineSpan> {
  item: T;
  /** 0–100, clamped to the visible range. */
  left: number;
  width: number;
  /** Starts before / ends after the visible range (draw a cut edge). */
  clippedStart: boolean;
  clippedEnd: boolean;
  /** Sub-row inside the lane, so overlapping bars stack instead of covering each other. */
  row: number;
  /** Overlaps at least one other bar in the same lane. Always `false` with `flagOverlaps: false`. */
  conflict: boolean;
}

export interface LayoutLaneOptions {
  /** `false` keeps the stacking and flags nothing: the consumer says what clashes, with a reason. Default `true`. */
  flagOverlaps?: boolean;
  /**
   * The time (ms) the narrowest drawn bar covers on this axis. A bar is packed as at least
   * this long from where it is drawn, so two short bars whose drawn boxes would cover each
   * other get a sub-row each. It changes the rows only, never the `conflict` flag. Default 0.
   */
  minSpan?: number;
}

export const HOUR = 3_600_000;
export const DAY = 24 * HOUR;

const toMs = (value: string | number): number => {
  const ms = typeof value === 'number' ? value : Date.parse(value);
  if (Number.isNaN(ms)) throw new TypeError(`Invalid instant: ${String(value)}`);
  return ms;
};

/** The default move/resize step for a scale: 15 min on an hour axis, 1 h on a day axis, 1 day otherwise. */
export const defaultTimelineStep = (scale: TimelineScale): number =>
  scale === 'hour' ? 15 * 60_000 : scale === 'day' ? HOUR : DAY;

const partsFormat = (timeZone: string) => cachedDateTimeFormat('en-US', {
  timeZone, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', weekday: 'short',
});

/** Wall-clock parts of an instant in a time zone. */
function zonedParts(ms: number, timeZone: string) {
  const parts = partsFormat(timeZone).formatToParts(new Date(ms));
  let year = 0, month = 0, day = 0, hour = 0, minute = 0, weekday = '';
  for (const p of parts) {
    if (p.type === 'year') year = +p.value;
    else if (p.type === 'month') month = +p.value;
    else if (p.type === 'day') day = +p.value;
    else if (p.type === 'hour') hour = +p.value;
    else if (p.type === 'minute') minute = +p.value;
    else if (p.type === 'weekday') weekday = p.value;
  }
  return { year, month, day, hour, minute, weekday };
}

/**
 * Ticks for the range at the scale's unit (hour, day, week starting `weekStartsOn`, month),
 * aligned to wall-clock boundaries in `timeZone`. Bounded to 500 ticks.
 */
export function timelineTicks(range: TimelineRange, scale: TimelineScale, timeZone: string, weekStartsOn = 1): TimelineTick[] {
  const start = toMs(range.start);
  const end = toMs(range.end);
  if (end <= start) return [];
  const span = end - start;
  const ticks: TimelineTick[] = [];
  if (scale !== 'hour') {
    // Walk local calendar days directly via zonedDayBounds so fractional UTC offsets
    // (+05:30, +05:45, +09:30, -03:30) produce exact local-midnight ticks without
    // stepping hour-by-hour across the range.
    const firstDate = zonedDateKey(new Date(start), timeZone);
    const lastDate = zonedDateKey(new Date(end), timeZone);
    const dayLimit = scale === 'day' ? 505 : scale === 'week' ? 3510 : 16_000;
    const { dates } = enumerateDateKeys({ start: firstDate, end: addCalendarDays(lastDate, 1) }, { limit: dayLimit });
    for (const date of dates) {
      if (ticks.length >= 500) break;
      const year = Number(date.slice(0, 4));
      const month = Number(date.slice(5, 7));
      const day = Number(date.slice(8, 10));
      const weekday = new Date(Date.UTC(year, month - 1, day)).getUTCDay();
      const newWeek = weekday === weekStartsOn;
      const newMonth = day === 1;
      const isTick = scale === 'day' ? true : scale === 'week' ? newWeek : newMonth;
      if (!isTick) continue;
      const at = zonedDayBounds(date, timeZone).start.getTime();
      if (at < start || at > end) continue;
      const major = scale === 'day' ? newWeek : scale === 'week' ? newMonth : month === 1;
      ticks.push({ at, offset: ((at - start) / span) * 100, major });
    }
    return ticks;
  }
  // Walk in quarter-hour steps on an hour axis (zones such as Asia/Kolkata put the hour at
  // :30 UTC, Asia/Kathmandu at :45 UTC), keeping the instants that start an hour in the zone.
  const step = 15 * 60_000;
  let prev = zonedParts(start - step, timeZone);
  for (let at = Math.ceil(start / step) * step; at <= end && ticks.length < 500; at += step) {
    const p = zonedParts(at, timeZone);
    const newHour = p.minute === 0 && (p.hour !== prev.hour || prev.minute !== 0);
    const newDay = p.day !== prev.day && p.minute === 0;
    if (newHour) {
      ticks.push({ at, offset: ((at - start) / span) * 100, major: newDay });
    }
    prev = p;
  }
  // An hour that occurs twice (the clocks went back) says which one it is.
  const repeated = new Map(rangeHourSlots(start, end, timeZone).flat().filter((slot) => slot.offsetLabel !== null).map((slot) => [slot.instant.getTime(), slot.offsetLabel!]));
  return repeated.size === 0 ? ticks : ticks.map((tick) => (repeated.has(tick.at) ? { ...tick, offsetLabel: repeated.get(tick.at)! } : tick));
}

/** How many days of hour slots a range may ask for: more than any axis that fits a screen. */
const SLOT_DAY_LIMIT = 400;

/** The hour slots of each local day the range touches, day by day. Empty for an inverted or empty range. */
function rangeHourSlots(start: number, end: number, timeZone: string): ZonedHourSlot[][] {
  if (!(end > start)) return [];
  const { dates } = enumerateDateKeys(zonedDaySpan(new Date(start), new Date(end), timeZone), { limit: SLOT_DAY_LIMIT });
  return dates.map((date) => zonedHourSlots(date, timeZone));
}

/**
 * Minor ticks for a day axis: one per local hour in `hours` (0–23) on every day of the range,
 * strictly inside it. The instants come from the zone, so on a day the clocks change 06:00 is
 * still local 06:00; an hour that does not exist that day has no tick, and one that occurs
 * twice is ticked at its first occurrence.
 */
export function timelineSubTicks(range: TimelineRange, hours: readonly number[], timeZone: string): TimelineSubTick[] {
  const start = toMs(range.start);
  const end = toMs(range.end);
  if (!(end > start) || hours.length === 0) return [];
  const wanted = new Set(hours);
  const span = end - start;
  return rangeHourSlots(start, end, timeZone).flatMap((day) => {
    const ticked = new Set<number>();
    return day.flatMap((slot) => {
      const hour = Number(slot.label);
      const at = slot.instant.getTime();
      if (!wanted.has(hour) || ticked.has(hour)) return [];
      ticked.add(hour);
      return at > start && at < end ? [{ at, offset: ((at - start) / span) * 100, hour, label: slot.label }] : [];
    });
  });
}

/** Position of one span on the axis, clamped to it; null when it is entirely outside. */
export function placeSpan(span: { start: string; end: string }, range: TimelineRange): Omit<PlacedSpan, 'item' | 'row' | 'conflict'> | null {
  const start = toMs(range.start);
  const end = toMs(range.end);
  const s = toMs(span.start);
  const e = Math.max(toMs(span.end), s);
  if (e < start || s > end || end <= start) return null;
  const total = end - start;
  const left = ((Math.max(s, start) - start) / total) * 100;
  const right = ((Math.min(e, end) - start) / total) * 100;
  return { left, width: Math.max(right - left, 0), clippedStart: s < start, clippedEnd: e > end };
}

/**
 * Which spans share time with another one, exactly as before the lanes moved to the shared
 * packer: pair by pair in start order, on the ends as given (so a span that ends before it
 * starts is judged by its own end). It reads times and writes flags; no sub-row is chosen here.
 */
function sharedTimeFlags(spans: ReadonlyArray<{ start: number; givenEnd: number }>): boolean[] {
  const flags = spans.map(() => false);
  for (let i = 0; i < spans.length; i++) {
    for (let j = i + 1; j < spans.length; j++) {
      // Starts only grow from here on: once one is past this end, all the rest are.
      if (spans[j]!.start >= spans[i]!.givenEnd) break;
      if (spans[i]!.start < spans[j]!.givenEnd) { flags[i] = true; flags[j] = true; }
    }
  }
  return flags;
}

/**
 * Places a lane's spans: sorted by start, each in the first sub-row where it overlaps no
 * earlier bar, and flagged `conflict` when it shares time with any other span in the lane
 * (unless `flagOverlaps` is `false`). The rows come from `packLanes`, uncapped: every bar gets
 * one. With `minSpan` a bar is packed as at least that long from where it is drawn, so bars
 * drawn at their minimum width do not cover each other. Spans equal in start and end keep the
 * order given. A span that ends before it starts is a point at its start, and a repeated id is
 * placed each time. One difference from before the shared packer, with no options at all: a
 * point at the instant a bar starts takes a sub-row of its own (it used to be drawn over the
 * start of the bar), because the packer gives a zero-length interval its start instant.
 */
export function layoutLane<T extends TimelineSpan>(items: readonly T[], range: TimelineRange, options: LayoutLaneOptions = {}): PlacedSpan<T>[] {
  const flag = options.flagOverlaps !== false;
  const minSpan = Math.max(0, options.minSpan ?? 0);
  const rangeStart = toMs(range.start);
  const rangeEnd = toMs(range.end);
  if (rangeEnd <= rangeStart) return [];
  const total = rangeEnd - rangeStart;
  const visible = items
    .map((item) => {
      const start = toMs(item.start);
      const givenEnd = toMs(item.end);
      const end = Math.max(givenEnd, start);
      if (end < rangeStart || start > rangeEnd) return null;
      const left = ((Math.max(start, rangeStart) - rangeStart) / total) * 100;
      const right = ((Math.min(end, rangeEnd) - rangeStart) / total) * 100;
      return {
        item,
        pos: { left, width: Math.max(right - left, 0), clippedStart: start < rangeStart, clippedEnd: end > rangeEnd },
        start,
        givenEnd,
        end,
      };
    })
    .filter((entry): entry is NonNullable<typeof entry> => entry !== null);
  visible.sort((a, b) => a.start - b.start || a.givenEnd - b.givenEnd);
  // The packer wants unique ids and an end that is not before the start. The position in the
  // sorted list is the id, so a repeated or inverted span from a consumer cannot make it throw.
  // A bar cut off by the start of the range is drawn from there, so its minimum counts from there.
  const packed = packLanes(visible.map(({ start, end }, index) => ({ id: String(index), start, end: Math.max(end, Math.max(start, rangeStart) + minSpan) })), Infinity, { order: 'given' });
  // Sharing time is read from the spans as given, not from the minimum width they are packed at.
  const shares = flag ? sharedTimeFlags(visible) : [];
  return visible.map(({ item, pos }, index) => ({ item, ...pos, row: packed.lanes[String(index)]!.lane ?? 0, conflict: flag && shares[index]! }));
}

/** Rounds a millisecond offset to the nearest step. */
export const snapToStep = (ms: number, step: number): number => Math.round(ms / step) * step;

/** A span moved (both ends) or resized (end only) by `delta` ms, as ISO strings; never shorter than one step. */
export function shiftSpan(span: { start: string; end: string }, delta: number, mode: 'move' | 'resize', step: number): { start: string; end: string } {
  const s = toMs(span.start);
  const e = toMs(span.end);
  if (mode === 'move') return { start: new Date(s + delta).toISOString(), end: new Date(e + delta).toISOString() };
  return { start: new Date(s).toISOString(), end: new Date(Math.max(e + delta, s + step)).toISOString() };
}

/** Converts a horizontal pointer distance on a track of `trackWidth` px to snapped milliseconds. */
export function pixelsToMs(px: number, trackWidth: number, range: TimelineRange, step: number): number {
  if (trackWidth <= 0) return 0;
  return snapToStep((px / trackWidth) * (toMs(range.end) - toMs(range.start)), step);
}

const MINUTE = 60_000;
/** The sizes clock changes come in, in minutes: a wall-clock time that occurs twice does so this much apart. */
const REPEAT_SHIFTS = [30, 60, 90, 120];
const longDays = new Map<string, boolean>();
const LONG_DAY_CACHE_LIMIT = 512;

/** A day can hold a wall-clock time twice only when it is longer than a day beside it (the clocks went back in it). */
function mayRepeat(date: string, timeZone: string): boolean {
  const key = `${timeZone} ${date}`;
  let long = longDays.get(key);
  if (long === undefined) {
    const length = (day: string) => { const bounds = zonedDayBounds(day, timeZone); return bounds.end.getTime() - bounds.start.getTime(); };
    long = length(date) > Math.min(length(addCalendarDays(date, -1)), length(addCalendarDays(date, 1)));
    if (longDays.size >= LONG_DAY_CACHE_LIMIT) longDays.delete(longDays.keys().next().value!);
    longDays.set(key, long);
  }
  return long;
}

/**
 * The UTC offset (`'+02:00'`) of an instant whose wall-clock time occurs twice that day in
 * `timeZone` (the clocks went back), else `null`. Such a time is not a time until it says which
 * of the two it is. It holds for a repeat at the end of a day and for one of half an hour too.
 */
export function timelineRepeatedHourOffset(instant: string | number, timeZone: string): string | null {
  const at = toMs(instant);
  if (!mayRepeat(zonedDateKey(new Date(at), timeZone), timeZone)) return null;
  const wall = (ms: number) => `${zonedDateKey(new Date(ms), timeZone)}T${zonedTimeOfDay(ms, timeZone)}`;
  const here = wall(at);
  if (!REPEAT_SHIFTS.some((minutes) => wall(at + minutes * MINUTE) === here || wall(at - minutes * MINUTE) === here)) return null;
  // The offset is the wall-clock time read as UTC, less the instant, to the minute.
  const offset = Math.round((Date.parse(`${here}:00Z`) - Math.floor(at / MINUTE) * MINUTE) / MINUTE);
  const size = Math.abs(offset);
  return `${offset < 0 ? '-' : '+'}${String(Math.floor(size / 60)).padStart(2, '0')}:${String(size % 60).padStart(2, '0')}`;
}

/**
 * A move step as `proposeMove` takes it: a whole number of `DAY`s is that many calendar days
 * (the wall-clock time is kept, whatever the length of the days in between); anything else is
 * real minutes.
 */
export function timelineStepDelta(step: number): { days: number; minutes: number } {
  if (step !== 0 && step % DAY === 0) return { days: step / DAY, minutes: 0 };
  return { days: 0, minutes: step / 60_000 };
}
