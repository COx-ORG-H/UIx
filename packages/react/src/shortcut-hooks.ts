"use client";

/* The registry lookups every display component shares (KbdCombo, ShortcutHint, Menu, Tooltip,
 * CommandPalette): which registry is in force here and what keys a command has now. Kept apart from
 * components/Shortcuts.tsx so Kbd.tsx can read the registry without importing the sheet. */
import { createContext, useContext, useEffect, useState, useSyncExternalStore } from 'react';
import type { KeySequence, ShortcutPreferenceValues } from './shortcut-model.js';
import type { KeyShortcut } from './components/Kbd.js';
import type { ShortcutRegistry, ShortcutRegistrySnapshot, ShortcutScopeRef } from './shortcut-registry.js';
import { getDocumentShortcutRegistry, subscribeDocumentShortcutRegistry } from './shortcut-registry-slot.js';

/** The `ShortcutProvider`'s registry; `null` outside one. Internal. */
export const ShortcutRegistryContext = createContext<ShortcutRegistry | null>(null);
/** The nearest `ShortcutScope`; `null` outside one (global). Internal. */
export const ShortcutScopeContext = createContext<ShortcutScopeRef | null>(null);

// Inlined so display hooks do not pull `shortcut-model.ts` into Button/Tooltip/Kbd bundles.
const EMPTY_PREFERENCES: ShortcutPreferenceValues = { characterKeys: 'on', overrides: {} };
const EMPTY: ShortcutRegistrySnapshot = { version: -1, preferences: EMPTY_PREFERENCES, pending: null };
const noSubscription = () => () => {};
const emptySnapshot = () => EMPTY;
const subscribeDefaultRegistry = (onChange: () => void) =>
  typeof document === 'undefined' ? () => {} : subscribeDocumentShortcutRegistry(document, onChange);
const readDefaultRegistry = () =>
  typeof document === 'undefined' ? null : getDocumentShortcutRegistry(document);
const noRegistry = () => null;

/**
 * The provider's registry, else the document's default one if created (waking up once one is
 * registered); `null` on the server or before any shortcut is registered. With `needed = false`
 * (a hint with literal keys) no slot subscription is attached. Internal.
 */
export function useShortcutRegistryInstance(needed = true): ShortcutRegistry | null {
  const own = useContext(ShortcutRegistryContext);
  const watch = needed && !own && typeof document !== 'undefined';
  const fallback = useSyncExternalStore(
    watch ? subscribeDefaultRegistry : noSubscription,
    watch ? readDefaultRegistry : noRegistry,
    noRegistry,
  );
  return own ?? fallback;
}

/** Re-render on every registry change. The server and the hydrating render see an empty registry. Internal. */
export function useShortcutSnapshot(registry: ShortcutRegistry | null): ShortcutRegistrySnapshot {
  return useSyncExternalStore(registry ? registry.subscribe : noSubscription, registry ? registry.getSnapshot : emptySnapshot, emptySnapshot);
}

const subscribeFocus = (onChange: () => void) => {
  document.addEventListener('focusin', onChange);
  document.addEventListener('focusout', onChange);
  return () => {
    document.removeEventListener('focusin', onChange);
    document.removeEventListener('focusout', onChange);
  };
};
const focused = () => (typeof document === 'undefined' ? null : document.activeElement);
const nothing = () => null;

/**
 * The keys a registered command answers to where the hint is, after the person's remaps and the
 * character-key switch: `null` when nothing under that id is registered and active there (so a
 * hint for a switched-off key disappears with the key, and a hint for a scoped command shows
 * nothing outside its scope). `near` is the hint's own element; without it the hint follows focus.
 * Use it to show a command's keys in your own UI.
 */
export function useShortcutKeys(id: string | null | undefined, near?: () => Element | null): KeySequence | null {
  const registry = useShortcutRegistryInstance(!!id);
  const snapshot = useShortcutSnapshot(registry);
  // Without its own element, the hint follows focus: a move into or out of a scope re-renders it.
  const followsFocus = !!id && !near;
  const focus = useSyncExternalStore(followsFocus ? subscribeFocus : noSubscription, followsFocus ? focused : nothing, nothing);
  // With its own element, read once more after mount, when the element exists.
  const [, settle] = useState(0);
  const anchored = !!id && !!near;
  useEffect(() => { if (anchored) settle((n) => n + 1); }, [anchored]);
  if (!registry || !id || snapshot.version < 0) return null;
  return registry.keysFor(id, near ? near() : focus);
}

/**
 * The keys a display shows: the registry's for `shortcutId` (nothing when that command is not
 * active), else the literal `keys`. Internal.
 */
export function useDisplayedShortcut(keys: KeyShortcut | KeySequence | null | undefined, shortcutId?: string | null, near?: () => Element | null): KeySequence | null {
  const bound = useShortcutKeys(shortcutId, near);
  if (shortcutId) return bound;
  return toSequence(keys);
}

/** A chord or a sequence as a sequence; `null` for nothing. Internal. */
export function toSequence(keys: KeyShortcut | KeySequence | null | undefined): KeySequence | null {
  if (!keys || keys.length === 0) return null;
  if (keys.every((part) => typeof part === 'string')) return [keys as KeyShortcut];
  if (keys.every((part) => Array.isArray(part) && part.length > 0)) return keys as KeySequence;
  return null;
}
