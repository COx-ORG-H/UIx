"use client";

import { forwardRef, useEffect, useId, useImperativeHandle, useRef, useState } from 'react';
import type { AriaAttributes, CSSProperties, KeyboardEvent } from 'react';
import { isDateUnavailable, timeZoneName } from '../calendar-model.js';
import type { CalendarWeekday } from '../calendar-model.js';
import { cx } from '../cx.js';
import { datePattern, formatDateKey, isValidDateKey, joinDateTime, parseDateInput, splitDateTime } from '../date-field-model.js';
import { fillLabel } from '../fill-label.js';
import { CalendarIcon } from '../icons/components.js';
import { useUixLabels } from '../labels-context.js';
import type { Placement } from '../overlay-position.js';
import { usePickerProblem } from '../use-picker-problem.js';
import { fullDateLabel, localDateKey, MonthCalendar, useFieldPopover } from './DateFieldParts.js';
import { Popover } from './Popover.js';
import { TimePicker } from './TimePicker.js';
import type { TimePickerLabels } from './TimePicker.js';

/** Every word `DatePicker` renders or announces. */
export interface DatePickerLabels {
  /** The calendar button's name while no date is set. */
  open: string;
  /** The calendar button's name with a date set; `{date}` is the date in full. */
  openSelected: string;
  /** The calendar popover's name. */
  calendar: string;
  previousMonth: string;
  nextMonth: string;
  /**
   * Shown when the typed text is not a date; `{pattern}` is the expected shape: the
   * `placeholder` when one is given, else the locale's (`DD.MM.YYYY`).
   */
  invalidDate: string;
  /** The same, when the shape is not known: a custom `parseDate` and no `placeholder`. */
  notADate: string;
  /** Shown when the typed date is outside `min` / `max` or refused by `isUnavailable`. */
  unavailable: string;
}

export const DEFAULT_DATE_PICKER_LABELS: DatePickerLabels = {
  open: 'Choose date',
  openSelected: 'Change date, {date}',
  calendar: 'Calendar',
  previousMonth: 'Show previous month',
  nextMonth: 'Show next month',
  invalidDate: 'Enter a date as {pattern}.',
  notADate: 'That is not a date.',
  unavailable: 'That date is not available.',
};

/** Why typed text was refused: not a date, or a date that cannot be chosen. */
export type DateInputProblem = 'format' | 'unavailable';

export interface DatePickerProps {
  /** The date as `YYYY-MM-DD`, or `null` for none. */
  value: string | null;
  onValueChange: (value: string | null) => void;
  /** First and last selectable day (`YYYY-MM-DD`). The calendar does not go past them. */
  min?: string;
  max?: string;
  /** Days inside `min` / `max` that cannot be chosen (weekends, a freeze, days already taken). */
  isUnavailable?: (date: string) => boolean;
  /**
   * How the field writes a date. Default: the locale's numeric date (22.11.2026, 11/22/2026).
   * Pass `parseDate` with it when your format is not three numbers, so typing still works.
   * `formatDate`, `parseDate`, `locale` and `placeholder` default to `UixLabelsProvider`
   * `dateFormat`, so one provider sets the format of every date field (HAR-2432).
   */
  formatDate?: (date: string) => string;
  /** Read typed text into `YYYY-MM-DD`, or `null` when it is not a date. Default: ISO or the locale's order. */
  parseDate?: (text: string) => string | null;
  locale?: string;
  /** First column of the calendar, in `Date.getUTCDay()` numbering (0 = Sunday). Default 1, Monday. */
  weekStartsOn?: CalendarWeekday;
  /**
   * The ISO date that gets the today ring. Defaults to the viewer's local date; pass it when
   * the product works in another zone, or `null` for no today marker.
   */
  today?: string | null;
  /** Default: the locale's date shape, e.g. `DD.MM.YYYY`. */
  placeholder?: string;
  size?: 'sm' | 'md';
  disabled?: boolean;
  readOnly?: boolean;
  required?: boolean;
  invalid?: boolean;
  /** Submits the ISO value under this name (a hidden input), whatever the field shows. */
  name?: string;
  /** Lands on the text input, so a `<label htmlFor>` or `<Field>` names it. */
  id?: string;
  'aria-label'?: string;
  'aria-labelledby'?: string;
  'aria-describedby'?: string;
  'aria-invalid'?: AriaAttributes['aria-invalid'];
  'aria-required'?: AriaAttributes['aria-required'];
  /** Where the calendar opens. Default `'bottom-start'`; it flips and shifts to stay on screen. */
  placement?: Placement;
  /** Told when typed text is refused, and `null` once the field is fine again. */
  onInputProblem?: (problem: DateInputProblem | null) => void;
  onOpenChange?: (open: boolean) => void;
  /** Translatable words; English defaults in {@link DEFAULT_DATE_PICKER_LABELS}. */
  labels?: Partial<DatePickerLabels>;
  className?: string;
  style?: CSSProperties;
}

