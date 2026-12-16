"use client";

import { cloneElement, createContext, isValidElement, useCallback, useContext, useEffect, useId, useRef, useState } from 'react';
import type { KeyboardEvent, MouseEvent, MutableRefObject, ReactElement, ReactNode, Ref } from 'react';
import { cx } from '../cx.js';
import { Popover } from './Popover.js';
import { CheckIcon } from '../icons/components.js';
import { renderUixLink } from '../link.js';
import type { UixRenderLink } from '../link.js';
import type { Placement } from '../overlay-position.js';
import { KbdCombo, ariaKeyShortcutsFor, isKeyShortcut, useKbdPlatform } from './Kbd.js';
import { useShortcutKeys } from '../shortcut-hooks.js';
import { useHoverGlide } from '../hooks/useHoverGlide.js';
import { useUixLocale } from '../labels-context.js';
import { foldContext, textMatcher } from '../locale-text.js';
import type { KeyShortcut } from './Kbd.js';

/**
 * A menu row's `shortcut`: key names render as `KbdCombo` and give the row `aria-keyshortcuts`
 * for the viewer's platform (HAR-2031); any other node renders as given. With `shortcutId`, the
 * registered shortcut's current keys instead (none while it is not active).
 */
function useRowShortcut(shortcut: ReactNode | KeyShortcut, shortcutId?: string) {
  const platform = useKbdPlatform();
  const bound = useShortcutKeys(shortcutId);
  if (shortcutId) {
    if (!bound) return { node: null, aria: {} };
    const aria = ariaKeyShortcutsFor(bound, platform);
    return { node: <span className="uix-menu__shortcut"><KbdCombo keys={bound} platform={platform} /></span>, aria: aria ? { 'aria-keyshortcuts': aria } : {} };
  }
  if (shortcut == null) return { node: null, aria: {} };
  if (!isKeyShortcut(shortcut)) return { node: <span className="uix-menu__shortcut">{shortcut}</span>, aria: {} };
  return {
    node: <span className="uix-menu__shortcut"><KbdCombo keys={[...shortcut]} platform={platform} /></span>,
    aria: { 'aria-keyshortcuts': ariaKeyShortcutsFor([shortcut], platform) },
  };
}

interface MenuContextValue { close: (refocus: boolean) => void }
const MenuContext = createContext<MenuContextValue | null>(null);

interface MenuRadioContextValue { value: string | undefined; onValueChange?: (value: string) => void }
const MenuRadioContext = createContext<MenuRadioContextValue | null>(null);

/** `menuitem`, `menuitemradio` and `menuitemcheckbox`. */
const ITEM = '[role^="menuitem"]:not([aria-disabled="true"])';

/** `id` and `data-*` for the item's own element (HAR-1629): a stable hook for tests, journeys and analytics. */
export interface MenuItemAttributes {
  id?: string;
  [dataAttribute: `data-${string}`]: string | number | boolean | undefined;
}

const itemAttributes = (rest: Record<string, unknown>): Record<string, unknown> => {
  const out: Record<string, unknown> = {};
  for (const key of Object.keys(rest)) if (key === 'id' || key.startsWith('data-')) out[key] = rest[key];
  return out;
};

/** Who or what a menu is about, shown above its rows. */
export interface MenuHeader {
  title: ReactNode;
  /** A second line: an e-mail, an organisation. Both lines wrap, so neither is cut short. */
  description?: ReactNode;
}

export interface MenuProps {
  /**
   * The menu button, usually a `Button`. It receives `aria-haspopup="menu"`,
   * `aria-expanded`, `aria-controls` and the open/keyboard handlers.
   */
  trigger: ReactElement;
  /** `MenuItem`, `MenuItemRadio`, `MenuItemCheckbox`, `MenuRadioGroup`, `MenuGroup` and `MenuSeparator`. */
  children?: ReactNode;
  /** Controlled open state; pair with `onOpenChange`. */
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Accessible name of the menu. Default: labelled by the trigger. */
  label?: string;
  placement?: Placement;
  /**
   * An identity block above the rows (2.80): whose account, which record. It is not a row: the
   * arrow keys skip it, and it describes the menu, so a screen reader says it when the menu opens.
   */
  header?: MenuHeader;
  className?: string;
}

