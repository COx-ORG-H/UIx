import type { ReactNode, HTMLAttributes } from 'react';
import { cx } from '../cx.js';
import { toneIcon } from './tone-icon.js';

export interface ProseProps extends HTMLAttributes<HTMLDivElement> {
  children?: ReactNode;
}

/**
 * Long-form content container over `.uix-prose` (KB articles, descriptions,
 * release notes). Apply to a block of rendered HTML/markdown.
 */
export function Prose({ children, className, ...props }: ProseProps) {
  return (
    <div className={cx('uix-prose', className)} {...props}>
      {children}
    </div>
  );
}

export type NoteTone = 'neutral' | 'info' | 'success' | 'warning' | 'danger';

export interface NoteProps extends HTMLAttributes<HTMLDivElement> {
  /**
   * `'neutral'` and `undefined` are both the default look. `undefined` is spelled out in the type
   * so `tone={maybeTone}` also compiles under `exactOptionalPropertyTypes` (HAR-1614).
   */
  tone?: NoteTone | undefined;
  /** Default: the tone's own icon (none for `neutral`); `null` leaves it out. */
  icon?: ReactNode;
  children?: ReactNode;
}

/** Callout / note box over `.uix-note`. */
export function Note({ tone, icon, children, className, ...props }: NoteProps) {
  const mark = toneIcon(tone, icon);
  return (
    <div className={cx('uix-note', tone && tone !== 'neutral' && `uix-note--${tone}`, className)} {...props}>
      {mark != null && <div className="uix-note__icon">{mark}</div>}
      <div className="uix-note__body">{children}</div>
    </div>
  );
}
