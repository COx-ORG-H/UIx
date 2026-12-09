"use client";

import type { ReactElement, ReactNode } from 'react';
import { cx } from '../cx.js';
import { fillLabel } from '../fill-label.js';
import { useEmojiRenderer } from './EmojiGlyph.js';
import { Tooltip } from './Tooltip.js';

export interface ReactionSummary {
  /** Unicode emoji. */
  emoji: string;
  count: number;
  /** Whether the current user is among the reactors (chip shows pressed). */
  reactedByMe: boolean;
  /** Display names of the reactors, in the order to show them. */
  names: ReadonlyArray<string>;
}

export interface ReactionBarLabels {
  /** Accessible name of the reaction group. */
  group: string;
  /** Add-reaction button. */
  addReaction: string;
  /** Chip name and tooltip. Placeholders: `{names}`, `{emoji}`, `{count}`. */
  reactedWith: string;
  /** Used when no names are known. Placeholders: `{count}`, `{emoji}`. */
  reactedCount: string;
  /** Appended to a truncated name list. Placeholder: `{count}`. */
  others: string;
}

export const DEFAULT_REACTION_BAR_LABELS: ReactionBarLabels = {
  group: 'Reactions',
  addReaction: 'Add reaction',
  reactedWith: '{names} reacted with {emoji}',
  reactedCount: '{count} reacted with {emoji}',
  others: 'and {count} more',
};

export interface ReactionPillsProps {
  reactions: ReadonlyArray<ReactionSummary>;
  /** Called with the emoji of a clicked chip. Omit for display-only pills. */
  onToggle?: (emoji: string) => void;
  /** Chips stay visible but cannot be used. */
  disabled?: boolean;
  labels?: Partial<ReactionBarLabels>;
  /** Same-origin folder of fallback emoji PNGs, as on EmojiPicker. Unset = native emoji only. */
  emojiImageBaseUrl?: string;
  /** Names listed before "and N more". Default 10. */
  maxNames?: number;
  className?: string;
  /** Trailing content inside the reaction group (e.g. an add-reaction trigger). */
  children?: ReactNode;
}

/**
 * Zero-data reaction pills over `.uix-reactions`: renders existing emoji reaction chips
 * without importing `EmojiPicker` or `emojibase-data`. Pair with `ReactionBar` when an
 * add-reaction picker is also needed.
 */
export function ReactionPills({
  reactions, onToggle, disabled = false, labels: labelOverrides,
  maxNames = 10, className, emojiImageBaseUrl, children,
}: ReactionPillsProps): ReactElement {
  const renderEmoji = useEmojiRenderer(emojiImageBaseUrl);
  const labels = { ...DEFAULT_REACTION_BAR_LABELS, ...labelOverrides };

  const describe = (reaction: ReactionSummary): string => {
    if (reaction.names.length === 0) {
      return fillLabel(labels.reactedCount, { count: reaction.count, emoji: reaction.emoji });
    }
    const shown = reaction.names.slice(0, maxNames).join(', ');
    const hidden = Math.max(reaction.count, reaction.names.length) - Math.min(reaction.names.length, maxNames);
    const names = hidden > 0 ? `${shown} ${fillLabel(labels.others, { count: hidden })}` : shown;
    return fillLabel(labels.reactedWith, { names, emoji: reaction.emoji, count: reaction.count });
  };

  return (
    <div className={cx('uix-reactions', className)} role="group" aria-label={labels.group}>
      {reactions.filter((r) => r.count > 0).map((reaction) => {
        const text = describe(reaction);
        return (
          <Tooltip key={reaction.emoji} label={text}>
            <button
              type="button"
              className="uix-reaction"
              aria-pressed={reaction.reactedByMe}
              aria-label={text}
              data-mine={reaction.reactedByMe || undefined}
              disabled={disabled || !onToggle}
              onClick={onToggle ? () => onToggle(reaction.emoji) : undefined}
            >
              <span aria-hidden="true">{renderEmoji(reaction.emoji)}</span>
              <span className="uix-reaction__count" aria-hidden="true">{reaction.count}</span>
            </button>
          </Tooltip>
        );
      })}
      {children}
    </div>
  );
}