/**
 * A menu button with an APG menu (HAR-1359; TENSOR C1, MOTUS B-A14): ↓/↑ move, Home/End,
 * type-to-find, Enter/Space activate, Esc and Tab close, focus returns to the trigger.
 * The surface is the kit `Popover`, so it escapes clipping containers; a menu taller than
 * the viewport is capped to it and scrolls (HAR-1613).
 */
export function Menu({ trigger, children, open: controlledOpen, defaultOpen = false, onOpenChange, label, placement = 'bottom-start', header, className }: MenuProps) {
  const id = useId();
  const menuId = `${id}-menu`;
  const triggerId = `${id}-trigger`;
  const headerId = `${id}-header`;
  const triggerRef = useRef<HTMLElement | null>(null);
  const [internalOpen, setInternalOpen] = useState(defaultOpen);
  const open = controlledOpen ?? internalOpen;
  /** Which item gets focus when the menu opens. */
  const focusOnOpen = useRef<'first' | 'last'>('first');
  const typeahead = useRef({ text: '', at: 0 });
  const locale = useUixLocale();
  // one hover mark that glides from item to item under the pointer (2.60)
  const glideRef = useRef<HTMLSpanElement>(null);
  useHoverGlide(glideRef, '.uix-menu__item', open);

  const setOpen = (next: boolean) => {
    if (controlledOpen === undefined) setInternalOpen(next);
    onOpenChange?.(next);
  };
  const setOpenRef = useRef(setOpen);
  setOpenRef.current = setOpen;
  const menu = () => document.getElementById(menuId);
  const items = (): HTMLElement[] => Array.from(menu()?.querySelectorAll<HTMLElement>(ITEM) ?? []);
  const close = (refocus: boolean) => {
    setOpen(false);
    if (refocus) triggerRef.current?.focus();
  };

  useEffect(() => {
    // A new opening is a new search, including externally controlled transitions.
    typeahead.current = { text: '', at: 0 };
    const el = menu();
    if (!el) return;
    const shown = () => { try { return el.matches(':popover-open'); } catch { return false; } };
    if (!open) {
      if (shown()) { try { el.hidePopover(); } catch { /* closed */ } }
      return;
    }
    if (!shown()) { try { el.showPopover(); } catch { /* unsupported */ } }
    const list = items();
    // Opens on the checked radio item when there is one, as a native select opens on its value.
    const start = focusOnOpen.current === 'last'
      ? list[list.length - 1]
      : (list.find((item) => item.getAttribute('role') === 'menuitemradio' && item.getAttribute('aria-checked') === 'true') ?? list[0]);
    start?.focus();
    const onPointer = (event: PointerEvent) => {
      const target = event.target as Node;
      if (el.contains(target) || triggerRef.current?.contains(target)) return;
      setOpenRef.current(false);
    };
    document.addEventListener('pointerdown', onPointer, true);
    return () => document.removeEventListener('pointerdown', onPointer, true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, menuId]);

  const onMenuKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const list = items();
    const index = list.indexOf(document.activeElement as HTMLElement);
    const move = (to: number) => { event.preventDefault(); list[(to + list.length) % list.length]?.focus(); };
    if (event.key === 'ArrowDown') move(index + 1);
    else if (event.key === 'ArrowUp') move(index - 1);
    else if (event.key === 'Home') move(0);
    else if (event.key === 'End') move(list.length - 1);
    else if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); close(true); }
    else if (event.key === 'Tab') close(false);
    else if (event.key.length === 1 && /\S/.test(event.key) && !event.ctrlKey && !event.metaKey && !event.altKey) {
      const now = Date.now();
      typeahead.current = { text: now - typeahead.current.at > 600 ? event.key.toLowerCase() : typeahead.current.text + event.key.toLowerCase(), at: now };
      const start = index + (typeahead.current.text.length === 1 ? 1 : 0);
      const order = [...list.slice(start), ...list.slice(0, start)];
      // folded like every kit search: "c" reaches "Čvor", "dj" reaches "Đakovo"
      const startsWith = textMatcher(typeahead.current.text, foldContext(locale), 'startsWith');
      order.find((item) => startsWith((item.textContent ?? '').trim()))?.focus();
    }
  };

  const triggerProps = isValidElement(trigger) ? (trigger.props as Record<string, unknown>) : {};
  const existingTriggerRef = isValidElement(trigger)
    ? ((trigger as unknown as { ref?: Ref<HTMLElement> }).ref ?? (triggerProps.ref as Ref<HTMLElement> | undefined))
    : undefined;
  const setTriggerRef = useCallback((node: HTMLElement | null) => {
    triggerRef.current = node;
    if (typeof existingTriggerRef === 'function') existingTriggerRef(node);
    else if (existingTriggerRef && typeof existingTriggerRef === 'object') {
      (existingTriggerRef as MutableRefObject<HTMLElement | null>).current = node;
    }
  }, [existingTriggerRef]);
  const triggerElement = isValidElement(trigger) ? cloneElement(trigger as ReactElement<Record<string, unknown>>, {
    ref: setTriggerRef,
    id: (triggerProps.id as string | undefined) ?? triggerId,
    'aria-haspopup': 'menu',
    'aria-expanded': open,
    'aria-controls': open ? menuId : undefined,
    onClick: (event: MouseEvent<HTMLElement>) => {
      (triggerProps.onClick as ((e: MouseEvent<HTMLElement>) => void) | undefined)?.(event);
      if (event.defaultPrevented) return;
      focusOnOpen.current = 'first';
      setOpen(!open);
    },
    onKeyDown: (event: KeyboardEvent<HTMLElement>) => {
      (triggerProps.onKeyDown as ((e: KeyboardEvent<HTMLElement>) => void) | undefined)?.(event);
      if (event.defaultPrevented) return;
      if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
        event.preventDefault();
        focusOnOpen.current = event.key === 'ArrowUp' ? 'last' : 'first';
        if (open) { const list = items(); (focusOnOpen.current === 'last' ? list[list.length - 1] : list[0])?.focus(); }
        else setOpen(true);
      } else if (open && event.key === 'Escape') {
        // Focus is still here when the menu has nothing to focus (every item disabled, or none).
        event.preventDefault();
        event.stopPropagation();
        close(true);
      } else if (open && event.key === 'Tab') {
        close(false);
      }
    },
  }) : trigger;

  return (
    <MenuContext.Provider value={{ close }}>
      {triggerElement}
      <Popover
        id={menuId}
        popover="manual"
        anchor={triggerRef}
        placement={placement}
        capHeight
        role="menu"
        aria-label={label}
        aria-labelledby={label ? undefined : ((triggerProps.id as string | undefined) ?? triggerId)}
        aria-describedby={open && header ? headerId : undefined}
        className={cx('uix-menu', className)}
        onKeyDown={onMenuKeyDown}
      >
        {open ? <><span ref={glideRef} className="uix-glide" aria-hidden="true" />{header && (
          <>
            <div id={headerId} role="presentation" className="uix-menu__header">
              <span className="uix-menu__header-title">{header.title}</span>
              {header.description != null && <span className="uix-menu__header-desc">{header.description}</span>}
            </div>
            <MenuSeparator />
          </>
        )}{children}</> : null}
      </Popover>
    </MenuContext.Provider>
  );
}

