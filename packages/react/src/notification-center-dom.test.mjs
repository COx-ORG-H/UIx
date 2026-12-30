/* NotificationCenter (PERSOx HAR-4196) — bell button with host-owned unread count badge and
 * non-modal panel with keyboard navigation, error/loading/empty states, and locale labels.
 * Renders the BUILT dist — run `npm run build` first; CI does. */
import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import { createElement as h, act } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { JSDOM } from 'jsdom';
import { NotificationCenter, UixLabelsProvider } from '../dist/index.js';
import { bs } from '../dist/locales/bs.js';

let dom;
let createRoot;
const expose = (name, value) => Object.defineProperty(globalThis, name, { value, configurable: true, writable: true });

before(async () => {
  dom = new JSDOM('<!doctype html><html><body></body></html>', { pretendToBeVisual: true });
  expose('window', dom.window);
  expose('document', dom.window.document);
  expose('navigator', dom.window.navigator);
  expose('KeyboardEvent', dom.window.KeyboardEvent);
  expose('getComputedStyle', dom.window.getComputedStyle.bind(dom.window));
  expose('IS_REACT_ACT_ENVIRONMENT', true);
  ({ createRoot } = await import('react-dom/client'));
});

after(() => {
  dom.window.close();
  for (const name of ['window', 'document', 'navigator', 'KeyboardEvent', 'getComputedStyle', 'IS_REACT_ACT_ENVIRONMENT']) delete globalThis[name];
});

const ITEMS = [
  { id: 'n1', title: 'Leave request approved', time: '5 min ago', unread: true, href: '#leave-1' },
  { id: 'n2', title: 'Payroll slip ready', time: '2 h ago', unread: false },
  { id: 'n3', title: 'Document requires signature', time: '1 d ago', unread: true },
];

test('NotificationCenter badge hides at zero and shows 99+ above 99', () => {
  const zero = renderToStaticMarkup(h(NotificationCenter, { count: 0, items: [], status: 'idle' }));
  assert.doesNotMatch(zero, /uix-notif-center__badge/);

  const over = renderToStaticMarkup(h(NotificationCenter, { count: 120, items: ITEMS, status: 'idle' }));
  assert.match(over, /class="uix-notif-center__badge"[^>]*>99\+</);
  assert.match(over, /aria-label="Notifications, 120 unread"/);
});

test('NotificationCenter error shows retry and not the empty text', () => {
  const host = document.createElement('div');
  document.body.append(host);
  const root = createRoot(host);
  let retried = 0;
  act(() => {
    root.render(h(NotificationCenter, {
      count: 0,
      items: [],
      status: 'error',
      onRetry: () => { retried += 1; },
    }));
  });
  act(() => host.querySelector('.uix-notif-center__trigger').click());
  const text = host.textContent;
  assert.ok(text.includes('Could not load notifications.'), text);
  assert.ok(!text.includes('No notifications'), 'error must not render the empty text');
  const retry = host.querySelector('.uix-notif-center__retry');
  assert.ok(retry);
  act(() => retry.click());
  assert.equal(retried, 1);
  act(() => root.unmount());
  host.remove();
});

test('NotificationCenter escape closes and returns focus to bell, arrow keys move between items, unread announces label', () => {
  const host = document.createElement('div');
  document.body.append(host);
  const root = createRoot(host);
  const selected = [];
  act(() => {
    root.render(h(NotificationCenter, {
      count: 2,
      items: ITEMS,
      status: 'idle',
      onItemSelect: (item) => selected.push(item.id),
    }));
  });
  const bell = host.querySelector('.uix-notif-center__trigger');
  act(() => bell.click());
  assert.equal(bell.getAttribute('aria-expanded'), 'true');
  const dialog = host.querySelector('[role="dialog"]');
  assert.ok(dialog, 'panel renders as a dialog');

  const controls = host.querySelectorAll('.uix-notif-center__item-control');
  assert.equal(controls.length, 3);
  assert.equal(controls[0].tagName, 'A');
  assert.equal(controls[1].tagName, 'BUTTON');
  assert.ok(controls[0].textContent.includes('unread: '), 'unread item announces unread label');
  assert.ok(!controls[1].textContent.includes('unread: '), 'read item does not announce unread');

  controls[0].focus();
  const list = host.querySelector('.uix-notif-center__list');
  act(() => { list.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true })); });
  assert.equal(document.activeElement, controls[1]);
  act(() => { list.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true })); });
  assert.equal(document.activeElement, controls[2]);
  act(() => { list.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowUp', bubbles: true })); });
  assert.equal(document.activeElement, controls[1]);

  act(() => { controls[1].click(); });
  assert.deepEqual(selected, ['n2']);

  act(() => { document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); });
  assert.equal(host.querySelector('[role="dialog"]'), null);
  assert.equal(bell.getAttribute('aria-expanded'), 'false');
  assert.equal(document.activeElement, bell);

  act(() => root.unmount());
  host.remove();
});

