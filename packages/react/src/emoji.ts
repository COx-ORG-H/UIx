// @tensor_1/react/emoji — ReactionPills, ReactionBar and EmojiPicker (RTE-01).
// ReactionPills renders existing pills with zero emoji dataset; ReactionBar
// dynamically imports EmojiPicker (and emojibase-data) only when opened.
export { EmojiPicker, DEFAULT_EMOJI_PICKER_LABELS, EMOJI_GRID_COLUMNS } from './components/EmojiPicker.js';
export type { EmojiPickerProps, EmojiPickerLabels } from './components/EmojiPicker.js';
export type { Placement, Side, Align } from './overlay-position.js';
export { ReactionPills, DEFAULT_REACTION_BAR_LABELS } from './components/ReactionPills.js';
export type { ReactionPillsProps, ReactionBarLabels, ReactionSummary } from './components/ReactionPills.js';
export { ReactionBar, DEFAULT_QUICK_REACTIONS } from './components/ReactionBar.js';
export type { ReactionBarProps } from './components/ReactionBar.js';
export { buildEmojiData, loadEmojiData, searchEmoji } from './emoji-model.js';
export { canRenderEmoji, emojiImageFileName, normalizeEmojiImageBaseUrl } from './emoji-image.js';
export type {
  EmojiData, EmojiDataLoader, EmojiEntry, EmojiGroup, EmojiLocale, CompactEmoji, EmojiMessages,
} from './emoji-model.js';