export interface MenuItemProps extends MenuItemAttributes {
  children?: ReactNode;
  /** Runs on click, Enter or Space; the menu then closes and focus returns to the trigger. */
  onSelect?: () => void;
  /** A link item; it navigates instead of running `onSelect`. */
  href?: string;
  renderLink?: UixRenderLink;
  /** This row leads to the page that is open now: `aria-current="page"` and the selected fill (2.80). */
  current?: boolean;
  icon?: ReactNode;
  /**
   * The row's keyboard shortcut, at its end. Key names (`['Mod', 'D']`, `['A']`) render with
   * `KbdCombo` and set the row's `aria-keyshortcuts` for the viewer's platform (HAR-2031); any
   * other node renders as given.
   */
  shortcut?: KeyShortcut | ReactNode;
  /** The keys of a registered shortcut (`useShortcut`) instead of `shortcut`, kept in step with remaps and the character-key switch. */
  shortcutId?: string;
  tone?: 'default' | 'danger';
  disabled?: boolean;
  className?: string;
}

export function MenuItem({ children, onSelect, href, renderLink, current, icon, shortcut, shortcutId, tone = 'default', disabled, className, ...rest }: MenuItemProps) {
  const menu = useContext(MenuContext);
  const classes = cx('uix-menu__item', tone === 'danger' && 'uix-menu__item--danger', className);
  const attributes = itemAttributes(rest);
  const keys = useRowShortcut(shortcut, shortcutId);
  const body = (
    <>
      {icon != null && <span className="uix-menu__icon" aria-hidden="true">{icon}</span>}
      <span className="uix-menu__text">{children}</span>
      {keys.node}
    </>
  );
  if (href != null && !disabled) {
    return <>{renderUixLink(renderLink, { ...attributes, ...keys.aria, href, role: 'menuitem', tabIndex: -1, 'aria-current': current ? 'page' : undefined, className: classes, onClick: () => menu?.close(false), children: body })}</>;
  }
  return (
    <button
      {...attributes}
      {...keys.aria}
      type="button"
      role="menuitem"
      tabIndex={-1}
      aria-current={current ? 'page' : undefined}
      className={classes}
      aria-disabled={disabled || undefined}
      onClick={() => {
        if (disabled) return;
        onSelect?.();
        menu?.close(true);
      }}
    >
      {body}
    </button>
  );
}

