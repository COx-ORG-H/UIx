/* Area orientation (UIx 2.79): AreaMark, NavGroup area/moduleTone alias, NavItem area prop. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { AreaMark, NavGroup, NavItem } from '../dist/index.js';

const html = (el) => renderToStaticMarkup(el);
const icon = h('svg', { viewBox: '0 0 16 16' });

test('AreaMark: renders data-area, size modifiers, plain attribute, and decorative vs labelled semantics', () => {
  const def = html(h(AreaMark, { area: 2, icon }));
  assert.match(def, /^<span class="uix-area-mark" data-area="2" aria-hidden="true"><svg/);

  const sm = html(h(AreaMark, { area: 4, size: 'sm', plain: true, icon }));
  assert.match(sm, /class="uix-area-mark uix-area-mark--sm" data-area="4" data-plain="" aria-hidden="true"/);

  const lgLabelled = html(h(AreaMark, { area: 1, size: 'lg', label: 'Service desk', icon }));
  assert.match(lgLabelled, /class="uix-area-mark uix-area-mark--lg" data-area="1" role="img" aria-label="Service desk"/);
  assert.doesNotMatch(lgLabelled, /aria-hidden="true"/);
});

test('NavGroup: emits data-area and deprecated data-module-tone for both area and moduleTone props', () => {
  const viaArea = html(h(NavGroup, { area: 3, label: 'Security' }, 'rows'));
  assert.match(viaArea, /data-area="3"/);
  assert.match(viaArea, /data-module-tone="3"/);

  const viaLegacy = html(h(NavGroup, { moduleTone: 5, label: 'Reports' }, 'rows'));
  assert.match(viaLegacy, /data-area="5"/);
  assert.match(viaLegacy, /data-module-tone="5"/);
});

test('NavItem: forwards optional area slot for mixed-list origin colour', () => {
  const row = html(h(NavItem, { href: '/cmdb/cis', area: 2, icon }, 'Configuration items'));
  assert.match(row, /data-area="2"/);
});
