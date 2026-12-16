/* The quiet look, SidebarIdentity, the menu header and current row, and the favourites menu on the kit
 * Menu (2.80), in jsdom. Renders the BUILT dist: run `npm run build` first. */
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { createElement as h, act, useState } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

let dom;
let createRoot;
let ui;
const EXPOSED = ['window', 'document', 'navigator', 'getComputedStyle', 'requestAnimationFrame', 'localStorage', 'IS_REACT_ACT_ENVIRONMENT'];
const expose = (name, value) => Object.defineProperty(globalThis, name, { value, configurable: true, writable: true });

before(async () => {
  dom = new JSDOM('<!doctype html><html><body></body></html>', { pretendToBeVisual: true, url: 'http://localhost/' });
  const { window } = dom;
  expose('window', window);
  expose('document', window.document);
  expose('navigator', window.navigator);
  expose('getComputedStyle', window.getComputedStyle.bind(window));
  expose('requestAnimationFrame', window.requestAnimationFrame.bind(window));
  expose('localStorage', window.localStorage);
  expose('IS_REACT_ACT_ENVIRONMENT', true);
  window.matchMedia = (query) => ({ matches: false, media: query, addEventListener() {}, removeEventListener() {} });
  const dialog = window.HTMLDialogElement.prototype;
  dialog.showModal = function showModal() { this.setAttribute('open', ''); };
  dialog.close = function close() { this.removeAttribute('open'); };
  ({ createRoot } = await import('react-dom/client'));
  ui = await import('../dist/index.js');
});

after(() => {
  dom.window.close();
  for (const name of EXPOSED) delete globalThis[name];
});

const mount = (element) => {
  const host = document.createElement('div');
  document.body.append(host);
  const root = createRoot(host);
  act(() => root.render(element));
  return { host, unmount: () => { act(() => root.unmount()); host.remove(); } };
};
const key = (k, target = document.body) => act(() => { target.dispatchEvent(new window.KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true })); });

const click = (el) => act(() => { el.click(); });
const menuOf = (host, trigger) => host.ownerDocument.getElementById(trigger.getAttribute('aria-controls'));

test('Sidebar look: opt-in, and the default markup carries no look', () => {
  assert.doesNotMatch(renderToStaticMarkup(h(ui.Sidebar, null)), /data-sidebar-look/);
  assert.doesNotMatch(renderToStaticMarkup(h(ui.Sidebar, { look: 'default' })), /data-sidebar-look/);
  assert.match(renderToStaticMarkup(h(ui.Sidebar, { look: 'quiet' })), /^<nav class="uix-sidebar" data-sidebar-look="quiet"/);
});

test('SidebarIdentity: the name once for everyone, the letter for the eye only, no control', () => {
  const full = renderToStaticMarkup(h(ui.SidebarIdentity, { name: 'šuma d.o.o.' }));
  assert.match(full, /aria-hidden="true">Š<\/span><span class="uix-sidebar__identity-name">šuma d\.o\.o\.<\/span>/);
  assert.doesNotMatch(full, /<button|<a |title=/);
  const rail = renderToStaticMarkup(h(ui.SidebarIdentity, { name: 'Acme', rail: true, mark: h('img', { src: '/l.png', alt: '' }) }));
  assert.match(rail, /data-rail="" title="Acme"><span class="uix-sidebar__identity-mark" aria-hidden="true"><img/);
  assert.match(rail, /<span class="uix-visually-hidden">Acme<\/span>/);
});

test('AccountMenu: the header describes the menu and is not a row; the open page marks row and trigger', () => {
  const { host, unmount } = mount(h(ui.AccountMenu, {
    user: { name: 'Ada Lovelace' },
    header: { title: 'Ada Lovelace', description: 'ada@example.org' },
    current: true,
    items: [h(ui.MenuItem, { key: 'p', href: '#p' }, 'Profile'), h(ui.MenuItem, { key: 's', href: '#s', current: true }, 'Settings')],
  }));
  const trigger = host.querySelector('.uix-account-menu');
  assert.equal(trigger.getAttribute('aria-current'), 'true');
  click(trigger);
  const menu = menuOf(host, trigger);
  const header = document.getElementById(menu.getAttribute('aria-describedby'));
  assert.equal(header.textContent, 'Ada Lovelaceada@example.org');
  assert.equal(document.activeElement.textContent, 'Profile', 'focus opens on the first row, past the header');
  assert.deepEqual([...menu.querySelectorAll('[aria-current="page"]')].map((e) => e.textContent), ['Settings']);
  key('ArrowUp', document.activeElement);
  assert.equal(document.activeElement.textContent, 'Settings', 'the arrows move over rows only');
  key('Escape', document.activeElement);
  assert.equal(document.activeElement, trigger);
  unmount();
});