interface CheckableItemProps extends MenuItemAttributes {
  children?: ReactNode;
  icon?: ReactNode;
  shortcut?: KeyShortcut | ReactNode;
  /** The keys of a registered shortcut (`useShortcut`) instead of `shortcut`, kept in step with remaps and the character-key switch. */
  shortcutId?: string;
  disabled?: boolean;
  className?: string;
}

/** One row with a check column: the shared body of `MenuItemRadio` and `MenuItemCheckbox`. */
function CheckableItem({
  role, checked, onToggle, closeOnSelect, children, icon, shortcut, shortcutId, disabled, className, ...rest
}: CheckableItemProps & { role: 'menuitemradio' | 'menuitemcheckbox'; checked: boolean; onToggle: () => void; closeOnSelect: boolean }) {
  const menu = useContext(MenuContext);
  const keys = useRowShortcut(shortcut, shortcutId);
  return (
    <button
      {...itemAttributes(rest)}
      {...keys.aria}
      type="button"
      role={role}
      aria-checked={checked}
      tabIndex={-1}
      className={cx('uix-menu__item', className)}
      aria-disabled={disabled || undefined}
      onKeyDown={(event) => {
        // APG: Space changes the state and leaves the menu open; Enter (a click) may close it.
        if (event.key !== ' ' || disabled) return;
        event.preventDefault();
        onToggle();
      }}
      onKeyUp={(event) => { if (event.key === ' ') event.preventDefault(); }}
      onClick={() => {
        if (disabled) return;
        onToggle();
        if (closeOnSelect) menu?.close(true);
      }}
    >
      <span className="uix-menu__check" aria-hidden="true">{checked && <CheckIcon />}</span>
      {icon != null && <span className="uix-menu__icon" aria-hidden="true">{icon}</span>}
      <span className="uix-menu__text">{children}</span>
      {keys.node}
    </button>
  );
}

