/**
 * uix table engine — framework-agnostic, dependency-free logic for data grids.
 *
 * Pure functions only (no DOM, no React), so the same core drives the React
 * wrappers, the vanilla styleguide, and any consumer. Everything here is
 * deterministic and unit-tested (see table-engine.test.mjs). The React layer
 * (useTable / Table subcomponents) composes these; products may also call them
 * directly. Presentation stays in table.css via the --uix-* contract.
 *
 * Text follows a locale (roadmap #15): sorts collate with `compareFor(locale)` (numbers by value,
 * Croatian č after c), search and text filters fold with `foldForSearch` ("djordje" finds
 * "Đorđe"). Without a locale, plain ASCII behaves exactly as before.
 */
import { compareFor, foldContext, foldVariants, foldKeys, textMatcher } from './locale-text.js';

/** The direction of one sort key. */
export type SortDir = 'ascending' | 'descending';
export interface SortKey {
  /** row field to sort on */
  field: string;
  dir: SortDir;
}

export type Primitive = string | number | boolean | null | undefined;
export type Row = Record<string, unknown>;

/* ── sorting ─────────────────────────────────────────────────────────────────── */

const isEmptyValue = (v: unknown): boolean => v == null || (typeof v === 'number' && Number.isNaN(v));

// Constructing collation options inside String#localeCompare is disproportionately
// expensive in a hot sort comparator. `compareFor` caches one numeric, case-insensitive
// collator per locale and reuses its locale state across every table.
function compare(a: unknown, b: unknown, text: (a: string, b: string) => number): number {
  const aEmpty = isEmptyValue(a);
  const bEmpty = isEmptyValue(b);
  if (aEmpty && bEmpty) return 0;
  if (aEmpty) return -1;
  if (bEmpty) return 1;
  if (typeof a === 'number' && typeof b === 'number') return a === b ? 0 : a < b ? -1 : 1;
  const sa = typeof a === 'string' ? a : String(a);
  const sb = typeof b === 'string' ? b : String(b);
  return sa === sb ? 0 : text(sa, sb);
}

/**
 * Stable multi-column sort. `keys` are applied in priority order (first is
 * primary). Returns a new array; the input is not mutated. Text collates in
 * `locale` with numbers by value (`compareFor`); without it, the runtime's.
 */
