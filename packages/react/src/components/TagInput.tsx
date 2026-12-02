"use client";

import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { AriaAttributes, ClipboardEvent, KeyboardEvent } from 'react';
import { cx } from '../cx.js';
import { fillLabel } from '../fill-label.js';
import { useAnchoredPosition, zoomOf } from '../hooks/useAnchoredPosition.js';
import { XIcon } from '../icons/components.js';
import { useUixLabels, useUixLocale } from '../labels-context.js';
import { foldContext, textMatcher } from '../locale-text.js';
import { countLabel } from '../plural.js';
import type { UixCountLabel } from '../plural.js';

// useLayoutEffect warns during SSR; fall back to useEffect on the server.
const useIsomorphicLayoutEffect = typeof document !== 'undefined' ? useLayoutEffect : useEffect;

/** Every word `TagInput` renders or announces. */
export interface TagInputLabels {
  /** Name of a chip's × button; `{tag}`. */
  remove: string;
  /** Announced after a tag was added; `{tag}`. */
  added: string;
  /** Announced after a tag was removed; `{tag}`. */
  removed: string;
  /** Shown when the tag is already there; `{tag}`. */
  duplicate: string;
  /** Shown when `maxTags` are there; `{max}`. */
  max: string;
  /** Name of the suggestion list. */
  suggestions: string;
  /** Name of the list of chips. */
  list: string;
  /** Part of the field's description: how many tags there are; `{count}`. Plural-aware: the forms or a function of the count. */
  count: UixCountLabel;
}

export const DEFAULT_TAG_INPUT_LABELS: TagInputLabels = {
  remove: 'Remove {tag}',
  added: '{tag} added.',
  removed: '{tag} removed.',
  duplicate: '{tag} is already added.',
  max: 'You can add up to {max}.',
  suggestions: 'Suggestions',
  list: 'Tags',
  count: '{count} added',
};

export interface TagInputProps {
  /** The tags, in order. */
  value: readonly string[];
  onValueChange: (value: string[]) => void;
  /** Offered while typing (those already added are left out); ArrowDown reaches them. */
  suggestions?: readonly string[];
  /**
   * Check a tag before it is added: return a message to refuse it (shown under the field), or
   * `null` to accept it. Runs after the duplicate and `maxTags` checks.
   */
  validate?: (tag: string, value: readonly string[]) => string | null | undefined;
  /** The most tags; past it, adding is refused with the `max` message. */
  maxTags?: number;
  /** Keys that add the typed text. Default Enter and comma. */
  separators?: readonly string[];
  /** Submits each tag as its own value under this name (hidden inputs). */
  name?: string;
  /** Lands on the text input, so a `<label htmlFor>` or `<Field>` names it. */
  id?: string;
  placeholder?: string;
  disabled?: boolean;
  invalid?: boolean;
  'aria-label'?: string;
  'aria-labelledby'?: string;
  'aria-describedby'?: string;
  'aria-invalid'?: AriaAttributes['aria-invalid'];
  'aria-required'?: AriaAttributes['aria-required'];
  /** Translatable words; English defaults in {@link DEFAULT_TAG_INPUT_LABELS}. */
  labels?: Partial<TagInputLabels>;
  className?: string;
}

/** One tag twice: equal once case and accents are folded for `locale` ("Đorđe" and "Djordje"). */
const same = (a: string, b: string, locale: string | undefined) => textMatcher(a, foldContext(locale), 'equals')(b);

/**
 * Several short tags in one field (HAR-1377): type and press Enter (or a comma) to add a chip;
 * pasting "a, b, c" adds three. A duplicate (ignoring case and accents), a refusal from `validate`
 * or one past `maxTags` keeps the text and says why. Suggestions open under the field as a
 * top-layer list once the person types (or presses ArrowDown): ArrowDown / ArrowUp move, Enter adds
 * the active one, Escape closes it. Backspace in the empty field
 * goes to the last chip; ArrowLeft / ArrowRight move between chips and back to the field;
 * Backspace or Delete on a chip removes it. Each change is announced politely. Works in `Field`
 * (the text input gets the label, hint and error) and submits each tag under `name`.
 */
