/* Tiny document-scoped slot for the default shortcut registry. Display hooks (`shortcut-hooks.ts`,
 * used by Button, Tooltip, Kbd, Menu) read from this slot without statically importing
 * `shortcut-registry.ts` or `shortcut-model.ts`, so apps that do not mount shortcuts tree-shake
 * the entire registry and key-matching model out of their bundle. */
import type { ShortcutRegistry } from './shortcut-registry.js';

const registries = new WeakMap<Document, ShortcutRegistry>();
const listeners = new WeakMap<Document, Set<() => void>>();

/** The document's default shortcut registry if one has been created, else `null`. Internal. */
export function getDocumentShortcutRegistry(doc: Document): ShortcutRegistry | null {
  return registries.get(doc) ?? null;
}

/** Store the document's default shortcut registry and wake any display hooks waiting for it. Internal. */
export function setDocumentShortcutRegistry(doc: Document, registry: ShortcutRegistry): void {
  registries.set(doc, registry);
  const waiting = listeners.get(doc);
  if (waiting) {
    listeners.delete(doc);
    for (const listener of [...waiting]) listener();
  }
}

/** Subscribe to the creation of `doc`'s default shortcut registry. Internal. */
export function subscribeDocumentShortcutRegistry(doc: Document, listener: () => void): () => void {
  let set = listeners.get(doc);
  if (!set) {
    set = new Set();
    listeners.set(doc, set);
  }
  set.add(listener);
  return () => {
    set?.delete(listener);
    if (set?.size === 0) listeners.delete(doc);
  };
}