export function multiSort<T extends Row>(rows: readonly T[], keys: readonly SortKey[], locale?: string | readonly string[]): T[] {
  const n = rows.length;
  if (!keys.length || n < 2) return rows.slice();
  const text = compareFor(locale);
  const order = new Array<number>(n);
  for (let i = 0; i < n; i += 1) order[i] = i;

  if (keys.length === 1) {
    const field = keys[0]!.field;
    const sign = keys[0]!.dir === 'ascending' ? 1 : -1;
    const vals = new Array<number | string | null>(n);
    let allNumbers = true;
    let allStrings = true;
    const uniqueCap = Math.min(4096, Math.floor(n / 2));
    let uniqueSet: Set<string> | null = n >= 64 ? new Set<string>() : null;

    for (let i = 0; i < n; i += 1) {
      const raw = rows[i]![field];
      if (isEmptyValue(raw)) {
        vals[i] = null;
      } else if (typeof raw === 'number') {
        vals[i] = raw;
        allStrings = false;
        uniqueSet = null;
      } else {
        const s = typeof raw === 'string' ? raw : String(raw);
        vals[i] = s;
        allNumbers = false;
        if (uniqueSet) {
          uniqueSet.add(s);
          if (uniqueSet.size > uniqueCap) uniqueSet = null;
        }
      }
    }

    if (allNumbers) {
      order.sort((ia, ib) => {
        const a = vals[ia] as number | null;
        const b = vals[ib] as number | null;
        if (a === b) return 0;
        if (a === null) return -sign;
        if (b === null) return sign;
        return (a < b ? -1 : 1) * sign;
      });
    } else if (allStrings && uniqueSet && uniqueSet.size > 0) {
      // Rank unique strings once with the locale collator (assigning equal ranks to
      // collator-equal ties to preserve stability) so the main sort compares integers.
      const unique = Array.from(uniqueSet).sort(text);
      const ranks = new Map<string, number>();
      let rank = 0;
      ranks.set(unique[0]!, 0);
      for (let i = 1; i < unique.length; i += 1) {
        if (text(unique[i - 1]!, unique[i]!) !== 0) rank += 1;
        ranks.set(unique[i]!, rank);
      }
      const rowRanks = new Int32Array(n);
      for (let i = 0; i < n; i += 1) {
        const v = vals[i] as string | null;
        rowRanks[i] = v === null ? -1 : ranks.get(v)!;
      }
      order.sort((ia, ib) => {
        const d = rowRanks[ia]! - rowRanks[ib]!;
        return d === 0 ? 0 : d * sign;
      });
    } else if (allStrings) {
      order.sort((ia, ib) => {
        const a = vals[ia] as string | null;
        const b = vals[ib] as string | null;
        if (a === b) return 0;
        if (a === null) return -sign;
        if (b === null) return sign;
        return text(a, b) * sign;
      });
    } else {
      order.sort((ia, ib) => {
        const c = compare(vals[ia], vals[ib], text);
        return c === 0 ? 0 : c * sign;
      });
    }
  } else {
    const klen = keys.length;
    const dirs = new Int8Array(klen);
    const cols: (number | string | null)[][] = new Array(klen);
    const isNumCol = new Uint8Array(klen);
    const isStrCol = new Uint8Array(klen);
    for (let k = 0; k < klen; k += 1) {
      const key = keys[k]!;
      dirs[k] = key.dir === 'ascending' ? 1 : -1;
      const col = new Array<number | string | null>(n);
      let allNum = true;
      let allStr = true;
      for (let i = 0; i < n; i += 1) {
        const raw = rows[i]![key.field];
        if (isEmptyValue(raw)) {
          col[i] = null;
        } else if (typeof raw === 'number') {
          col[i] = raw;
          allStr = false;
        } else {
          col[i] = typeof raw === 'string' ? raw : String(raw);
          allNum = false;
        }
      }
      cols[k] = col;
      isNumCol[k] = allNum ? 1 : 0;
      isStrCol[k] = allStr ? 1 : 0;
    }
    order.sort((ia, ib) => {
      for (let k = 0; k < klen; k += 1) {
        const col = cols[k]!;
        const a = col[ia];
        const b = col[ib];
        if (a === b) continue;
        const sign = dirs[k]!;
        if (a === null) return -sign;
        if (b === null) return sign;
        let c: number;
        if (isNumCol[k]) {
          c = (a as number) < (b as number) ? -1 : 1;
        } else if (isStrCol[k]) {
          c = text(a as string, b as string);
        } else if (typeof a === 'number' && typeof b === 'number') {
          c = a < b ? -1 : 1;
        } else {
          const sa = typeof a === 'string' ? a : String(a);
          const sb = typeof b === 'string' ? b : String(b);
          c = sa === sb ? 0 : text(sa, sb);
        }
        if (c !== 0) return c * sign;
      }
      return 0;
    });
  }

  const out = new Array<T>(n);
  for (let i = 0; i < n; i += 1) out[i] = rows[order[i]!]!;
  return out;
}

/** Cycle a header's sort state: none → ascending → descending → none. */
export function nextSortDir(current: SortDir | 'none' | undefined): SortDir | 'none' {
  if (current === 'ascending') return 'descending';
  if (current === 'descending') return 'none';
  return 'ascending';
}

/**
 * Toggle a field within a multi-sort key list. Without shift, it replaces the
 * list with just this field (cycling its direction); with shift, a new field is
 * appended as the last key, an existing key turns in place (it keeps its priority,
 * as TanStack Table and TENSOR's DataTable do; 2.50, HAR-2623) and is removed when
 * it cycles back to none.
 */
