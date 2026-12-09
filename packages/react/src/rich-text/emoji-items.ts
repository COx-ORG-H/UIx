import { emojis } from '@tiptap/extension-emoji';
import type { EmojiItem } from '@tiptap/extension-emoji';

export interface OfflineEmojiItem {
  name: string;
  emoji?: string;
  shortcodes: string[];
  tags: string[];
}

/**
 * The emoji list the editor loads lazily for `:shortcode` suggestions (RTE-01, on-prem).
 *
 * Upstream's default list carries a `fallbackImage` on a public CDN for nearly every
 * entry, and its GitHub list adds image-only custom emoji. Either would make a browser
 * request third-party images for emoji the device cannot draw. This list keeps only
 * Unicode emoji and drops every image URL, so the editor never builds a remote URL.
 * Same-origin fallback images are opt-in through `emojiImageBaseUrl`.
 */
export const OFFLINE_EMOJI_ITEMS: ReadonlyArray<EmojiItem> = Object.freeze(
  emojis
    .filter((item) => typeof item.emoji === 'string' && item.emoji !== '')
    .map(({ fallbackImage: _remote, ...item }) => item as EmojiItem)
    .filter((item) => !/https?:|\/\//i.test(JSON.stringify(item))),
);

export function findOfflineEmojiShortcode(name: string): OfflineEmojiItem | undefined {
  return OFFLINE_EMOJI_ITEMS.find((item) => item.emoji && (item.name === name || item.shortcodes.includes(name)));
}

/** `:query` → up to `limit` emoji whose shortcodes or tags start with the query. */
export function suggestOfflineEmoji(query: string, limit = 8): OfflineEmojiItem[] {
  const q = query.toLowerCase();
  if (q.length < 2) return [];
  const starts: OfflineEmojiItem[] = [];
  const tagged: OfflineEmojiItem[] = [];
  for (const item of OFFLINE_EMOJI_ITEMS) {
    if (!item.emoji) continue;
    if (item.shortcodes.some((s) => s.startsWith(q))) starts.push(item);
    else if (item.tags.some((t) => t.startsWith(q))) tagged.push(item);
    if (starts.length >= limit) break;
  }
  return [...starts, ...tagged].slice(0, limit);
}
