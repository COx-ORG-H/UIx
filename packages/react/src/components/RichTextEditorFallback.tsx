"use client";

import { useCallback, useEffect, useId, useRef } from 'react';
import type { ReactElement, ReactNode } from 'react';
import { cx } from '../cx.js';
import { feedback } from '../feedback.js';
import { fillLabel } from '../fill-label.js';
import type { EmojiLocale } from '../emoji-model.js';
import type { MentionCandidate } from '../rich-text/mention.js';
import { Composer, ComposerBar } from './Composer.js';
import type { EmojiPickerLabels } from './EmojiPicker.js';
import { Textarea } from './Textarea.js';

export type RichTextFeatures = 'full' | 'comment' | 'template';
export type RichTextHeadingLevel = 1 | 2 | 3;

/** Every visible and accessible string of the editor. Placeholders are filled by the editor. */
export interface RichTextLabels {
  toolbar: string;
  heading1: string;
  heading2: string;
  heading3: string;
  bold: string;
  italic: string;
  strike: string;
  code: string;
  bulletList: string;
  orderedList: string;
  taskList: string;
  blockquote: string;
  codeBlock: string;
  horizontalRule: string;
  link: string;
  /** Label of the link address field. */
  linkUrl: string;
  linkApply: string;
  linkRemove: string;
  /** Shown when the link address is refused by `isSafeUrl`. */
  linkInvalid: string;
  table: string;
  tableAddRow: string;
  tableAddColumn: string;
  tableDeleteRow: string;
  tableDeleteColumn: string;
  tableDelete: string;
  image: string;
  imageUploading: string;
  imageFailed: string;
  /** Shown when an image is pasted or dropped where images are off (default for `imagesUnavailableReason`). */
  imagesUnsupported: string;
  emoji: string;
  /** Accessible name of the `:shortcode` suggestion list. */
  emojiSuggestions: string;
  /** Accessible name of the `@` people list. */
  mentionSuggestions: string;
  /** Shown while `onMentionSearch` has not answered. */
  mentionSearching: string;
  /** Shown when `onMentionSearch` found nobody. */
  mentionEmpty: string;
  /** Shown when `onMentionSearch` failed. */
  mentionFailed: string;
  undo: string;
  redo: string;
  /** Toggle to markdown source. */
  sourceMode: string;
  /** Toggle back to formatted editing. */
  richMode: string;
  /** Character counter. Placeholders: `{count}`, `{max}`. */
  characterCount: string;
}

export const DEFAULT_RICH_TEXT_LABELS: RichTextLabels = {
  toolbar: 'Formatting',
  heading1: 'Heading 1',
  heading2: 'Heading 2',
  heading3: 'Heading 3',
  bold: 'Bold',
  italic: 'Italic',
  strike: 'Strikethrough',
  code: 'Inline code',
  bulletList: 'Bulleted list',
  orderedList: 'Numbered list',
  taskList: 'Checklist',
  blockquote: 'Quote',
  codeBlock: 'Code block',
  horizontalRule: 'Divider',
  link: 'Link',
  linkUrl: 'Link address',
  linkApply: 'Apply',
  linkRemove: 'Remove link',
  linkInvalid: 'Use a web, mail or in-app address.',
  table: 'Table',
  tableAddRow: 'Add row',
  tableAddColumn: 'Add column',
  tableDeleteRow: 'Delete row',
  tableDeleteColumn: 'Delete column',
  tableDelete: 'Delete table',
  image: 'Image',
  imageUploading: 'Uploading image…',
  imageFailed: 'The image could not be added.',
  imagesUnsupported: "Images can't be added here.",
  emoji: 'Emoji',
  emojiSuggestions: 'Emoji suggestions',
  mentionSuggestions: 'People',
  mentionSearching: 'Searching…',
  mentionEmpty: 'No matching people',
  mentionFailed: 'People could not be loaded.',
  undo: 'Undo',
  redo: 'Redo',
  sourceMode: 'Show markdown',
  richMode: 'Show formatted',
  characterCount: '{count} of {max} characters',
};