export function toggleSort(keys: readonly SortKey[], field: string, additive = false): SortKey[] {
  const existing = keys.find((k) => k.field === field);
  const dir = nextSortDir(existing?.dir);
  if (!additive) return dir === 'none' ? [] : [{ field, dir }];
  if (dir === 'none') return keys.filter((k) => k.field !== field);
  if (!existing) return [...keys, { field, dir }];
  return keys.map((k) => (k.field === field ? { field, dir } : k));
}

/* ── typed filters ───────────────────────────────────────────────────────────── */

export type FilterKind = 'enum' | 'text' | 'number' | 'date' | 'boolean';
export type FilterOp =
  | 'isAnyOf' | 'isNoneOf'          // enum
  | 'contains' | 'equals' | 'startsWith' // text
  | 'eq' | 'lt' | 'gt' | 'between'  // number / date
  | 'is';                            // boolean
export interface ColumnFilter {
  field: string;
  kind: FilterKind;
  op: FilterOp;
  /** value(s): a scalar, an array (enum / between), or [min,max] for between */
  value: Primitive | Primitive[];
}

/**
 * An `enum` `FilterValue` (what `FilterEditor` and `DataWorkspace` filters hold) as the engine's
 * `ColumnFilter` for `field` (HAR-2631): `is-none-of` maps to `isNoneOf`, anything else to `isAnyOf`.
 */
export function enumColumnFilter(field: string, value: { kind: 'enum'; values: readonly string[]; operator?: 'is-any-of' | 'is-none-of' }): ColumnFilter {
  return { field, kind: 'enum', op: value.operator === 'is-none-of' ? 'isNoneOf' : 'isAnyOf', value: [...value.values] };
}

function asNum(v: unknown): number {
  if (v == null || typeof v === 'boolean') return NaN;
  if (typeof v === 'number') return v;
  if (typeof v === 'string' && v.trim() === '') return NaN;
  return Number(v);
}

/**
 * Coerce a Date | epoch-ms | ISO/date string to epoch milliseconds (NaN if
 * unparseable). Lets date filters compare by instant regardless of how the cell
 * or the filter value is represented — a plain `Number(isoString)` would be NaN.
 */
function asTime(v: unknown): number {
  if (v == null) return NaN;
  if (v instanceof Date) return v.getTime();
  if (typeof v === 'number') return v;
  const s = String(v).trim();
  if (s === '') return NaN;
  const parsed = Date.parse(s);
  return Number.isNaN(parsed) ? Number(s) : parsed; // fall back to a bare epoch-ms string
}

/**
 * Compile one filter into a row predicate once (pre-parsing date timestamps, numeric bounds,
 * enum Sets, and folded text matchers) so `applyFilters` does zero per-row parsing/allocation.
 */
function compileFilter(f: ColumnFilter, locale: string | undefined): (row: Row) => boolean {
  const field = f.field;
  if (f.kind === 'date') {
    switch (f.op) {
      case 'eq': {
        const target = asTime(f.value);
        return (row) => { const c = asTime(row[field]); return !Number.isNaN(c) && c === target; };
      }
      case 'lt': {
        const target = asTime(f.value);
        return (row) => { const c = asTime(row[field]); return !Number.isNaN(c) && c < target; };
      }
      case 'gt': {
        const target = asTime(f.value);
        return (row) => { const c = asTime(row[field]); return !Number.isNaN(c) && c > target; };
      }
      case 'between': {
        const arr = Array.isArray(f.value) ? f.value : [];
        const lo = asTime(arr[0]);
        const hi = asTime(arr[1]);
        return (row) => { const c = asTime(row[field]); return !Number.isNaN(c) && c >= lo && c <= hi; };
      }
      default:
        return (row) => !Number.isNaN(asTime(row[field]));
    }
  }
  switch (f.op) {
    case 'isAnyOf': {
      if (!Array.isArray(f.value)) return () => false;
      const set = new Set<unknown>(f.value);
      return (row) => set.has(row[field]);
    }
    case 'isNoneOf': {
      if (!Array.isArray(f.value)) return () => false;
      const set = new Set<unknown>(f.value);
      return (row) => !set.has(row[field]);
    }
    case 'contains':
    case 'startsWith': {
      const test = textMatcher(String(f.value ?? ''), foldContext(locale), f.op);
      return (row) => test(String(row[field] ?? ''));
    }
    case 'equals': {
      const target = String(f.value ?? '');
      return (row) => String(row[field] ?? '') === target;
    }
    case 'eq': {
      const target = asNum(f.value);
      return (row) => asNum(row[field]) === target;
    }
    case 'lt': {
      const target = asNum(f.value);
      return (row) => asNum(row[field]) < target;
    }
    case 'gt': {
      const target = asNum(f.value);
      return (row) => asNum(row[field]) > target;
    }
    case 'between': {
      const arr = Array.isArray(f.value) ? f.value : [];
      const lo = asNum(arr[0]);
      const hi = asNum(arr[1]);
      return (row) => { const n = asNum(row[field]); return n >= lo && n <= hi; };
    }
    case 'is': {
      const target = Boolean(f.value);
      return (row) => Boolean(row[field]) === target;
    }
    default:
      return () => true;
  }
}

