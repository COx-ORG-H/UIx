"use client";

import { cloneElement, isValidElement, useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { KeyboardEvent, MouseEvent, ReactElement, ReactNode } from 'react';
import { cx } from '../cx.js';
import { Popover } from './Popover.js';
import type { Placement } from '../overlay-position.js';
import {
  DEFAULT_RECENT_KEY, emojiGridMove, emojiGroupsOf, loadEmojiData, pushRecentEmoji, readRecentEmoji, searchEmoji,
} from '../emoji-model.js';
import type { EmojiData, EmojiDataLoader, EmojiLocale } from '../emoji-model.js';
import { normalizeEmojiImageBaseUrl } from '../emoji-image.js';
import { useEmojiRenderer } from './EmojiGlyph.js';

export interface EmojiPickerLabels {
  /** Accessible name of the picker dialog. */
  dialog: string;
  /** Search field label and placeholder. */
  search: string;
  /** Heading of the recently-used section. */
  recent: string;
  /** Heading of the quick-pick section. */
  quickPicks: string;
  /** Accessible name of the category navigation. */
  categories: string;
  /** Shown when a search matches nothing. */
  noResults: string;
  /** Shown while the emoji data loads. */
  loading: string;
  /** Shown when the emoji data cannot be loaded. */
  loadFailed: string;
}

export const DEFAULT_EMOJI_PICKER_LABELS: EmojiPickerLabels = {
  dialog: 'Choose an emoji',
  search: 'Search emoji',
  recent: 'Recently used',
  quickPicks: 'Frequently used',
  categories: 'Emoji categories',
  noResults: 'No emoji found',
  loading: 'Loading emoji…',
  loadFailed: 'Emoji could not be loaded.',
};

export interface EmojiPickerProps {
  /** Called with the chosen emoji as Unicode text. The picker then closes. */
  onSelect: (emoji: string) => void;
  /** The button that opens the picker. It receives `aria-haspopup`, `aria-expanded` and a click handler. */
  trigger: ReactElement;
  labels?: Partial<EmojiPickerLabels>;
  /** Language of emoji names and search terms. Default `'en'`. */
  locale?: EmojiLocale;
  /** Emoji shown first, before recents and categories. */
  quickPicks?: ReadonlyArray<string>;
  /**
   * Same-origin folder of fallback PNGs for emoji this device cannot draw (see
   * `emojiImageFileName` for the naming). Unset = native emoji only.
   */
  emojiImageBaseUrl?: string;
  /**
   * Replace the emojibase loader (tests, or another bundled dataset). The default loads
   * a bundled chunk through dynamic `import()`; it never fetches a URL.
   */
  loadData?: EmojiDataLoader;
  /** localStorage key for recently used emoji. */
  recentStorageKey?: string;
  placement?: Placement;
  /** Open the popover immediately on mount (used by lazy triggers). */
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  className?: string;
}

/** Fixed column count; the CSS grid uses the same number. */
export const EMOJI_GRID_COLUMNS = 8;

/** Number of fallback emoji canvas probes per visible section per animation frame. */
const EMOJI_PROBE_BATCH = 64;

interface Section {
  key: string;
  title: string;
  emojis: ReadonlyArray<string>;
}

// useLayoutEffect warns during SSR; fall back to useEffect on the server.
const useIsomorphicLayoutEffect = typeof document !== 'undefined' ? useLayoutEffect : useEffect;

/**
 * Scroll the grid (and only the grid) so `cell` is visible below the sticky section heading.
 * `focus()` / `scrollIntoView()` would also scroll the page when the popover sticks out of it.
 */
function revealInGrid(grid: HTMLElement, cell: HTMLElement): void {
  const g = grid.getBoundingClientRect();
  const c = cell.getBoundingClientRect();
  const top = g.top + (parseFloat(getComputedStyle(grid).scrollPaddingTop) || 0);
  if (c.top < top) grid.scrollTop -= top - c.top;
  else if (c.bottom > g.bottom) grid.scrollTop += c.bottom - g.bottom;
}

/**
 * Emoji picker in a native popover: search, quick picks, recently used and the
 * Unicode categories, with names in English or German. The emoji dataset loads on
 * first open. The grid is one tab stop; arrow keys, Home and End move within it.
 * The picker is one size in every state (loading, searching, failed), so it keeps the
 * side it opened on; it stays attached to its trigger while the page scrolls and
 * closes once the trigger is scrolled out of view.
 */
export function EmojiPicker({
  onSelect, trigger, labels: labelOverrides, locale = 'en', quickPicks, loadData = loadEmojiData,
  recentStorageKey = DEFAULT_RECENT_KEY, placement = 'bottom-start', defaultOpen = false, onOpenChange, className, emojiImageBaseUrl,
}: EmojiPickerProps) {
  const hasEmojiImages = useMemo(() => normalizeEmojiImageBaseUrl(emojiImageBaseUrl) !== undefined, [emojiImageBaseUrl]);
  const renderEmoji = useEmojiRenderer(emojiImageBaseUrl);
  const labels = { ...DEFAULT_EMOJI_PICKER_LABELS, ...labelOverrides };
  const id = useId();
  const popoverId = `${id}-picker`;
  const anchorRef = useRef<HTMLSpanElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const gridRef = useRef<HTMLDivElement>(null);
  const pointerWasOpen = useRef<boolean | null>(null);
  /** The popover is closing because its trigger scrolled out of view. */
  const closedByAnchor = useRef(false);
  /** A category chosen during a search: shown once the search is cleared. */
  const pendingJump = useRef<string | null>(null);
  const [open, setOpen] = useState(false);
  const [data, setData] = useState<EmojiData | null>(null);
  const [failed, setFailed] = useState(false);
  const [query, setQuery] = useState('');
  const [recent, setRecent] = useState<string[]>([]);
  const [active, setActive] = useState(0);
  const [visibleSections, setVisibleSections] = useState<ReadonlySet<string>>(() => new Set());
  const [probeBudget, setProbeBudget] = useState<ReadonlyMap<string, number>>(() => new Map());

  const popoverEl = () => (typeof document === 'undefined' ? null : document.getElementById(popoverId));
  const isOpen = (el: Element | null | undefined): boolean => {
    try { return !!el?.matches(':popover-open'); } catch { return false; }
  };

  useEffect(() => {
    const el = popoverEl();
    if (!el) return;
    const onToggle = (event: Event) => {
      const { newState } = event as Event & { newState?: string };
      const nowOpen = newState ? newState === 'open' : isOpen(el);
      setOpen(nowOpen);
      onOpenChange?.(nowOpen);
      if (nowOpen) {
        closedByAnchor.current = false;
        pendingJump.current = null;
        setRecent(readRecentEmoji(recentStorageKey));
        setQuery('');
        setActive(0);
        setVisibleSections(new Set());
        setProbeBudget(new Map());
        requestAnimationFrame(() => searchRef.current?.focus({ preventScroll: true }));
      } else if (closedByAnchor.current) {
        // The trigger scrolled away: leave focus with the page, never pull it (and the page) back.
        closedByAnchor.current = false;
      } else if (el.contains(document.activeElement) || document.activeElement === document.body) {
        focusTrigger();
      }
    };
    el.addEventListener('toggle', onToggle);
    if (defaultOpen && !isOpen(el)) el.showPopover();
    return () => el.removeEventListener('toggle', onToggle);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [popoverId, recentStorageKey, onOpenChange]);

  useEffect(() => {
    if (!open || data?.locale === locale) return;
    let live = true;
    setFailed(false);
    loadData(locale).then(
      (loaded) => { if (live) setData(loaded); },
      () => { if (live) setFailed(true); },
    );
    return () => { live = false; };
  }, [open, locale, loadData, data?.locale]);

  const focusTrigger = () => {
    const el = anchorRef.current?.querySelector<HTMLElement>('button, [href], [tabindex]');
    el?.focus();
  };

  const hide = () => {
    const el = popoverEl();
    if (el && isOpen(el)) el.hidePopover();
  };

  /** Base category sections memoized separately from quick picks and recents. */
  const categorySections: Section[] = useMemo(() => {
    if (!data) return [];
    const byGroup = emojiGroupsOf(data);
    return data.groups.map((group, index) => ({
      key: group.key,
      title: group.name,
      emojis: byGroup[index] ?? [],
    }));
  }, [data]);

  /** Quick picks, recents and the categories: the grid without a search, and the category bar. */
  const browseSections: Section[] = useMemo(() => {
    const list: Section[] = [];
    if (quickPicks?.length) list.push({ key: 'quick', title: labels.quickPicks, emojis: [...new Set(quickPicks)] });
    if (recent.length) list.push({ key: 'recent', title: labels.recent, emojis: recent });
    if (categorySections.length) list.push(...categorySections);
    return list;
  }, [categorySections, quickPicks, recent, labels.quickPicks, labels.recent]);

  const sections: Section[] = useMemo(() => {
    if (!query.trim()) return browseSections;
    return data ? [{ key: 'results', title: labels.search, emojis: searchEmoji(data, query).map((e) => e.emoji) }] : [];
  }, [query, data, browseSections, labels.search]);

  const flat = useMemo(() => sections.flatMap((s) => s.emojis), [sections]);
  const sectionStart = useMemo(() => {
    const starts = new Map<string, number>();
    let at = 0;
    for (const section of sections) { starts.set(section.key, at); at += section.emojis.length; }
    return starts;
  }, [sections]);
  const activeIndex = Math.min(active, Math.max(flat.length - 1, 0));

  const activeSectionKey = useMemo(() => {
    let at = 0;
    for (const section of sections) {
      if (activeIndex < at + section.emojis.length) return section.key;
      at += section.emojis.length;
    }
    return undefined;
  }, [sections, activeIndex]);

  const firstSectionKey = sections[0]?.key;
  const isSectionVisible = useCallback((key: string): boolean =>
    key === 'quick' || key === 'recent' || key === 'results' || key === firstSectionKey || key === activeSectionKey || visibleSections.has(key),
  [firstSectionKey, activeSectionKey, visibleSections]);

  // Observe sections near the grid viewport so offscreen categories defer canvas probing when emojiImageBaseUrl is set.
  useEffect(() => {
    if (!open || !hasEmojiImages) return undefined;
    const grid = gridRef.current;
    if (!grid || typeof IntersectionObserver === 'undefined') return undefined;
    const observer = new IntersectionObserver(
      (entries) => {
        const entered: string[] = [];
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const key = (entry.target as HTMLElement).dataset.section;
          if (key) entered.push(key);
        }
        if (entered.length === 0) return;
        setVisibleSections((prev) => {
          let changed = false;
          for (const key of entered) if (!prev.has(key)) { changed = true; break; }
          if (!changed) return prev;
          const next = new Set(prev);
          for (const key of entered) next.add(key);
          return next;
        });
      },
      { root: grid, rootMargin: '200px 0px' },
    );
    for (const el of Array.from(grid.querySelectorAll<HTMLElement>('[data-section]'))) observer.observe(el);
    return () => observer.disconnect();
  }, [open, hasEmojiImages, sections]);

  // Spread canvas readbacks across animation frames for large visible sections instead of blocking on open.
  useEffect(() => {
    if (!open || !hasEmojiImages || typeof requestAnimationFrame === 'undefined') return undefined;
    const pending = sections.find((s) => isSectionVisible(s.key) && (probeBudget.get(s.key) ?? EMOJI_PROBE_BATCH) < s.emojis.length);
    if (!pending) return undefined;
    const frame = requestAnimationFrame(() => {
      setProbeBudget((prev) => {
        const current = prev.get(pending.key) ?? EMOJI_PROBE_BATCH;
        if (current >= pending.emojis.length) return prev;
        const next = new Map(prev);
        next.set(pending.key, current + EMOJI_PROBE_BATCH);
        return next;
      });
    });
    return () => cancelAnimationFrame(frame);
  }, [open, hasEmojiImages, sections, isSectionVisible, probeBudget]);

  const choose = (emoji: string) => {
    setRecent(pushRecentEmoji(emoji, recentStorageKey));
    onSelect(emoji);
    hide();
  };

  const focusCell = useCallback((index: number, reveal = true) => {
    setActive(index);
    const find = () => gridRef.current?.querySelector<HTMLButtonElement>(`[data-emoji-index="${index}"]`);
    // Focus without letting the browser scroll anything; the grid alone scrolls to the cell.
    const move = (cell: HTMLButtonElement) => {
      cell.focus({ preventScroll: true });
      if (reveal && gridRef.current) revealInGrid(gridRef.current, cell);
    };
    // Move now when the cell is rendered, so a fast Enter acts on it; otherwise after the next render.
    const cell = find();
    if (cell) move(cell);
    else requestAnimationFrame(() => { const later = find(); if (later) move(later); });
  }, []);

  /** Scroll the grid (never the page) to a section's heading and focus its first emoji. */
  const showSection = (key: string) => {
    const grid = gridRef.current;
    const section = grid?.querySelector<HTMLElement>(`[data-section="${key}"]`);
    if (!grid || !section) return;
    if (hasEmojiImages) {
      setVisibleSections((prev) => (prev.has(key) ? prev : new Set(prev).add(key)));
    }
    grid.scrollTop += section.getBoundingClientRect().top - grid.getBoundingClientRect().top;
    const start = sectionStart.get(key);
    if (start !== undefined) focusCell(start, false);
  };

  const onCategory = (key: string) => {
    if (!query.trim()) {
      showSection(key);
      return;
    }
    // Choosing a category ends the search; the section is shown once the categories are back.
    pendingJump.current = key;
    setQuery('');
    setActive(0);
  };

  useIsomorphicLayoutEffect(() => {
    const key = pendingJump.current;
    if (key === null || query.trim()) return;
    pendingJump.current = null;
    showSection(key);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query, sections]);

  const onGridKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const target = event.target as HTMLElement;
    const index = Number(target.dataset.emojiIndex ?? -1);
    if (index < 0) return;
    const next = emojiGridMove(index, event.key, flat.length, EMOJI_GRID_COLUMNS);
    if (event.key === 'ArrowUp' && next === null) {
      event.preventDefault();
      searchRef.current?.focus({ preventScroll: true });
      return;
    }
    if (next === null) return;
    event.preventDefault();
    focusCell(next);
  };

  const onSearchKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    // A search field consumes Escape to clear itself; in the picker Escape always closes.
    if (event.key === 'Escape') {
      event.preventDefault();
      hide();
    } else if (event.key === 'ArrowDown' && flat.length) {
      event.preventDefault();
      focusCell(0);
    } else if (event.key === 'Enter' && query.trim() && flat[0]) {
      event.preventDefault();
      choose(flat[0]);
    }
  };

  const toggleFromTrigger = (event: MouseEvent<HTMLElement>) => {
    const el = popoverEl();
    if (!el || event.defaultPrevented) return;
    const was = pointerWasOpen.current;
    pointerWasOpen.current = null;
    // A pointer press outside an open auto popover already closed it (light dismiss).
    if (was === true) return;
    if (isOpen(el)) el.hidePopover();
    else el.showPopover();
  };

  const triggerProps = isValidElement(trigger) ? (trigger.props as Record<string, unknown>) : {};
  const triggerEl = isValidElement(trigger)
    ? cloneElement(trigger as ReactElement<Record<string, unknown>>, {
        'aria-haspopup': 'dialog',
        'aria-expanded': open,
        'aria-controls': popoverId,
        onPointerDown: (event: MouseEvent<HTMLElement>) => {
          pointerWasOpen.current = isOpen(popoverEl());
          (triggerProps.onPointerDown as ((e: MouseEvent<HTMLElement>) => void) | undefined)?.(event);
        },
        onClick: (event: MouseEvent<HTMLElement>) => {
          (triggerProps.onClick as ((e: MouseEvent<HTMLElement>) => void) | undefined)?.(event);
          toggleFromTrigger(event);
        },
      })
    : trigger;

  const names = data?.names;
  let offset = 0;
  const status: ReactNode = failed
    ? labels.loadFailed
    : !data && open
      ? labels.loading
      : query.trim() && data && flat.length === 0
        ? labels.noResults
        : '';

  return (
    <span ref={anchorRef} className={cx('uix-emoji-picker__anchor', className)}>
      {triggerEl}
      <Popover
        id={popoverId}
        anchor={anchorRef}
        placement={placement}
        className="uix-emoji-picker-popover"
        role="dialog"
        aria-label={labels.dialog}
        closeWhenAnchorHidden
        onAnchorHidden={() => { closedByAnchor.current = true; }}
      >
        {open ? (
          <div className="uix-emoji-picker uix-emoji-picker--full" lang={locale}>
            <input
              ref={searchRef}
              type="search"
              className="uix-input uix-emoji-picker__search"
              aria-label={labels.search}
              placeholder={labels.search}
              value={query}
              onChange={(event) => { setQuery(event.target.value); setActive(0); }}
              onKeyDown={onSearchKeyDown}
              autoComplete="off"
              spellCheck={false}
            />
            {/* Always rendered at its fixed height, so the picker never changes size (and never
                re-places itself) when the data arrives or a search starts. */}
            <div
              className="uix-emoji-picker__nav"
              role={data ? 'group' : undefined}
              aria-label={data ? labels.categories : undefined}
            >
              {data ? browseSections.map((section) => (
                <button
                  key={section.key}
                  type="button"
                  className="uix-emoji-picker__nav-btn"
                  aria-label={section.title}
                  title={section.title}
                  onClick={() => onCategory(section.key)}
                >
                  <span aria-hidden="true">{section.emojis[0] ? renderEmoji(section.emojis[0]) : null}</span>
                </button>
              )) : null}
            </div>
            <div className="uix-emoji-picker__grid" ref={gridRef} onKeyDown={onGridKeyDown}>
              {sections.map((section) => {
                const start = offset;
                offset += section.emojis.length;
                if (!section.emojis.length) return null;
                const headingId = `${id}-${section.key}`;
                const sectionVisible = !hasEmojiImages || isSectionVisible(section.key);
                const sectionLimit = probeBudget.get(section.key) ?? EMOJI_PROBE_BATCH;
                return (
                  <section key={section.key} className="uix-emoji-picker__section" data-section={section.key} aria-labelledby={headingId}>
                    <h3 id={headingId} className="uix-emoji-picker__heading">{section.title}</h3>
                    <div className="uix-emoji-picker__cells" role="group" aria-labelledby={headingId}>
                      {section.emojis.map((emoji, i) => {
                        const index = start + i;
                        const shouldProbe = !hasEmojiImages || (sectionVisible && (i < sectionLimit || Math.abs(index - activeIndex) < EMOJI_PROBE_BATCH / 2));
                        return (
                          <button
                            key={`${section.key}-${emoji}`}
                            type="button"
                            className="uix-emoji-picker__btn"
                            data-emoji-index={index}
                            tabIndex={index === activeIndex ? 0 : -1}
                            aria-label={names?.get(emoji) ?? emoji}
                            title={names?.get(emoji)}
                            onClick={() => choose(emoji)}
                            onFocus={() => setActive(index)}
                          >
                            {shouldProbe ? renderEmoji(emoji) : emoji}
                          </button>
                        );
                      })}
                    </div>
                  </section>
                );
              })}
              {/* Inside the fixed-height grid: loading, failure and "no results" add no height. */}
              <p className="uix-emoji-picker__status" role="status">{status}</p>
            </div>
          </div>
        ) : null}
      </Popover>
    </span>
  );
}