/**
 * A single date as a form field (HAR-1383): a text input that shows the formatted date and
 * accepts a typed one, and a calendar button that opens one month in a popover. The value is an
 * ISO `YYYY-MM-DD` string. Typed text is read on Enter and when focus leaves the field: ISO or
 * the locale's own order (`3.4.2026` in German, `4/3/2026` in en-US); text that is not a date,
 * or a date that cannot be chosen, marks the field invalid, says why, and leaves `value` alone.
 * ArrowDown in the field opens the calendar; Escape closes it and focus returns to the field.
 */
export const DatePicker = forwardRef<HTMLInputElement, DatePickerProps>(function DatePicker({
  value, onValueChange, min, max, isUnavailable, formatDate: formatDateProp, parseDate: parseDateProp, locale: localeProp,
  weekStartsOn = 1, today, placeholder: placeholderProp, size = 'md', disabled, readOnly, required, invalid, name, id: idProp,
  'aria-label': ariaLabel, 'aria-labelledby': ariaLabelledBy, 'aria-describedby': ariaDescribedBy,
  'aria-invalid': ariaInvalid, 'aria-required': ariaRequired, placement = 'bottom-start',
  onInputProblem, onOpenChange, labels: labelOverrides, className, style,
}, forwardedRef) {
  const uid = useId();
  const id = idProp ?? `${uid}-input`;
  const popoverId = `${uid}-calendar`;
  const errorId = `${uid}-error`;
  const uixLabels = useUixLabels();
  const labels: DatePickerLabels = { ...DEFAULT_DATE_PICKER_LABELS, ...uixLabels.datePicker, ...labelOverrides };
  // The app-wide date format (HAR-2432): UixLabelsProvider `dateFormat`; a prop still wins.
  const locale = localeProp ?? uixLabels.dateFormat?.locale ?? uixLabels.locale;
  const formatDate = formatDateProp ?? uixLabels.dateFormat?.formatDate;
  const parseDate = parseDateProp ?? uixLabels.dateFormat?.parseDate;
  const placeholder = placeholderProp ?? uixLabels.dateFormat?.placeholder;
  const anchorRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  useImperativeHandle(forwardedRef, () => inputRef.current as HTMLInputElement);

  const format = (date: string) => formatDate?.(date) ?? formatDateKey(date, locale);
  const [text, setText] = useState(() => (value ? format(value) : ''));
  const pattern = datePattern(locale);
  // What the message can honestly ask for: the placeholder, or the locale's shape while the
  // built-in reader is in use. A custom parser with no placeholder has no shape to name.
  const expected = placeholder ?? (parseDate ? null : pattern);
  const message = (problem: DateInputProblem) =>
    problem !== 'format' ? labels.unavailable : expected ? fillLabel(labels.invalidDate, { pattern: expected }) : labels.notADate;
  const { problem, setProblem, onInvalid } = usePickerProblem(inputRef, message, onInputProblem);
  // A new value (or locale) rewrites the field; a refused draft stays as typed until then.
  useEffect(() => {
    setText(value ? format(value) : '');
    setProblem(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value, locale]);

  const { open, show, hide, onFieldKeyDown, triggerProps } = useFieldPopover(popoverId, () => inputRef.current?.focus({ preventScroll: true }), onOpenChange);
  const locked = !!disabled || !!readOnly;

  const read = (draft: string): { value: string | null; problem: DateInputProblem | null } => {
    const typed = draft.trim();
    if (!typed) return { value: null, problem: null };
    if (value && typed === format(value)) return { value, problem: null };
    const parsed = parseDate ? parseDate(typed) : parseDateInput(typed, locale);
    if (!parsed || !isValidDateKey(parsed)) return { value: null, problem: 'format' };
    if (isDateUnavailable(parsed, { min, max, isDisabled: isUnavailable })) return { value: null, problem: 'unavailable' };
    return { value: parsed, problem: null };
  };

  const commit = () => {
    const next = read(text);
    setProblem(next.problem);
    if (next.problem) return;
    setText(next.value ? format(next.value) : '');
    if (next.value !== value) onValueChange(next.value);
  };

  const onInputKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (locked || event.nativeEvent.isComposing || event.keyCode === 229) return;
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      show();
    } else if (event.key === 'Enter' && text.trim() !== (value ? format(value) : '')) {
      // Enter reads a changed draft; an unchanged field leaves Enter to the form.
      event.preventDefault();
      commit();
    }
  };

  const choose = (date: string) => {
    setProblem(null);
    setText(format(date));
    if (date !== value) onValueChange(date);
    hide(false);
    inputRef.current?.focus({ preventScroll: true });
  };

  const todayDate = today === undefined ? localDateKey() : today;
  const describedBy = [ariaDescribedBy, problem ? errorId : undefined].filter(Boolean).join(' ') || undefined;
  const isInvalid = !!invalid || !!problem || ariaInvalid === true || ariaInvalid === 'true';

  return <div
    ref={anchorRef} className={cx('uix-date-picker', size === 'sm' && 'uix-date-picker--sm', className)} style={style}
    onKeyDown={onFieldKeyDown}
  >
    <div className="uix-date-picker__control">
      <input
        // No inputMode: a phone's numeric keypad has no "." or "/" to separate the parts with.
        ref={inputRef} id={id} type="text" autoComplete="off" spellCheck={false}
        className={cx('uix-input', size === 'sm' && 'uix-input--sm', 'uix-date-picker__input')}
        value={text} placeholder={placeholder ?? (formatDate ? undefined : pattern)}
        disabled={disabled} readOnly={readOnly} required={required}
        aria-label={ariaLabel} aria-labelledby={ariaLabelledBy} aria-describedby={describedBy}
        aria-invalid={isInvalid || undefined} aria-required={ariaRequired}
        onChange={(event) => {
          setText(event.target.value);
          setProblem(read(event.target.value).problem, false);
        }}
        onInvalid={onInvalid}
        onBlur={() => { if (!locked) commit(); }}
        onKeyDown={onInputKeyDown}
      />
      <button
        type="button" className="uix-date-picker__toggle" disabled={locked}
        aria-label={value && isValidDateKey(value) ? fillLabel(labels.openSelected, { date: fullDateLabel(value, locale) }) : labels.open}
        {...triggerProps}
      ><CalendarIcon size="sm" /></button>
    </div>
    {name && <input type="hidden" name={name} value={value ?? ''} disabled={disabled} />}
    {problem && <span id={errorId} className="uix-field__error uix-date-picker__error" role="alert">
      {message(problem)}
    </span>}
    <Popover
      id={popoverId} anchor={anchorRef} placement={placement} className="uix-date-picker__popover"
      role="dialog" aria-label={labels.calendar} closeWhenAnchorHidden
    >
      {open && <MonthCalendar
        value={value} onSelect={choose} initialDate={value && isValidDateKey(value) ? value : todayDate ?? localDateKey()}
        min={min} max={max} isUnavailable={isUnavailable} locale={locale} weekStartsOn={weekStartsOn}
        today={todayDate} labels={labels} autoFocus
      />}
    </Popover>
  </div>;
});