/**
 * Does `row` satisfy `f`? `contains` and `startsWith` fold case and diacritics for `locale`
 * (see `foldForSearch`); `equals` stays exact.
 */
export function matchFilter(row: Row, f: ColumnFilter, locale?: string): boolean {
  return compileFilter(f, locale)(row);
}

/** Keep rows that satisfy EVERY active filter (AND across columns), text folded for `locale`. */
export function applyFilters<T extends Row>(rows: readonly T[], filters: readonly ColumnFilter[], locale?: string): T[] {
  if (!filters.length) return rows.slice();
  const compiled = filters.map((f) => compileFilter(f, locale));
  const flen = compiled.length;
  const out: T[] = [];
  outer: for (let i = 0; i < rows.length; i += 1) {
    const r = rows[i]!;
    for (let j = 0; j < flen; j += 1) {
      if (!compiled[j]!(r)) continue outer;
    }
    out.push(r);
  }
  return out;
}

/* ── full-text search + highlight ────────────────────────────────────────────── */

/**
 * Rows where any of `fields` (default: all values) contains `query`, folded for `locale` (see
 * `foldForSearch`): "djordje" finds "Đorđe", "cevapi" finds "Ćevapi", and with a Serbian locale
 * Latin finds Cyrillic.
 */
export function searchRows<T extends Row>(rows: readonly T[], query: string, fields?: readonly string[], locale?: string): T[] {
  const q = query.trim();
  if (!q) return rows.slice();
  const matches = textMatcher(q, foldContext(locale));
  const out: T[] = [];
  if (fields) {
    const flen = fields.length;
    for (let i = 0; i < rows.length; i += 1) {
      const r = rows[i]!;
      for (let j = 0; j < flen; j += 1) {
        const v = r[fields[j]!];
        if (v != null && matches(String(v))) { out.push(r); break; }
      }
    }
  } else {
    for (let i = 0; i < rows.length; i += 1) {
      const vals = Object.values(rows[i]!);
      for (let j = 0; j < vals.length; j += 1) {
        const v = vals[j];
        if (v != null && matches(String(v))) { out.push(rows[i]!); break; }
      }
    }
  }
  return out;
}

export interface Segment { text: string; match: boolean; }
/**
 * Split `text` into matched / unmatched segments for <mark> rendering: every occurrence of the
 * whole query, folded for `locale` like `searchRows` (case, diacritics, đ as "dj" or "d").
 */
