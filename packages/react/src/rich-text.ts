// @tensor_1/react/rich-text — markdown rich-text editor on Tiptap v3 (RTE-01).
// Requires the optional peers listed in package.json (`@tiptap/*`, `marked`);
// `@tiptap/extension-emoji` and `emojibase-data` are loaded dynamically on demand.
// The root entry never imports them.
export { RichTextEditor } from './components/RichTextEditor.js';
export { RichTextEditorFallback, DEFAULT_RICH_TEXT_LABELS } from './components/RichTextEditorFallback.js';
export type {
  RichTextEditorProps,
  RichTextLabels,
  RichTextFeatures,
  RichTextHeadingLevel,
} from './components/RichTextEditorFallback.js';
export { roundTripMarkdown } from './rich-text/round-trip.js';
export type { RoundTripOptions } from './rich-text/round-trip.js';
export type { EmojiLocale } from './emoji-model.js';
export type { EmojiPickerLabels } from './components/EmojiPicker.js';
export { emojiImageFileName } from './emoji-image.js';
export type { MentionCandidate } from './rich-text/mention.js';
export { findMentions, formatMention, readMention, isMentionId, MENTION_SCHEME } from './markdown-model.js';
