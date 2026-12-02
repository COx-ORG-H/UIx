/* One polite live region per page (and one per open dialog), for feedback that has no visible
 * text node of its own to announce from: a value that changed in place, a rolled-back
 * optimistic change. A live region inside a table row or a button is not possible or changes
 * the control's name, and one region per highlighted cell would flood the page. A modal
 * dialog makes everything outside it inert, so a change inside a dialog is said from a region
 * inside that dialog. Created on first use, never removed. */

const timers = new WeakMap<HTMLElement, ReturnType<typeof setTimeout>>();
const currentBatch = new WeakMap<HTMLElement, string[]>();

/** Create the polite region `announcePolite(…, from)` will use, ahead of its first message. */
export function ensureAnnouncer(from?: Element | null): void {
  liveRegion(from);
}

function liveRegion(from?: Element | null): HTMLElement | null {
  if (typeof document === 'undefined') return null;
  const dialog = from?.closest('dialog') as HTMLDialogElement | null;
  const container: HTMLElement | null = dialog?.open ? dialog : document.body;
  if (!container) return null;
  let region = container.querySelector<HTMLElement>(':scope > [data-uix-announcer]');
  if (!region) {
    region = document.createElement('div');
    region.setAttribute('role', 'status');
    region.setAttribute('aria-live', 'polite');
    region.setAttribute('aria-atomic', 'true');
    region.setAttribute('data-uix-announcer', '');
    region.className = 'uix-visually-hidden';
    container.append(region);
  }
  return region;
}

/**
 * Say `text` through a polite live region (`[data-uix-announcer]`): the page's, or the open
 * dialog's when `from` is inside one. The region is cleared first and filled on the next task,
 * so the same words twice are spoken twice; multiple messages arriving in the same synchronous
 * task are coalesced in order rather than dropping earlier ones.
 */
export function announcePolite(text: string, from?: Element | null): void {
  const el = liveRegion(from);
  if (!el) return;
  const trimmed = text.trim();
  if (!trimmed) return;
  let batch = currentBatch.get(el);
  if (!batch) {
    batch = [trimmed];
    currentBatch.set(el, batch);
    queueMicrotask(() => {
      if (currentBatch.get(el) === batch) currentBatch.delete(el);
    });
  } else if (!batch.includes(trimmed)) {
    batch.push(trimmed);
  }
  const message = batch.join(' ');
  clearTimeout(timers.get(el));
  el.textContent = '';
  // the next task, not a microtask: screen readers need an empty region to notice the change
  timers.set(el, setTimeout(() => {
    timers.delete(el);
    if (currentBatch.get(el) === batch) currentBatch.delete(el);
    el.textContent = message;
  }, 0));
}