export function highlightSegments(text: string, query: string, locale?: string): Segment[] {
  const q = query.trim();
  if (!q) return [{ text, match: false }];
  const context = foldContext(locale);
  const needles = foldKeys(q, context).filter(Boolean);
  for (const folded of foldVariants(text, context)) {
    for (const needle of needles) {
      const out: Segment[] = [];
      let i = 0; // in the original text
      let at = 0; // in the folded text
      for (;;) {
        const hit = folded.text.indexOf(needle, at);
        if (hit === -1) break;
        const start = folded.source[hit]!;
        const end = folded.sourceEnd[hit + needle.length - 1]!;
        if (start > i) out.push({ text: text.slice(i, start), match: false });
        if (end > Math.max(i, start)) out.push({ text: text.slice(Math.max(i, start), end), match: true });
        i = Math.max(i, end);
        at = hit + needle.length;
      }
      if (out.length) {
        if (i < text.length) out.push({ text: text.slice(i), match: false });
        return out;
      }
    }
  }
  return text ? [{ text, match: false }] : [];
}

/* ── saved views: serialize table state to / from a URL query string ─────────── */

export interface ViewState {
  sort?: SortKey[];
  filters?: ColumnFilter[];
  columns?: string[];   // visible columns, in order
  density?: 'compact' | 'standard' | 'comfortable';
  q?: string;           // search query
  /** Resized column widths in px, by column id (`DataWorkspace` `columnWidths`). */
  widths?: Record<string, number>;
}

/** A width a URL or saved view may hold: a positive finite number, as a whole px. */
const validWidth = (w: unknown): w is number => typeof w === 'number' && Number.isFinite(w) && w > 0;

/**
 * Filter serialization. Each filter is a `field~kind~op~value` token; tokens are
 * joined by ',' and array values by '|'. `kind` is carried explicitly (so it is
 * restored, not guessed) and each field/value is escaped so a literal ~ | , inside
 * it survives the round-trip. Array-vs-scalar is a property of the op, not of the
 * serialized text — so a single-value enum (`['open']`) no longer collapses to a
 * scalar the way a `join('|')`-with-no-separator round-trip did.
 */
const ARRAY_OPS: ReadonlySet<FilterOp> = new Set(['isAnyOf', 'isNoneOf', 'between']);

// encodeURIComponent escapes , and | but leaves ~ (our token delimiter) alone, so encode it by hand.
const escapePart = (s: string): string => encodeURIComponent(s).replace(/~/g, '%7E');
const unescapePart = (s: string): string => decodeURIComponent(s);
const scalarToStr = (v: Primitive): string => (v == null ? '' : String(v));

/** Restore a serialized scalar to its typed value, guided by the filter's kind. */
function parseScalar(s: string, kind: FilterKind): Primitive {
  switch (kind) {
    case 'number':  return Number(s);
    case 'boolean': return s === 'true';
    case 'date':    return /^-?\d+$/.test(s) ? Number(s) : s; // epoch-ms number, else the ISO/date string
    default:        return s;                                 // text, enum stay strings
  }
}

/** Infer a kind from a legacy (kind-less) token's op, so older saved-view links still restore. */
function kindFromOp(op: FilterOp): FilterKind {
  if (op === 'isAnyOf' || op === 'isNoneOf') return 'enum';
  if (op === 'is') return 'boolean';
  if (op === 'contains' || op === 'equals' || op === 'startsWith') return 'text';
  return 'number'; // eq / lt / gt / between — legacy date filters were already broken, treat as number
}

function serializeFilter(f: ColumnFilter): string {
  const value = Array.isArray(f.value)
    ? f.value.map((x) => escapePart(scalarToStr(x))).join('|')
    : escapePart(scalarToStr(f.value));
  return `${escapePart(f.field)}~${f.kind}~${f.op}~${value}`;
}

function parseFilter(tok: string): ColumnFilter | null {
  const parts = tok.split('~');
  let field: string, kind: FilterKind, op: FilterOp, raw: string;
  try {
    if (parts.length >= 4) {
      [field, kind, op, raw] = [unescapePart(parts[0]), parts[1] as FilterKind, parts[2] as FilterOp, parts[3] ?? ''];
    } else {
      // legacy `field~op~value` (no kind) — infer the kind so restored value types stay correct
      [field, op, raw] = [unescapePart(parts[0]), parts[1] as FilterOp, parts[2] ?? ''];
      kind = kindFromOp(op);
    }
    if (!field || !op) return null;
    const value: Primitive | Primitive[] = ARRAY_OPS.has(op)
      ? raw.split('|').filter((s) => s !== '').map((s) => parseScalar(unescapePart(s), kind))
      : parseScalar(unescapePart(raw), kind);
    return { field, kind, op, value };
  } catch {
    return null;
  }
}