export interface MenuRadioGroupProps {
  /** The `value` of the checked `MenuItemRadio`. */
  value?: string;
  onValueChange?: (value: string) => void;
  /** Visible group heading; it also names the group. */
  label?: ReactNode;
  /** Names the group when there is no visible `label`. */
  'aria-label'?: string;
  children?: ReactNode;
}

/** One choice out of several inside a `Menu`: wraps `MenuItemRadio` rows and holds their value (HAR-1629). */
export function MenuRadioGroup({ value, onValueChange, label, 'aria-label': ariaLabel, children }: MenuRadioGroupProps) {
  const id = useId();
  return (
    <MenuRadioContext.Provider value={{ value, onValueChange }}>
      <div role="group" aria-labelledby={label != null ? id : undefined} aria-label={label != null ? undefined : ariaLabel}>
        {label != null && <div id={id} className="uix-menu__label">{label}</div>}
        {children}
      </div>
    </MenuRadioContext.Provider>
  );
}

export interface MenuItemRadioProps extends MenuItemAttributes {
  /** Checked when it equals the surrounding `MenuRadioGroup`'s `value`. */
  value: string;
  /** For a radio item used without a `MenuRadioGroup`. */
  checked?: boolean;
  /** Runs when the item is chosen, after the group's `onValueChange`. */
  onSelect?: () => void;
  /** Close the menu after a click or Enter. Default `true`. Space never closes it. */
  closeOnSelect?: boolean;
  children?: ReactNode;
  icon?: ReactNode;
  /** Key names (`['Shift', 'W']`) or a node; see `MenuItemProps.shortcut`. */
  shortcut?: KeyShortcut | ReactNode;
  /** The keys of a registered shortcut (`useShortcut`) instead of `shortcut`, kept in step with remaps and the character-key switch. */
  shortcutId?: string;
  disabled?: boolean;
  className?: string;
}

/** A `role="menuitemradio"` row with `aria-checked` and a check mark for the current choice. */
export function MenuItemRadio({ value, checked, onSelect, closeOnSelect = true, ...rest }: MenuItemRadioProps) {
  const group = useContext(MenuRadioContext);
  return (
    <CheckableItem
      {...rest}
      role="menuitemradio"
      checked={checked ?? (group != null && group.value === value)}
      closeOnSelect={closeOnSelect}
      onToggle={() => { group?.onValueChange?.(value); onSelect?.(); }}
    />
  );
}

export interface MenuItemCheckboxProps extends MenuItemAttributes {
  checked: boolean;
  onCheckedChange?: (checked: boolean) => void;
  /** Close the menu after a click or Enter. Default `false`: several boxes are usually ticked in a row. */
  closeOnSelect?: boolean;
  children?: ReactNode;
  icon?: ReactNode;
  /** Key names (`['Shift', 'W']`) or a node; see `MenuItemProps.shortcut`. */
  shortcut?: KeyShortcut | ReactNode;
  /** The keys of a registered shortcut (`useShortcut`) instead of `shortcut`, kept in step with remaps and the character-key switch. */
  shortcutId?: string;
  disabled?: boolean;
  className?: string;
}

/** A `role="menuitemcheckbox"` row with `aria-checked`; the menu stays open while boxes are ticked. */
export function MenuItemCheckbox({ checked, onCheckedChange, closeOnSelect = false, ...rest }: MenuItemCheckboxProps) {
  return (
    <CheckableItem
      {...rest}
      role="menuitemcheckbox"
      checked={checked}
      closeOnSelect={closeOnSelect}
      onToggle={() => onCheckedChange?.(!checked)}
    />
  );
}

export interface MenuGroupProps {
  label: ReactNode;
  children?: ReactNode;
}

export function MenuGroup({ label, children }: MenuGroupProps) {
  const id = useId();
  return (
    <div role="group" aria-labelledby={id}>
      <div id={id} className="uix-menu__label">{label}</div>
      {children}
    </div>
  );
}

export function MenuSeparator() {
  return <div role="separator" className="uix-menu__sep" />;
}
