/* Emoji data model for EmojiPicker and the editor's emoji button (RTE-01).
 * Framework-free. The emojibase datasets (~600 KB per locale) are only fetched through
 * `loadEmojiData`, i.e. when a picker first opens; nothing here imports them statically. */
import { foldContext, foldKeys } from './locale-text.js';
import type { FoldContext } from './locale-text.js';

export type EmojiLocale = 'en' | 'de';

export interface EmojiEntry {
  /** The Unicode emoji — the only form ever stored. */
  emoji: string;
  /** Localized name ("thumbs up" / "Daumen hoch"). */
  name: string;
  /** Localized search terms. */
  tags: ReadonlyArray<string>;
  /** Index into `EmojiData.groups`. */
  group: number;
}

export interface EmojiGroup {
  key: string;
  /** Localized category name. */
  name: string;
}

export interface EmojiData {
  locale: EmojiLocale;
  groups: ReadonlyArray<EmojiGroup>;
  emojis: ReadonlyArray<EmojiEntry>;
  /** Localized names by emoji, for aria-labels of quick picks and recents. */
  names: ReadonlyMap<string, string>;
}

export type EmojiDataLoader = (locale: EmojiLocale) => Promise<EmojiData>;

/** Shape of `emojibase-data/<locale>/compact.json` entries (the fields we read). */
export interface CompactEmoji {
  unicode: string;
  label: string;
  group?: number;
  order?: number;
  tags?: string[];
}

/** Shape of `emojibase-data/<locale>/messages.json` (the fields we read). */
export interface EmojiMessages {
  groups: ReadonlyArray<{ key: string; message: string; order: number }>;
}

/** emojibase group 2 holds skin-tone and hair components, not pickable emoji. */
const COMPONENT_GROUP_KEY = 'component';

const capitalize = (s: string): string => (s ? s[0]!.toLocaleUpperCase() + s.slice(1) : s);

/** Build picker data from the emojibase JSON of one locale. */
export function buildEmojiData(locale: EmojiLocale, compact: ReadonlyArray<CompactEmoji>, messages: EmojiMessages): EmojiData {
  const sourceGroups = [...messages.groups].sort((a, b) => a.order - b.order);
  const groups: EmojiGroup[] = [];
  const groupIndex = new Map<number, number>();
  for (const g of sourceGroups) {
    if (g.key === COMPONENT_GROUP_KEY) continue;
    groupIndex.set(g.order, groups.length);
    groups.push({ key: g.key, name: capitalize(g.message) });
  }
  const emojis: EmojiEntry[] = [];
  const names = new Map<string, string>();
  const sorted = [...compact].sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
  for (const item of sorted) {
    if (item.group === undefined) continue;
    const group = groupIndex.get(item.group);
    if (group === undefined) continue;
    const entry = { emoji: item.unicode, name: item.label, tags: item.tags ?? [], group };
    emojis.push(entry);
    names.set(item.unicode, item.label);
    // Quick picks are often written without the emoji presentation selector.
    names.set(item.unicode.replace(/️/g, ''), item.label);
  }
  const result: EmojiData = { locale, groups, emojis, names };
  indexEmojiData(result);
  return result;
}

interface IndexedEmoji {
  entry: EmojiEntry;
  names: ReadonlyArray<string>;
  words: ReadonlyArray<string>;
}

interface EmojiIndex {
  context: FoldContext;
  entries: ReadonlyArray<IndexedEmoji>;
  byGroup: ReadonlyArray<ReadonlyArray<string>>;
}

const indexCache = new WeakMap<EmojiData, EmojiIndex>();

function indexEmojiData(data: EmojiData): EmojiIndex {
  let cached = indexCache.get(data);
  if (cached) return cached;
  const context = foldContext(data.locale);
  const byGroup: string[][] = data.groups.map(() => []);
  const entries: IndexedEmoji[] = data.emojis.map((entry) => {
    byGroup[entry.group]?.push(entry.emoji);
    const names = foldKeys(entry.name, context);
    const words: string[] = [];
    for (const name of names) {
      for (const word of name.split(/[\s:,-]+/)) {
        if (word) words.push(word);
      }
    }
    for (const tag of entry.tags) {
      for (const foldedTag of foldKeys(tag, context)) {
        if (foldedTag) words.push(foldedTag);
      }
    }
    return { entry, names, words };
  });
  cached = { context, entries, byGroup };
  indexCache.set(data, cached);
  return cached;
}

/** @internal Pre-grouped emoji strings per category index in `data.groups`. */
export function emojiGroupsOf(data: EmojiData): ReadonlyArray<ReadonlyArray<string>> {
  return indexEmojiData(data).byGroup;
}