export interface RichTextEditorProps {
  /** Markdown. */
  value: string;
  /**
   * Fired only for user edits — never on mount or when `value` changes from outside.
   * Pass the emitted markdown back as `value` in the same update (as React state does):
   * a different `value` is treated as an outside change and replaces the content.
   */
  onChange: (markdown: string) => void;
  /** Toolbar preset. Default `'full'`. */
  features?: RichTextFeatures;
  /** Heading levels the toolbar and input rules offer. Default `[1, 2, 3]`. */
  headingLevels?: ReadonlyArray<RichTextHeadingLevel>;
  /** Enables image paste/drop and the toolbar image button, in every preset. */
  onUploadImage?: (file: File) => Promise<{ src: string; alt: string }>;
  /**
   * Shown in the status line when an image is pasted or dropped while images are off (no
   * `onUploadImage`), e.g. "Attach files to the incident instead.". Nothing is inserted.
   * Default: the `imagesUnsupported` label.
   */
  imagesUnavailableReason?: string;
  /** Link policy. Default: http(s), mailto and same-app paths. */
  isSafeUrl?: (url: string) => boolean;
  /** Image policy: the URL to display, or `null` to show the image as a link chip. */
  resolveImageSrc?: (src: string) => string | null;
  /** Ctrl/Cmd+Enter. */
  onSubmitShortcut?: () => void;
  /** Emoji button and lazy `:shortcode` suggestions. Default `true`. */
  emoji?: boolean;
  /**
   * People for the `@` list: called with the text typed after `@` (possibly empty) and
   * answering the candidates to offer. The product owns the query and who may be
   * mentioned; UIx never fetches. A picked person is inserted as one token, stored as
   * `@[Name](mention:<id>)`. Without it, typing `@` does nothing special.
   */
  onMentionSearch?: (query: string) => Promise<ReadonlyArray<MentionCandidate>> | ReadonlyArray<MentionCandidate>;
  /**
   * Same-origin folder of fallback emoji PNGs for devices without a colour emoji font
   * (e.g. `/static/emoji`). Emoji the device cannot draw show as
   * `<img src="{base}/{codepoints}.png">`; see `emojiImageFileName`. Values with a scheme or
   * `//` are ignored. Unset = native emoji only; UIx ships no image set.
   */
  emojiImageBaseUrl?: string;
  /** Shows a character counter (markdown characters); over the limit sets `aria-invalid`. */
  maxLength?: number;
  placeholder?: string;
  disabled?: boolean;
  readOnly?: boolean;
  labels?: Partial<RichTextLabels>;
  /** Labels of the emoji picker opened from the toolbar. */
  emojiPickerLabels?: Partial<EmojiPickerLabels>;
  /** Language of emoji names in the picker. Default `'en'`. */
  emojiLocale?: EmojiLocale;
  id?: string;
  /** Renders a hidden input with the markdown, for native form posts. */
  name?: string;
  'aria-label'?: string;
  'aria-labelledby'?: string;
  'aria-describedby'?: string;
  'aria-invalid'?: boolean;
  'aria-required'?: boolean;
  /** `'composer'` renders inside Composer with the toolbar in ComposerBar. Default `'field'`. */
  variant?: 'field' | 'composer';
  /** Composer actions (visibility, send), placed at the end of the bar. */
  toolbarEnd?: ReactNode;
  /** Minimum visible lines. Default 4 (field) / 3 (composer). */
  minRows?: number;
  className?: string;
  onBlur?: () => void;
}

/** `limit` feedback (experimental) the moment the person's own edit takes the text over
 * `maxLength`, when the counter turns red and the field invalid. Not on the first render, not again
 * while it stays over, and not for a value the product sets (a draft loaded after mount): only a
 * text passed to `noteEdit` counts. The event starts at the counter, so listeners in a shadow root
 * hear it. */
export function useLimitFeedback(over: boolean, text: string) {
  const was = useRef(over);
  const edited = useRef<string | null>(null);
  const counterRef = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    if (over && !was.current && edited.current === text) feedback('limit', counterRef.current);
    was.current = over;
  }, [over, text]);
  const noteEdit = useCallback((next: string) => { edited.current = next; }, []);
  return { counterRef, noteEdit };
}

/** The loading/error stand-in: a plain Textarea with the same value and ARIA, and the composer bar. */
export function RichTextEditorFallback(props: RichTextEditorProps): ReactElement {
  const {
    value, onChange, onSubmitShortcut, placeholder, disabled, readOnly, maxLength, id, name, variant = 'field',
    toolbarEnd, minRows, className, onBlur, labels: labelOverrides,
  } = props;
  const labels = { ...DEFAULT_RICH_TEXT_LABELS, ...labelOverrides };
  const counterId = useId();
  const over = maxLength !== undefined && value.length > maxLength;
  const limit = useLimitFeedback(over, value);
  const counter = maxLength !== undefined ? (
    <span ref={limit.counterRef} id={counterId} className="uix-rich-text__counter" data-over={over || undefined}>
      {fillLabel(labels.characterCount, { count: value.length, max: maxLength })}
    </span>
  ) : null;
  const textarea = (
    <Textarea
      id={id}
      name={name}
      value={value}
      onChange={(event) => { limit.noteEdit(event.target.value); onChange(event.target.value); }}
      onBlur={onBlur}
      onKeyDown={(event) => {
        if (onSubmitShortcut && (event.metaKey || event.ctrlKey) && event.key === 'Enter') {
          event.preventDefault();
          onSubmitShortcut();
        }
      }}
      placeholder={placeholder}
      disabled={disabled}
      readOnly={readOnly}
      rows={minRows ?? (variant === 'composer' ? 3 : 4)}
      className="uix-rich-text__source"
      aria-label={props['aria-label']}
      aria-labelledby={props['aria-labelledby']}
      aria-describedby={[props['aria-describedby'], counter ? counterId : undefined].filter(Boolean).join(' ') || undefined}
      aria-invalid={props['aria-invalid'] || over || undefined}
      aria-required={props['aria-required'] || undefined}
      data-editor-fallback=""
    />
  );
  if (variant === 'composer') {
    return (
      <Composer className={cx('uix-rich-text', 'uix-rich-text--composer', className)}>
        {textarea}
        {counter || toolbarEnd ? <ComposerBar className="uix-rich-text__bar">{counter}{toolbarEnd}</ComposerBar> : null}
      </Composer>
    );
  }
  return (
    <div className={cx('uix-rich-text', 'uix-rich-text--fallback', className)} data-disabled={disabled || undefined}>
      {textarea}
      {counter ? <div className="uix-rich-text__footer">{counter}</div> : null}
    </div>
  );
}