/**
 * The text a `<label>` gives a screen reader: its text without what is `aria-hidden` or `hidden`
 * (a required "*") and without the picker it wraps (its zone text, messages and lists).
 * Whitespace collapsed.
 */
function labelText(label: HTMLElement, control: HTMLElement | null): string {
  let text = '';
  const walk = (node: Node) => {
    if (node === control) return;
    if (node.nodeType === 3) { text += node.nodeValue ?? ''; return; }
    if (node.nodeType !== 1) return;
    const el = node as HTMLElement;
    if (el.getAttribute('aria-hidden') === 'true' || el.hidden) return;
    node.childNodes.forEach(walk);
  };
  label.childNodes.forEach(walk);
  return text.replace(/\s+/g, ' ').trim();
}

/** The words `DateTimePicker` adds to the date field's own ({@link DatePickerLabels}). */
export interface DateTimePickerLabels extends DatePickerLabels {
  /** Name of the date input when the picker has its own `aria-label`. */
  date: string;
  /** Name of the time input. */
  time: string;
  /** Name of the time input inside a labelled field; `{label}` is the field's label. */
  timeOf: string;
  /** Read after the time; `{zone}` is the zone shown beside it. */
  timeZone: string;
}

export const DEFAULT_DATE_TIME_PICKER_LABELS: DateTimePickerLabels = {
  ...DEFAULT_DATE_PICKER_LABELS,
  date: 'Date',
  time: 'Time',
  timeOf: '{label}, time',
  timeZone: 'Time zone: {zone}',
};