const cache = new Map<EmojiLocale, Promise<EmojiData>>();

/**
 * Default loader: dynamic imports of the emojibase JSON, one chunk per locale, cached.
 * Requires the optional peer `emojibase-data`.
 */
export const loadEmojiData: EmojiDataLoader = (locale) => {
  let pending = cache.get(locale);
  if (!pending) {
    const files =
      locale === 'de'
        ? Promise.all([import('emojibase-data/de/compact.json'), import('emojibase-data/de/messages.json')])
        : Promise.all([import('emojibase-data/en/compact.json'), import('emojibase-data/en/messages.json')]);
    pending = files.then(([compact, messages]) =>
      buildEmojiData(
        locale,
        ((compact as { default?: unknown }).default ?? compact) as CompactEmoji[],
        ((messages as { default?: unknown }).default ?? messages) as EmojiMessages,
      ),
    );
    pending.catch(() => cache.delete(locale));
    cache.set(locale, pending);
  }
  return pending;
};

/**
 * Search by name and tags. Word-prefix matches rank before substring matches;
 * dataset order breaks ties. Case and diacritics are folded like every kit search (`foldForSearch`),
 * so "uberr" and "ueberr" find "Überraschung" and "strasse" finds "Straße".
 */
export function searchEmoji(data: EmojiData, query: string, limit = 64): EmojiEntry[] {
  const { context, entries } = indexEmojiData(data);
  const queries = foldKeys(query.trim(), context).filter(Boolean);
  if (queries.length === 0) return [];
  const prefix: EmojiEntry[] = [];
  const contains: EmojiEntry[] = [];
  for (const item of entries) {
    if (
      item.names.some((name) => queries.some((q) => name.startsWith(q))) ||
      item.words.some((word) => queries.some((q) => word.startsWith(q)))
    ) {
      prefix.push(item.entry);
    } else if (item.names.some((name) => queries.some((q) => name.includes(q)))) {
      contains.push(item.entry);
    }
    if (prefix.length >= limit) break;
  }
  return [...prefix, ...contains].slice(0, limit);
}

export const DEFAULT_RECENT_KEY = 'uix-emoji-recent';
const RECENT_MAX = 16;
const RECENT_MAX_LENGTH = 32;

const isValidRecent = (value: unknown): value is string =>
  typeof value === 'string' && value.length > 0 && value.length <= RECENT_MAX_LENGTH && value.trim() !== '';

/** Recently used emoji from localStorage; empty when storage is unavailable. */
export function readRecentEmoji(key: string = DEFAULT_RECENT_KEY): string[] {
  try {
    const raw = globalThis.localStorage?.getItem(key);
    const list: unknown = raw ? JSON.parse(raw) : [];
    if (!Array.isArray(list)) return [];
    const seen = new Set<string>();
    const out: string[] = [];
    for (const item of list) {
      if (!isValidRecent(item) || seen.has(item)) continue;
      seen.add(item);
      out.push(item);
      if (out.length >= RECENT_MAX) break;
    }
    return out;
  } catch {
    return [];
  }
}

/** Move `emoji` to the front of the recent list and persist it (best effort). */
export function pushRecentEmoji(emoji: string, key: string = DEFAULT_RECENT_KEY): string[] {
  const existing = readRecentEmoji(key);
  if (!isValidRecent(emoji)) return existing;
  const next = [emoji, ...existing.filter((e) => e !== emoji)].slice(0, RECENT_MAX);
  try {
    globalThis.localStorage?.setItem(key, JSON.stringify(next));
  } catch {
    /* private mode or quota: recents are a convenience */
  }
  return next;
}

/**
 * Next focus index in a grid of `count` cells with `columns` columns, for arrow keys,
 * Home and End. Returns `null` for other keys.
 */
export function emojiGridMove(index: number, key: string, count: number, columns: number): number | null {
  if (count === 0) return null;
  switch (key) {
    case 'ArrowRight': return Math.min(index + 1, count - 1);
    case 'ArrowLeft': return Math.max(index - 1, 0);
    case 'ArrowDown': return Math.min(index + columns, count - 1);
    case 'ArrowUp': return index - columns < 0 ? null : index - columns;
    case 'Home': return 0;
    case 'End': return count - 1;
    default: return null;
  }
}

/** Fill `{name}` placeholders in a label template. */
export function formatLabel(template: string, values: Readonly<Record<string, string | number>>): string {
  return template.replace(/\{(\w+)\}/g, (match, name: string) =>
    Object.prototype.hasOwnProperty.call(values, name) ? String(values[name]) : match,
  );
}