test('a menu without a header, and a row that is not current, render as before', () => {
  const { host, unmount } = mount(h(ui.AccountMenu, { user: { name: 'A' }, items: h(ui.MenuItem, { href: '#p' }, 'Profile') }));
  const trigger = host.querySelector('.uix-account-menu');
  assert.equal(trigger.getAttribute('aria-current'), null);
  click(trigger);
  const menu = menuOf(host, trigger);
  assert.equal(menu.getAttribute('aria-describedby'), null);
  assert.equal(menu.querySelector('.uix-menu__header, [role="separator"], [aria-current]'), null);
  unmount();
});

const favourites = (onChange = () => {}) => function Harness() {
  const [ids, setIds] = useState(['a', 'b', 'c']);
  const set = (next) => { onChange(next); setIds(next); };
  return h(ui.NavFavourites, {
    items: ids.map((id) => ({ id, label: id.toUpperCase(), link: h('a', { href: `#${id}`, className: 'uix-navitem' }, id) })),
    onRemove: (id) => set(ids.filter((i) => i !== id)),
    onReorder: set,
    labels: { heading: 'Favourites', empty: 'None', moveUp: 'Up', moveDown: 'Down', remove: 'Remove {label}' },
  });
};
const trigger = (host, label) => host.querySelector(`[aria-label="${label} favourite options"]`);

test('NavFavourites: the row menu is the kit Menu (a popover, so the sidebar cannot cut it off)', () => {
  const { host, unmount } = mount(h(favourites()));
  click(trigger(host, 'A'));
  const menu = menuOf(host, trigger(host, 'A'));
  assert.equal(menu.getAttribute('popover'), 'manual');
  assert.deepEqual([...menu.querySelectorAll('[role="menuitem"]')].map((e) => e.textContent), ['Down', 'Remove A'], 'the first row has no Up');
  key('Escape', document.activeElement);
  assert.equal(document.activeElement, trigger(host, 'A'));
  unmount();
});

test('NavFavourites: focus stays with a moved row and goes to the neighbour of a removed one', () => {
  const seen = [];
  const { host, unmount } = mount(h(favourites((n) => seen.push(n.join('')))));
  click(trigger(host, 'A'));
  click(menuOf(host, trigger(host, 'A')).querySelector('[role="menuitem"]'));
  assert.equal(seen.at(-1), 'bac');
  assert.equal(document.activeElement, trigger(host, 'A'));
  click(trigger(host, 'A'));
  click([...menuOf(host, trigger(host, 'A')).querySelectorAll('[role="menuitem"]')].at(-1));
  assert.equal(seen.at(-1), 'bc');
  assert.equal(document.activeElement, trigger(host, 'C'));
  unmount();
});

test('NavFavourites: Alt+arrow on the options button moves once and does not open the menu', () => {
  const seen = [];
  const { host, unmount } = mount(h(favourites((n) => seen.push(n.join('')))));
  const alt = (k) => act(() => { trigger(host, 'A').dispatchEvent(new window.KeyboardEvent('keydown', { key: k, altKey: true, bubbles: true, cancelable: true })); });
  trigger(host, 'A').focus();
  alt('ArrowDown');
  assert.deepEqual(seen, ['bac']);
  assert.equal(trigger(host, 'A').getAttribute('aria-expanded'), 'false');
  alt('ArrowUp');
  alt('ArrowUp');
  assert.deepEqual(seen, ['bac', 'abc'], 'at the top it stays, and still opens nothing');
  assert.equal(trigger(host, 'A').getAttribute('aria-expanded'), 'false');
  unmount();
});