export function TagInput({
  value, onValueChange, suggestions, validate, maxTags, separators = ['Enter', ','], name, id: idProp, placeholder, disabled,
  invalid, 'aria-label': ariaLabel, 'aria-labelledby': ariaLabelledBy, 'aria-describedby': ariaDescribedBy,
  'aria-invalid': ariaInvalid, 'aria-required': ariaRequired, labels: labelOverrides, className,
}: TagInputProps) {
  const labels: TagInputLabels = { ...DEFAULT_TAG_INPUT_LABELS, ...useUixLabels().tagInput, ...labelOverrides };
  const locale = useUixLocale();
  const uid = useId();
  const id = idProp ?? `${uid}-input`;
  const listId = `${uid}-suggestions`;
  const messageId = `${uid}-message`;
  const optionId = (index: number) => `${listId}-${index}`;
  const boxRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const popupRef = useRef<HTMLDivElement>(null);
  const chipRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const [text, setText] = useState('');
  const [message, setMessage] = useState<string | null>(null);
  const [announcement, setAnnouncement] = useState('');
  const [focusChip, setFocusChip] = useState<number | null>(null);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);

  const matches = useMemo(() => {
    if (!suggestions?.length) return [];
    const needle = text.trim();
    const found = needle ? textMatcher(needle, foldContext(locale)) : () => true;
    return suggestions.filter((s) => !value.some((v) => same(v, s, locale)) && found(s)).slice(0, 50);
  }, [suggestions, text, value, locale]);
  const showing = open && matches.length > 0 && !disabled;
  const activeIndex = active < matches.length ? active : -1;

  /** Refuse with a reason: shown under the field and announced (the shown line is not a live region:
   * one that mounts with its text in it is often not read). */
  const refuse = (reason: string) => { setMessage(reason); setAnnouncement(reason); };

  /**
   * Add one or more tags, in order, up to the first refusal (a duplicate, `maxTags`, `validate`):
   * those before it are added, and the refused one with the rest comes back as the text to keep
   * in the field. Returns that text ('' when every piece was added).
   */
  const add = (raw: readonly string[]): string => {
    let next = [...value];
    const added: string[] = [];
    let refusedAt = -1;
    let reason = '';
    for (let i = 0; i < raw.length; i += 1) {
      const tag = raw[i]!.trim();
      if (!tag) continue;
      if (next.some((v) => same(v, tag, locale))) reason = fillLabel(labels.duplicate, { tag });
      else if (maxTags != null && next.length >= maxTags) reason = fillLabel(labels.max, { max: maxTags });
      else reason = validate?.(tag, next) || '';
      if (reason) { refusedAt = i; break; }
      next = [...next, tag];
      added.push(tag);
    }
    if (added.length) {
      setOpen(false);
      setAnnouncement(fillLabel(labels.added, { tag: added.join(', ') }));
      onValueChange(next);
    }
    if (refusedAt < 0) { setMessage(null); return ''; }
    refuse(reason);
    const joiner = separators.includes(',') ? ', ' : ' ';
    return raw.slice(refusedAt).map((piece) => piece.trim()).filter(Boolean).join(joiner);
  };

  const remove = (index: number) => {
    const tag = value[index];
    if (tag == null || disabled) return;
    onValueChange(value.filter((_, i) => i !== index));
    setMessage(null);
    setAnnouncement(fillLabel(labels.removed, { tag }));
    // Focus stays with the tags: the one before, else the field.
    setFocusChip(index > 0 ? index - 1 : null);
    if (index === 0) inputRef.current?.focus();
  };

  // A removed or newly reached chip takes focus once it is rendered.
  useEffect(() => {
    if (focusChip == null) return;
    const chip = chipRefs.current[focusChip];
    if (chip) chip.focus();
    else inputRef.current?.focus();
    setFocusChip(null);
  }, [focusChip, value]);

  const commitText = (extra: readonly string[] = []) => {
    setText(add([text, ...extra]));
    setActive(-1);
  };

  const onInputKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.nativeEvent.isComposing || event.keyCode === 229) return;
    const { key } = event;
    if (key === 'ArrowDown' || key === 'ArrowUp') {
      if (!matches.length) return;
      event.preventDefault();
      if (!showing) { setOpen(true); setActive(key === 'ArrowDown' ? 0 : matches.length - 1); return; }
      setActive((i) => {
        const current = i < matches.length ? i : -1;
        return current < 0 ? (key === 'ArrowDown' ? 0 : matches.length - 1) : Math.max(0, Math.min(matches.length - 1, current + (key === 'ArrowDown' ? 1 : -1)));
      });
      return;
    }
    if (key === 'Escape' && showing) {
      event.preventDefault();
      event.stopPropagation();
      setOpen(false);
      setActive(-1);
      return;
    }
    if (separators.includes(key)) {
      if (key === 'Enter' && showing && activeIndex >= 0 && matches[activeIndex] != null) {
        event.preventDefault();
        if (!add([matches[activeIndex]!])) { setText(''); setActive(-1); }
        return;
      }
      // Enter in an empty field is left to the form.
      if (key === 'Enter' && !text.trim()) return;
      event.preventDefault();
      commitText();
      return;
    }
    const caretAtStart = event.currentTarget.selectionStart === 0 && event.currentTarget.selectionEnd === 0;
    if ((key === 'Backspace' && !text) || (key === 'ArrowLeft' && caretAtStart)) {
      if (!value.length) return;
      event.preventDefault();
      setOpen(false);
      chipRefs.current[value.length - 1]?.focus();
    }
  };

  const onChipKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    const { key } = event;
    if (key === 'Backspace' || key === 'Delete') { event.preventDefault(); remove(index); return; }
    if (key === 'ArrowLeft') { event.preventDefault(); chipRefs.current[Math.max(0, index - 1)]?.focus(); return; }
    if (key === 'ArrowRight') {
      event.preventDefault();
      if (index < value.length - 1) chipRefs.current[index + 1]?.focus();
      else inputRef.current?.focus();
      return;
    }
    if (key === 'Escape') { event.preventDefault(); inputRef.current?.focus(); }
  };

  const onPaste = (event: ClipboardEvent<HTMLInputElement>) => {
    const pasted = event.clipboardData?.getData('text') ?? '';
    // Lines always split; other characters only when they are separators (a comma may be part of a tag).
    const chars = separators.filter((s) => s.length === 1).map((s) => s.replace(/[\\^\]-]/g, '\\$&')).join('');
    const split = new RegExp(`[\\n\\r${chars}]+`);
    if (!split.test(pasted)) return;
    event.preventDefault();
    const pieces = pasted.split(split);
    // The text already typed joins the first piece; what is refused stays in the field.
    setText(add([`${text}${pieces[0] ?? ''}`, ...pieces.slice(1)]));
  };

  /* ---- the suggestion popup: the top layer, sized to the field, placed by useAnchoredPosition */
  useIsomorphicLayoutEffect(() => {
    const popup = popupRef.current;
    const box = boxRef.current;
    if (!popup || !box) return;
    const isOpen = () => { try { return popup.matches(':popover-open'); } catch { return false; } };
    if (showing) {
      const zoom = zoomOf(box);
      popup.style.minWidth = `${Math.round(box.getBoundingClientRect().width / zoom)}px`;
      try { if (!isOpen()) popup.showPopover(); } catch { /* no Popover API: `hidden` drives it */ }
    } else {
      try { if (isOpen()) popup.hidePopover(); } catch { /* no Popover API */ }
    }
  }, [showing]);
  useAnchoredPosition(boxRef, popupRef, { open: showing, placement: 'bottom-start', offset: 4, padding: 8 });
  useIsomorphicLayoutEffect(() => {
    if (!showing || activeIndex < 0) return;
    popupRef.current?.ownerDocument.getElementById(optionId(activeIndex))?.scrollIntoView?.({ block: 'nearest' });
  }, [showing, activeIndex]);

  const isInvalid = !!invalid || ariaInvalid === true || ariaInvalid === 'true';
  const countId = `${uid}-count`;
  const describedBy = [ariaDescribedBy, message ? messageId : undefined, value.length ? countId : undefined].filter(Boolean).join(' ') || undefined;
  // `popover` is a valid HTML attribute but absent from React 18's DOM types.
  const popoverAttr = { popover: 'manual' } as Record<string, string>;

  return (
    <div className={cx('uix-taginput-field', className)}>
      <div
        ref={boxRef}
        className="uix-taginput"
        data-invalid={isInvalid || undefined}
        data-disabled={disabled || undefined}
        // A press on the box (not on a chip) puts the caret in the field.
        onMouseDown={(event) => { if (event.target === event.currentTarget) { event.preventDefault(); inputRef.current?.focus(); } }}
        onBlur={(event) => { if (!boxRef.current?.contains(event.relatedTarget as Node | null)) { setOpen(false); setActive(-1); } }}
      >
        {/* the chips are a named list (display: contents keeps them in the field's wrapping row) */}
        {value.length > 0 && <span role="list" aria-label={labels.list} className="uix-taginput__tags">
        {value.map((tag, index) => (
          <span key={`${tag}-${index}`} className="uix-tag" role="listitem">
            {tag}
            {!disabled && (
              <button
                ref={(el) => { chipRefs.current[index] = el; }}
                type="button"
                className="uix-tag__remove"
                tabIndex={-1}
                aria-label={fillLabel(labels.remove, { tag })}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => remove(index)}
                onKeyDown={(event) => onChipKeyDown(event, index)}
              >
                <XIcon />
              </button>
            )}
          </span>
        ))}
        </span>}
        <input
          ref={inputRef}
          id={id}
          className="uix-taginput__field"
          type="text"
          role={suggestions ? 'combobox' : undefined}
          aria-autocomplete={suggestions ? 'list' : undefined}
          aria-expanded={suggestions ? showing : undefined}
          aria-controls={suggestions ? listId : undefined}
          aria-activedescendant={showing && activeIndex >= 0 ? optionId(activeIndex) : undefined}
          aria-label={ariaLabel}
          aria-labelledby={ariaLabelledBy}
          aria-describedby={describedBy}
          aria-invalid={isInvalid || !!message || undefined}
          aria-required={ariaRequired}
          autoComplete="off"
          spellCheck={false}
          enterKeyHint="enter"
          placeholder={placeholder}
          disabled={disabled}
          value={text}
          onChange={(event) => {
            const next = event.target.value;
            // a comma typed (or a separator pasted on a phone keyboard) adds what came before it
            if (separators.includes(',') && next.includes(',')) {
              const pieces = next.split(',');
              if (!add([pieces[0]!])) setText(pieces.slice(1).join(',').trimStart()); else setText(next.replace(/,/g, ''));
              return;
            }
            setText(next);
            if (message) setMessage(null);
            // the list follows the text; an emptied field closes it (ArrowDown opens it again)
            setOpen(next.trim().length > 0);
            setActive(-1);
          }}
          onKeyDown={onInputKeyDown}
          onPaste={onPaste}
        />
      </div>
      {name && value.map((tag, index) => <input key={`${tag}-${index}`} type="hidden" name={name} value={tag} disabled={disabled} />)}
      {message && <span id={messageId} className="uix-field__warning uix-taginput__message">{message}</span>}
      {value.length > 0 && <span id={countId} className="uix-visually-hidden">{fillLabel(countLabel(labels.count, value.length, locale), { count: value.length })}</span>}
      <span className="uix-visually-hidden" role="status" aria-live="polite">{announcement}</span>
      {suggestions && (
        <div ref={popupRef} className="uix-select__popup uix-taginput__popup" hidden={!showing} {...popoverAttr} onMouseDown={(event) => event.preventDefault()}>
          <div id={listId} role="listbox" aria-label={labels.suggestions} className="uix-listbox uix-select__listbox">
            {matches.map((suggestion, index) => (
              <div
                key={suggestion}
                id={optionId(index)}
                role="option"
                aria-selected={index === activeIndex}
                className="uix-listbox__option"
                data-active={index === activeIndex || undefined}
                onPointerMove={() => { if (index !== activeIndex) setActive(index); }}
                onClick={() => { if (!add([suggestion])) { setText(''); setActive(-1); } inputRef.current?.focus(); }}
              >
                <span className="uix-listbox__label">{suggestion}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