/** Serialize a view to a compact, linkable query string (no leading '?'). */
export function serializeView(v: ViewState): string {
  const p = new URLSearchParams();
  if (v.sort?.length) p.set('sort', v.sort.map((s) => `${s.field}:${s.dir === 'descending' ? 'd' : 'a'}`).join(','));
  if (v.columns?.length) p.set('cols', v.columns.join(','));
  if (v.density && v.density !== 'standard') p.set('density', v.density);
  if (v.q) p.set('q', v.q);
  if (v.filters?.length) p.set('filter', v.filters.map(serializeFilter).join(','));
  // `id:px` pairs; the id is escaped so a literal , or : in it survives the round-trip
  const widths = Object.entries(v.widths ?? {}).filter(([id, w]) => id !== '' && validWidth(w));
  if (widths.length) p.set('widths', widths.map(([id, w]) => `${escapePart(id)}:${Math.round(w)}`).join(','));
  return p.toString();
}

/** Parse a query string (with or without leading '?') back into a ViewState. */
export function parseView(qs: string): ViewState {
  const p = new URLSearchParams(qs.replace(/^\?/, ''));
  const v: ViewState = {};
  const sort = p.get('sort');
  if (sort) v.sort = sort.split(',').filter(Boolean).map((tok) => {
    const [field, d] = tok.split(':');
    return { field, dir: d === 'd' ? 'descending' : 'ascending' } as SortKey;
  });
  const cols = p.get('cols');
  if (cols) v.columns = cols.split(',').filter(Boolean);
  const density = p.get('density');
  if (density === 'compact' || density === 'comfortable' || density === 'standard') v.density = density;
  const q = p.get('q');
  if (q) v.q = q;
  const filter = p.get('filter');
  if (filter) {
    v.filters = filter.split(',').filter(Boolean)
      .map(parseFilter)
      .filter((f): f is ColumnFilter => f !== null);
  }
  const widths = p.get('widths');
  if (widths) {
    const out: Record<string, number> = {};
    for (const tok of widths.split(',')) {
      const at = tok.lastIndexOf(':');
      if (at <= 0) continue;
      let id: string;
      try { id = unescapePart(tok.slice(0, at)); } catch { continue; } // a hand-edited link with a broken escape
      const w = Number(tok.slice(at + 1));
      if (id && validWidth(w)) out[id] = Math.round(w);
    }
    if (Object.keys(out).length) v.widths = out;
  }
  return v;
}

/* ── virtualization: which rows to render for a given scroll position ─────────── */

export interface VirtualWindow { start: number; end: number; padTop: number; padBottom: number; total: number; }
/**
 * Compute the visible row window for a fixed row height. Renders only
 * [start, end) plus `overscan` rows on each side; padTop/padBottom are spacer
 * heights (px) so the scrollbar stays correct. Below `threshold` rows, callers
 * should skip virtualization (render all) — see shouldVirtualize.
 *
 * `scrollTop` is clamped to what a list of `count` rows can scroll to. A scroll position left
 * over from a longer list (5,000 rows filtered down to 150 while scrolled far down) then gives
 * the last rows and a spacer no taller than the list, in the same pass — not an empty window
 * under a spacer taller than everything, which the browser only corrects scroll by scroll
 * (HAR-1616).
 */