export interface DateTimePickerProps extends Omit<DatePickerProps, 'value' | 'onValueChange' | 'labels' | 'min' | 'max'> {
  /** A wall-clock date and time, `YYYY-MM-DDTHH:mm` (what `datetime-local` holds), or `null`. */
  value: string | null;
  onValueChange: (value: string | null) => void;
  /** First and last selectable day; a date-time is read by its date. */
  min?: string;
  max?: string;
  /**
   * The IANA zone the wall clock is in (`Europe/Vienna`). Its short name at the selected time is
   * shown beside the time. Skipped or repeated times show the zone identifier instead.
   * Without this prop the viewer's own zone is shown. The value itself carries
   * no zone: turning it into an instant is the product's job.
   */
  timeZone?: string;
  /** Text shown instead of the zone's short name ("Vienna time", "UTC+2"); `null` shows none. */
  timeZoneLabel?: string | null;
  /** Minutes the time's arrow keys step by, and between the times in its list. Default 15. */
  minuteStep?: number;
  /** Words of the time field (its list button, list and messages); `UixLabelsProvider` `timePicker` too. */
  timeLabels?: Partial<TimePickerLabels>;
  /** `true` writes the time as 2:30 PM, `false` as 14:30, whatever the locale. */
  hour12?: boolean;
  /** The time a date gets when it is chosen before any time. Default `'00:00'`. */
  defaultTime?: string;
  labels?: Partial<DateTimePickerLabels>;
}

/**
 * A date and a time as one field (HAR-1383): the {@link DatePicker} and a {@link TimePicker} (HAR-1835), with the
 * time zone the pair is in shown beside them. The value is `YYYY-MM-DDTHH:mm`, the shape
 * `datetime-local` uses, so it replaces that input without changing what a form submits.
 * Clearing the date clears the value; a time alone is not a value.
 */
