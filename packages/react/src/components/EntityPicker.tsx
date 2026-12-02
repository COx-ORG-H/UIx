"use client";

import { useEffect, useId, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { cx } from '../cx.js';
import { fillLabel } from '../fill-label.js';
import { usePluralLabel, useUixLabels } from '../labels-context.js';
import type { UixCountLabel } from '../plural.js';
import { SearchSuggest } from './SearchSuggest.js';
import type { SearchSuggestOption } from './SearchSuggest.js';

export interface EntityPickerLabels {
  /** Accessible name of the search field while picking. */
  search: string;
  loading: string;
  empty: string;
  error: string;
  retry: string;
  /** Clears the chosen record. `{title}`. */
  clear: string;
  /** Names the chosen-record button that reopens the search. `{label}`, `{title}`. */
  change: string;
  /** Shown in the field when nothing is chosen. */
  none: string;
  /** Polite count after a search. `{count}`. Takes the plural forms or a function of the count too. */
  results: UixCountLabel;
  /**
   * The last line of the list when the search found more than it returned (HAR-1648). Not an
   * option: it cannot be chosen.
   */
  more: string;
  /** Polite count when there are more matches than shown. `{count}` is the number shown. Plural-aware. */
  resultsMore: UixCountLabel;
  /**
   * Shown, with no Retry, when the search failed for good (HAR-1834): `onSearch` rejected with
   * `{ retryable: false }` (and no `message`), or `isRetryable` said no. E.g. no permission.
   */
  forbidden: string;
  /** Shown in the open list while the query is shorter than `minQueryLength`. `{count}`. Plural-aware. */
  tooShort: UixCountLabel;
  /** The same when `minQueryLength` is 1. */
  typeToSearch: string;
}

export const DEFAULT_ENTITY_PICKER_LABELS: EntityPickerLabels = {
  search: 'Search',
  loading: 'Searching…',
  empty: 'No matches.',
  error: 'Search failed.',
  retry: 'Try again',
  clear: 'Clear {title}',
  change: '{label}: {title}. Change',
  none: 'Choose…',
  results: '{count} results',
  more: 'More matches. Keep typing to narrow the search.',
  resultsMore: '{count} results shown, more match. Keep typing to narrow the search.',
  tooShort: 'Type at least {count} characters.',
  typeToSearch: 'Type to search.',
  forbidden: 'You do not have access to search these records.',
};

/** What `onSearch` may reject with when trying again cannot help (HAR-1834). */
export interface EntityPickerSearchError {
  retryable: false;
  /** Shown instead of the `forbidden` words. */
  message?: string;
}

/** What `onSearch` may resolve to when it knows its list was cut off. */
export interface EntityPickerSearchResult {
  options: readonly SearchSuggestOption[];
  /** There are more matches than `options` holds: the list ends with the `more` line. */
  hasMore?: boolean;
}

export interface EntityPickerProps {
  /** The chosen record, or null. */
  value: SearchSuggestOption | null;
  onValueChange: (next: SearchSuggestOption | null) => void;
  /**
   * Finds records for the query; a rejection shows the error state with a Retry row. Resolve
   * with the options, or with `{ options, hasMore: true }` when the list was cut off (a page of
   * 20 out of many): the list then says that more match. Reject with
   * `{ retryable: false, message? }` (an {@link EntityPickerSearchError}) when trying again
   * cannot help, e.g. no permission: the error shows without Retry.
   */
  onSearch: (query: string) => Promise<readonly SearchSuggestOption[] | EntityPickerSearchResult>;
  /** Decide from the rejection whether Retry is offered. Default: not for `{ retryable: false }`. */
  isRetryable?: (error: unknown) => boolean;
  /** Ids of the visible label that names the search field (instead of `label`). */
  'aria-labelledby'?: string;
  /** The field's name (the visible label usually comes from a surrounding `Field`). */
  label: string;
  /** Id of the control, for `Field htmlFor`/`label for`. */
  id?: string;
  /** Hidden form value: the chosen record's id. */
  name?: string;
  placeholder?: string;
  /**
   * Search only from this many characters. Default 0 (an empty query lists suggestions). Below
   * it the open list shows the `tooShort` hint instead of nothing.
   */
  minQueryLength?: number;
  /** Debounce before searching, in ms. Default 250. */
  delay?: number;
  disabled?: boolean;
  invalid?: boolean;
  /** Ids of hint/error text (from `Field`). */
  'aria-describedby'?: string;
  /** How the chosen record shows in the field. Default: title, then the last breadcrumb. */
  renderValue?: (option: SearchSuggestOption) => ReactNode;
  /** Each word defaults to `UixLabelsProvider` `entityPicker`, then to English. */
  labels?: Partial<EntityPickerLabels>;
  className?: string;
}

/**
 * A form field that holds one record found by an async search (HAR-1366; TENSOR B28/C5
 * `entity-picker.tsx`, MOTUS B-P10): the chosen record shows as the field's value with a
 * clear ×; choosing again or typing opens a `SearchSuggest` list with loading, empty and error
 * states, and Retry is a list row, so the keyboard reaches it. Stale results are ignored.
 */
export function EntityPicker({
  value, onValueChange, onSearch, isRetryable, label, id, name, placeholder, minQueryLength = 0, delay = 250, disabled, invalid,
  'aria-describedby': describedBy, 'aria-labelledby': labelledBy, renderValue, labels: labelOverrides, className,
}: EntityPickerProps) {
  const labels = { ...DEFAULT_ENTITY_PICKER_LABELS, ...useUixLabels().entityPicker, ...labelOverrides };
  const metaId = useId();
  const plural = usePluralLabel();
  const [editing, setEditing] = useState(value == null);
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<readonly SearchSuggestOption[]>([]);
  const [hasMore, setHasMore] = useState(false);
  const [status, setStatus] = useState<'idle' | 'loading' | 'done' | 'error'>('idle');
  // A failure that trying again cannot fix (HAR-1834): its words, and no Retry row.
  const [fatal, setFatal] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const latest = useRef(0);
  const latestCallbacks = useRef({ onSearch, isRetryable, forbidden: labels.forbidden });
  latestCallbacks.current = { onSearch, isRetryable, forbidden: labels.forbidden };
  const inputRef = useRef<HTMLInputElement | null>(null);
  const valueButtonRef = useRef<HTMLButtonElement>(null);
  const returnFocus = useRef(false);

  // A value set from outside closes the search.
  useEffect(() => { if (value) setEditing(false); else setEditing(true); }, [value?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    // Any change makes the search in flight stale: its answer is dropped (a query that is gone, or a
    // picker that was disabled meanwhile, never shows rows).
    const run = ++latest.current;
    // Disabled (or closed) mid-search: the search is dropped, so nothing is busy any more.
    if (!editing || disabled) { setStatus((s) => (s === 'loading' ? 'idle' : s)); return; }
    const q = query.trim();
    if (q.length < minQueryLength) { setStatus('idle'); setResults([]); setHasMore(false); return; }
    // Busy from the keystroke, not from the end of the debounce: Enter on the last answer's rows
    // must not pick one for a query that has changed.
    setStatus('loading');
    const timer = window.setTimeout(() => {
      Promise.resolve().then(() => latestCallbacks.current.onSearch(q)).then(
        (found) => {
          if (run !== latest.current) return;
          const list = 'options' in found ? found.options : found;
          setResults(list);
          setHasMore('options' in found && !!found.hasMore && list.length > 0);
          setFatal(null);
          setStatus('done');
        },
        (error: unknown) => {
          if (run !== latest.current) return;
          // `{ retryable: false, message? }` says so itself (and may bring its words); isRetryable
          // decides for any other shape, and then the words are the forbidden label, never a raw error.
          const { isRetryable: checkRetryable, forbidden } = latestCallbacks.current;
          const declared = typeof error === 'object' && error !== null && (error as { retryable?: unknown }).retryable === false;
          const retryable = checkRetryable ? checkRetryable(error) : !declared;
          const message = declared ? (error as { message?: unknown }).message : undefined;
          setFatal(retryable ? null : (typeof message === 'string' && message ? message : forbidden));
          setResults([]);
          setHasMore(false);
          setStatus('error');
        },
      );
    }, delay);
    return () => {
      latest.current += 1;
      window.clearTimeout(timer);
    };
  }, [editing, query, attempt, minQueryLength, delay, disabled]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!returnFocus.current) return;
    returnFocus.current = false;
    (editing ? inputRef.current : valueButtonRef.current)?.focus();
  }, [editing]);

  const startEditing = () => { setQuery(''); returnFocus.current = true; setEditing(true); };
  const choose = (option: SearchSuggestOption) => { onValueChange(option); returnFocus.current = true; setEditing(false); };
  // Clear starts a new search: the old query and its results go too, and the field takes focus (HAR-1834).
  const clear = () => {
    onValueChange(null);
    setQuery('');
    setResults([]);
    setHasMore(false);
    setStatus('idle');
    setFatal(null);
    returnFocus.current = true;
    setEditing(true);
  };

  const hidden = name ? <input type="hidden" name={name} value={value?.id ?? ''} /> : null;
  const tooShort = !disabled && query.trim().length < minQueryLength;

  if (!editing && value) {
    const shown = renderValue?.(value) ?? (
      <>
        <span className="uix-entity-picker__title">{value.title}</span>
        {value.meta?.length ? <span className="uix-entity-picker__meta" id={metaId}>{value.meta[value.meta.length - 1]}</span> : null}
      </>
    );
    return (
      <div className={cx('uix-entity-picker', className)} data-invalid={invalid || undefined}>
        <button
          ref={valueButtonRef}
          id={id}
          type="button"
          className="uix-input uix-entity-picker__value"
          aria-label={fillLabel(labels.change, { label, title: value.title })}
          // The meta line it shows ("Service desk") is said as its description (WCAG 2.5.3: every shown word reaches AT).
          aria-describedby={[describedBy, !renderValue && value.meta?.length ? metaId : undefined].filter(Boolean).join(' ') || undefined}
          aria-invalid={invalid || undefined}
          disabled={disabled}
          onClick={startEditing}
        >
          {value.icon != null && <span className="uix-entity-picker__icon" aria-hidden="true">{value.icon}</span>}
          <span className="uix-entity-picker__text">{shown}</span>
        </button>
        {!disabled && (
          <button type="button" className="uix-entity-picker__clear" aria-label={fillLabel(labels.clear, { title: value.title })} onClick={clear}>
            <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" aria-hidden="true"><path d="M4 4l8 8M12 4l-8 8" /></svg>
          </button>
        )}
        {hidden}
      </div>
    );
  }

  return (
    <div className={cx('uix-entity-picker', 'uix-entity-picker--editing', className)} data-invalid={invalid || undefined}
      onKeyDown={(event) => {
        if (event.nativeEvent.isComposing || event.keyCode === 229) return;
        if (event.key === 'Escape' && value && !query) {
          event.preventDefault();
          event.stopPropagation();
          returnFocus.current = true;
          setEditing(false);
        }
      }}>
      <SearchSuggest
        inputId={id}
        inputDescribedBy={describedBy}
        inputRef={inputRef}
        value={query}
        onValueChange={setQuery}
        // While the next query loads, the last answer stays in view (no blank list on a refetch).
        options={status === 'done' || status === 'loading' ? results : []}
        onSelect={(_, option) => choose(option)}
        label={`${label}. ${labels.search}`}
        inputLabelledBy={labelledBy}
        disabled={disabled}
        invalid={invalid}
        placeholder={placeholder ?? labels.none}
        loading={status === 'loading'}
        loadingLabel={labels.loading}
        empty={tooShort ? undefined : labels.empty}
        idle={tooShort ? fillLabel(minQueryLength === 1 ? labels.typeToSearch : plural(labels.tooShort, minQueryLength), { count: minQueryLength }) : undefined}
        note={status === 'done' && hasMore ? labels.more : undefined}
        error={status === 'error' ? (fatal ?? labels.error) : undefined}
        footer={status === 'error' && fatal == null ? { label: labels.retry, onSelect: () => setAttempt((n) => n + 1), keepOpen: true } : undefined}
        status={status === 'done' ? fillLabel(plural(hasMore ? labels.resultsMore : labels.results, results.length), { count: results.length }) : undefined}
        strategy="fixed"
      />
      {hidden}
    </div>
  );
}