export function virtualWindow(
  scrollTop: number, viewportH: number, rowH: number, count: number, overscan = 6,
): VirtualWindow {
  if (rowH <= 0 || count <= 0) return { start: 0, end: count, padTop: 0, padBottom: 0, total: 0 };
  const top = Math.max(0, Math.min(scrollTop, count * rowH - viewportH));
  const first = Math.max(0, Math.floor(top / rowH) - overscan);
  const visible = Math.ceil(viewportH / rowH) + overscan * 2;
  const end = Math.min(count, first + visible);
  return { start: first, end, padTop: first * rowH, padBottom: (count - end) * rowH, total: count * rowH };
}

/** `count > threshold`: a list of exactly `threshold` rows is still rendered whole. */
export function shouldVirtualize(count: number, threshold = 100): boolean {
  return count > threshold;
}

/* ── column resize + reorder helpers ─────────────────────────────────────────── */

/** Clamp a dragged column width to a sane minimum (and optional maximum). */
export function clampWidth(width: number, min = 64, max = Infinity): number {
  return Math.max(min, Math.min(max, Math.round(width)));
}

/**
 * The column-width scale in px, narrowest first: the `col-w-*` tiers (xs 92, sm 112, md 132,
 * lg 176, lg-plus 208, xl 240) and the title floor `col-title-min` (340) of
 * `tokens/base/size.json`. A coarse resize step (Shift + arrow, the width popover's − / +) moves a
 * column to the next stop on it, so resized columns keep landing on the widths the kit draws.
 */
export const COLUMN_WIDTH_SCALE: readonly number[] = [92, 112, 132, 176, 208, 240, 340];
/**
 * The wide column tiers in px (`--uix-col-w-2xl` / `-3xl`, `.uix-col--w-2xl` / `-3xl`; TENSOR
 * HAR-5577): a column's default for a name that must stay on one line. Not resize stops.
 */
export const COLUMN_WIDE_TIERS: Readonly<{ '2xl': number; '3xl': number }> = { '2xl': 320, '3xl': 400 };
/** The narrowest a resized column gets unless it names its own floor: the scale's first tier. */
export const COLUMN_WIDTH_MIN = 92;
/** The widest a resized column gets: about the width of a long description. */
export const COLUMN_WIDTH_MAX = 960;
/** A fine resize step (an arrow key on the grip): 8 px, the spacing grid. */
export const COLUMN_WIDTH_STEP = 8;
/** Past the scale's last stop (340), a coarse step is 64 px. */
const COARSE_BEYOND_SCALE = 64;

/** Resized column widths in px, by column id: what `ViewState.widths` and a saved view hold. */
export type ColumnWidths = Readonly<Record<string, number>>;

/** A column's resize bounds in px: its floor and its cap. */
export interface ColumnWidthBounds {
  /** Default `COLUMN_WIDTH_MIN`. */
  min?: number;
  /** Default `COLUMN_WIDTH_MAX`. */
  max?: number;
}

const boundsOf = (bounds: ColumnWidthBounds = {}) => {
  const min = Math.max(1, Math.round(bounds.min ?? COLUMN_WIDTH_MIN));
  return { min, max: Math.max(min, Math.round(bounds.max ?? COLUMN_WIDTH_MAX)) };
};

/**
 * One resize step from `width`: `direction` 1 widens, -1 narrows. A fine step is
 * `COLUMN_WIDTH_STEP` px; a coarse one goes to the next stop of `COLUMN_WIDTH_SCALE` (then every
 * 64 px past its last stop). The result is clamped to the bounds.
 */
export function stepColumnWidth(width: number, direction: 1 | -1, options: ColumnWidthBounds & { coarse?: boolean } = {}): number {
  const { min, max } = boundsOf(options);
  const from = clampWidth(width, min, max);
  if (!options.coarse) return clampWidth(from + direction * COLUMN_WIDTH_STEP, min, max);
  const last = COLUMN_WIDTH_SCALE[COLUMN_WIDTH_SCALE.length - 1];
  const stops = [...COLUMN_WIDTH_SCALE];
  for (let stop = last + COARSE_BEYOND_SCALE; stop < max; stop += COARSE_BEYOND_SCALE) stops.push(stop);
  stops.push(min, max);
  const inRange = [...new Set(stops)].filter((stop) => stop >= min && stop <= max).sort((a, b) => a - b);
  const next = direction > 0 ? inRange.find((stop) => stop > from) : [...inRange].reverse().find((stop) => stop < from);
  return next ?? from;
}