export const DateTimePicker = forwardRef<HTMLInputElement, DateTimePickerProps>(function DateTimePicker({
  value, onValueChange, timeZone, timeZoneLabel, minuteStep = 15, timeLabels, hour12, defaultTime = '00:00', min, max, name, onInputProblem, id: idProp,
  'aria-label': ariaLabel, 'aria-labelledby': ariaLabelledBy, 'aria-describedby': ariaDescribedBy,
  labels: labelOverrides, locale: localeProp, size = 'md', disabled, readOnly, required, className, style, ...dateProps
}, forwardedRef) {
  const uid = useId();
  const id = idProp ?? `${uid}-date`;
  const zoneId = `${uid}-zone`;
  const uixLabels = useUixLabels();
  const labels: DateTimePickerLabels = { ...DEFAULT_DATE_TIME_PICKER_LABELS, ...uixLabels.dateTimePicker, ...labelOverrides };
  const locale = localeProp ?? uixLabels.dateFormat?.locale ?? uixLabels.locale;
  const { date, time } = splitDateTime(value);
  const dateRef = useRef<HTMLInputElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  useImperativeHandle(forwardedRef, () => dateRef.current as HTMLInputElement);
  // A time typed before any date waits here; it joins the date once one is chosen.
  const [pendingTime, setPendingTime] = useState('');
  const shownTime = date ? time : pendingTime;

  // The composite constrains days only, so a rejected time is a format error.
  // A correction in one input must leave the other input's refusal in force.
  const problems = useRef<Record<'date' | 'time', DateInputProblem | null>>({ date: null, time: null });
  const report = (part: 'date' | 'time', problem: DateInputProblem | null) => {
    const both = problems.current;
    const previous = both.date ?? both.time;
    both[part] = problem;
    const next = both.date ?? both.time;
    if (next !== previous) onInputProblem?.(next);
  };

  // Inside a labelled field the label names the date input; the time input borrows its text: the
  // label's accessible text, so an aria-hidden required "*" is left out (HAR-2432), read again on
  // every render and whenever the label's text changes on its own (a translation that loads late).
  const [fieldLabel, setFieldLabel] = useState('');
  // Without `timeZone` the viewer's own zone is shown: read after mount, a server's zone would differ.
  const [viewerZone, setViewerZone] = useState<string | null>(null);
  const grouped = !!ariaLabel || !!ariaLabelledBy;
  const [labelNode, setLabelNode] = useState<HTMLLabelElement | null>(null);
  useEffect(() => {
    if (grouped) return;
    const input = dateRef.current;
    const label = input?.labels?.[0] ?? null;
    setLabelNode(label);
    setFieldLabel(label ? labelText(label, rootRef.current) : '');
  });
  useEffect(() => {
    if (grouped || !labelNode || typeof MutationObserver === 'undefined') return undefined;
    const observer = new MutationObserver(() => setFieldLabel(labelText(labelNode, rootRef.current)));
    observer.observe(labelNode, { childList: true, characterData: true, subtree: true, attributes: true, attributeFilter: ['aria-hidden', 'hidden'] });
    return () => observer.disconnect();
  }, [grouped, labelNode]);
  useEffect(() => {
    if (!timeZone) {
      try { setViewerZone(new Intl.DateTimeFormat().resolvedOptions().timeZone); } catch { /* no Intl zone */ }
    }
  }, [timeZone]);

  const zone = timeZone ?? viewerZone;
  const zoneText = timeZoneLabel === null ? null : timeZoneLabel ?? (zone ? timeZoneName(zone, value, locale) : null);
  const timeName = grouped ? labels.time : fieldLabel ? fillLabel(labels.timeOf, { label: fieldLabel }) : labels.time;
  const step = Math.max(1, Math.round(minuteStep));

  return <div
    ref={rootRef} className={cx('uix-date-time-picker', size === 'sm' && 'uix-date-time-picker--sm', className)} style={style}
    role="group" aria-label={ariaLabel} aria-labelledby={ariaLabelledBy}
  >
    <DatePicker
      {...dateProps} onInputProblem={(problem) => report('date', problem)} ref={dateRef} id={id} value={date} locale={locale} size={size}
      min={min?.slice(0, 10)} max={max?.slice(0, 10)} disabled={disabled} readOnly={readOnly} required={required}
      aria-label={grouped ? labels.date : undefined} aria-describedby={ariaDescribedBy} labels={labels}
      onValueChange={(next) => {
        if (!next) { setPendingTime(''); onValueChange(null); return; }
        onValueChange(joinDateTime(next, shownTime, defaultTime));
      }}
    />
    <TimePicker
      className="uix-date-time-picker__time" value={shownTime || null} minuteStep={step} locale={locale} hour12={hour12} size={size}
      disabled={disabled} readOnly={readOnly} required={required && !!date}
      invalid={!!dateProps.invalid || dateProps['aria-invalid'] === true || dateProps['aria-invalid'] === 'true'}
      aria-label={timeName} labels={timeLabels}
      onInputProblem={(problem) => report('time', problem ? 'format' : null)}
      // the field's hint and error describe the time too, then the zone
      aria-describedby={[ariaDescribedBy, zoneText ? zoneId : undefined].filter(Boolean).join(' ') || undefined}
      onValueChange={(next) => {
        if (date) onValueChange(joinDateTime(date, next ?? '', defaultTime));
        else setPendingTime(next ?? '');
      }}
    />
    {zoneText && <span className="uix-date-time-picker__zone">
      <span aria-hidden="true">{zoneText}</span>
      <span id={zoneId} className="uix-visually-hidden">{fillLabel(labels.timeZone, { zone: zoneText })}</span>
    </span>}
    {name && <input type="hidden" name={name} value={value ?? ''} disabled={disabled} />}
  </div>;
});