test('NotificationCenter reads Bosnian labels from UixLabelsProvider', () => {
  const host = document.createElement('div');
  document.body.append(host);
  const root = createRoot(host);
  act(() => {
    root.render(h(UixLabelsProvider, { labels: bs }, h(NotificationCenter, {
      count: 3,
      items: ITEMS,
      status: 'idle',
      onMarkAllRead: () => {},
    })));
  });
  const bell = host.querySelector('.uix-notif-center__trigger');
  assert.equal(bell.getAttribute('aria-label'), 'Obavijesti, 3 nepročitano');
  act(() => bell.click());
  assert.ok(host.textContent.includes('Označi sve kao pročitano'), host.textContent);
  assert.ok(host.textContent.includes('nepročitano: '), host.textContent);
  act(() => root.unmount());
  host.remove();
});

test('NotificationCenter focuses dialog on open, uses latest onOpenChange, and ignores unrelated or handled Escape', () => {
  const host = document.createElement('div');
  const outside = document.createElement('button');
  outside.type = 'button';
  outside.textContent = 'Outside action';
  document.body.append(host, outside);
  const root = createRoot(host);
  const firstCalls = [];
  const secondCalls = [];

  act(() => {
    root.render(h(NotificationCenter, {
      count: 0,
      items: [],
      status: 'idle',
      onOpenChange: (open) => firstCalls.push(open),
    }));
  });

  const bell = host.querySelector('.uix-notif-center__trigger');
  act(() => bell.click());
  const dialog = host.querySelector('[role="dialog"]');
  assert.ok(dialog);
  assert.equal(document.activeElement, dialog, 'empty dialog receives initial focus');
  assert.deepEqual(firstCalls, [true]);

  // Rerender with a new onOpenChange handler while open.
  act(() => {
    root.render(h(NotificationCenter, {
      count: 0,
      items: [],
      status: 'idle',
      onOpenChange: (open) => secondCalls.push(open),
    }));
  });

  // Escape while focus is on an unrelated outside control must not close or steal focus.
  outside.focus();
  act(() => { outside.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); });
  assert.ok(host.querySelector('[role="dialog"]'), 'outside Escape leaves panel open');
  assert.equal(document.activeElement, outside, 'outside Escape does not steal focus');

  // An already-handled Escape inside the dialog must be respected.
  dialog.focus();
  const prevented = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true });
  prevented.preventDefault();
  act(() => { dialog.dispatchEvent(prevented); });
  assert.ok(host.querySelector('[role="dialog"]'), 'defaultPrevented Escape leaves panel open');

  // Unhandled Escape inside the dialog closes using the latest callback and restores focus to bell.
  act(() => { dialog.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })); });
  assert.equal(host.querySelector('[role="dialog"]'), null);
  assert.deepEqual(firstCalls, [true], 'stale onOpenChange must not be invoked');
  assert.deepEqual(secondCalls, [false], 'latest onOpenChange is invoked');
  assert.equal(document.activeElement, bell);

  act(() => root.unmount());
  host.remove();
  outside.remove();
});

test('NotificationCenter restores focus to the panel when Retry unmounts the focused button so Escape still closes', () => {
  const host = document.createElement('div');
  document.body.append(host);
  const root = createRoot(host);
  let status = 'error';
  let items = [];
  const renderTree = () => {
    root.render(h(NotificationCenter, {
      count: items.length,
      items,
      status,
      onRetry: () => {
        status = 'idle';
        items = ITEMS;
        renderTree();
      },
    }));
  };
  act(renderTree);

  const bell = host.querySelector('.uix-notif-center__trigger');
  act(() => bell.click());
  const retry = host.querySelector('.uix-notif-center__retry');
  assert.ok(retry);
  retry.focus();
  assert.equal(document.activeElement, retry);

  act(() => retry.click());
  const dialog = host.querySelector('[role="dialog"]');
  assert.ok(dialog);
  assert.equal(document.activeElement, dialog, 'focus returns to dialog after Retry unmounts');

  act(() => { document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })); });
  assert.equal(host.querySelector('[role="dialog"]'), null, 'Escape closes dialog after Retry');
  assert.equal(document.activeElement, bell);

  act(() => root.unmount());
  host.remove();
});