/**
 * The width a key gives a focused column-resize separator (the APG window splitter, vertical):
 * ← / → narrow and widen by a fine step, with Shift by a coarse one (`stepColumnWidth`); Alt + ← / →
 * does the same, as in grids that resize from the header; Home goes to the floor, End to the cap.
 * Right-to-left (`rtl`) mirrors the arrows. Any other key: `null`.
 */
export function columnWidthForKey(
  width: number,
  event: { key: string; shiftKey?: boolean },
  options: ColumnWidthBounds & { rtl?: boolean } = {},
): number | null {
  const { min, max } = boundsOf(options);
  const flip = options.rtl ? -1 : 1;
  switch (event.key) {
    case 'ArrowRight': return stepColumnWidth(width, (1 * flip) as 1 | -1, { min, max, coarse: event.shiftKey });
    case 'ArrowLeft': return stepColumnWidth(width, (-1 * flip) as 1 | -1, { min, max, coarse: event.shiftKey });
    case 'Home': return min;
    case 'End': return max;
    default: return null;
  }
}

/** The width that fits a column's widest content (header and cells, each with its padding), within the bounds. */
export function fitColumnWidth(contentWidths: readonly number[], bounds: ColumnWidthBounds = {}): number {
  const { min, max } = boundsOf(bounds);
  const widest = contentWidths.reduce((acc, w) => (Number.isFinite(w) && w > acc ? w : acc), 0);
  return clampWidth(Math.ceil(widest), min, max);
}

/** `widths` with column `id` set to `width`, or without it for `null` (back to its default). A new object. */
export function setColumnWidth(widths: ColumnWidths | undefined, id: string, width: number | null): Record<string, number> {
  const next: Record<string, number> = { ...widths };
  if (width == null || !Number.isFinite(width) || width <= 0) delete next[id];
  else next[id] = Math.round(width);
  return next;
}

/** Move an item from index `from` to index `to`, returning a new array. */
export function reorder<T>(arr: readonly T[], from: number, to: number): T[] {
  const next = arr.slice();
  if (from < 0 || from >= next.length || to < 0 || to >= next.length) return next;
  const [moved] = next.splice(from, 1);
  next.splice(to, 0, moved);
  return next;
}

/* ── selection helpers (page-scoped, with "select all matching") ─────────────── */

export function toggleId(set: ReadonlySet<string>, id: string): Set<string> {
  const next = new Set(set);
  next.has(id) ? next.delete(id) : next.add(id);
  return next;
}

export type SelectAllState = 'none' | 'some' | 'all';
export function selectAllState(selected: ReadonlySet<string>, pageIds: readonly string[]): SelectAllState {
  let on = 0;
  for (const id of pageIds) if (selected.has(id)) on += 1;
  if (on === 0) return 'none';
  return on === pageIds.length ? 'all' : 'some';
}

/** Toggle every id on the current page on/off based on the header checkbox. */
export function togglePage(selected: ReadonlySet<string>, pageIds: readonly string[]): Set<string> {
  const next = new Set(selected);
  const all = pageIds.every((id) => next.has(id));
  for (const id of pageIds) all ? next.delete(id) : next.add(id);
  return next;
}

/** Pinned rows (kept present regardless of filter/sort) hoisted above the rest. */
export function mergePinned<T extends Row>(all: readonly T[], visible: readonly T[], pinnedIds: ReadonlySet<string>, idField = 'id'): T[] {
  if (!pinnedIds.size) return visible.slice();
  const pinned = all.filter((r) => pinnedIds.has(String(r[idField])));
  const pinnedSet = new Set(pinned.map((r) => String(r[idField])));
  const rest = visible.filter((r) => !pinnedSet.has(String(r[idField])));
  return [...pinned, ...rest];
}
