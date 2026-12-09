"use client";

import type { ReactElement } from 'react';
import type { EmojiDataLoader, EmojiLocale } from '../emoji-model.js';
import { EditorIcon } from './EditorIcons.js';
import type { EmojiPickerLabels } from './EmojiPicker.js';
import { LazyEmojiPicker } from './LazyEmojiPicker.js';
import { DEFAULT_REACTION_BAR_LABELS, ReactionPills } from './ReactionPills.js';
import type { ReactionBarLabels, ReactionSummary } from './ReactionPills.js';

export { DEFAULT_REACTION_BAR_LABELS };
export type { ReactionBarLabels, ReactionSummary };

export const DEFAULT_QUICK_REACTIONS: ReadonlyArray<string> = ['👍', '✅', '👀', '🎉', '❤️'];

export interface ReactionBarProps {
  reactions: ReadonlyArray<ReactionSummary>;
  /** Called with the emoji of a clicked chip, or of an emoji picked that the user has not reacted with yet. */
  onToggle: (emoji: string) => void;
  /** Chips and the add button stay visible but cannot be used. */
  disabled?: boolean;
  /** Emoji offered first in the add-reaction picker. */
  quickPicks?: ReadonlyArray<string>;
  labels?: Partial<ReactionBarLabels>;
  /** Labels of the add-reaction picker. */
  pickerLabels?: Partial<EmojiPickerLabels>;
  /** Language of emoji names in the picker. Default `'en'`. */
  locale?: EmojiLocale;
  loadData?: EmojiDataLoader;
  /** Same-origin folder of fallback emoji PNGs, as on EmojiPicker. Unset = native emoji only. */
  emojiImageBaseUrl?: string;
  /** Names listed before "and N more". Default 10. */
  maxNames?: number;
  className?: string;
}

/**
 * Emoji reactions over `.uix-reactions`: renders existing reaction pills with zero
 * emoji dataset overhead and dynamically imports `EmojiPicker` + `emojibase-data`
 * only when the user opens the add-reaction picker. Informational only — the bar
 * carries no approval semantics.
 */
export function ReactionBar({
  reactions, onToggle, disabled = false, quickPicks = DEFAULT_QUICK_REACTIONS, labels: labelOverrides,
  pickerLabels, locale, loadData, maxNames = 10, className, emojiImageBaseUrl,
}: ReactionBarProps): ReactElement {
  const labels = { ...DEFAULT_REACTION_BAR_LABELS, ...labelOverrides };

  return (
    <ReactionPills
      reactions={reactions}
      onToggle={onToggle}
      disabled={disabled}
      labels={labelOverrides}
      maxNames={maxNames}
      className={className}
      emojiImageBaseUrl={emojiImageBaseUrl}
    >
      <LazyEmojiPicker
        quickPicks={quickPicks}
        labels={pickerLabels}
        locale={locale}
        loadData={loadData}
        emojiImageBaseUrl={emojiImageBaseUrl}
        onSelect={(emoji) => {
          if (!reactions.some((r) => r.emoji === emoji && r.reactedByMe)) onToggle(emoji);
        }}
        trigger={
          <button type="button" className="uix-reaction-add" aria-label={labels.addReaction} title={labels.addReaction} disabled={disabled}>
            <EditorIcon name="addReaction" />
          </button>
        }
      />
    </ReactionPills>
  );
}
