/* Fieldset and FormGrid (PERSOx HAR-4236) — semantic fieldset/legend + responsive form grid.
 * Renders the BUILT dist — run `npm run build` first; CI does. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Field, Fieldset, FormGrid, Input } from '../dist/index.js';

test('Fieldset renders a semantic fieldset with legend and links optional description via aria-describedby', () => {
  const html = renderToStaticMarkup(
    h(Fieldset, { legend: 'Ugovor', description: 'Osnovni podaci o ugovoru.' },
      h(Field, { label: 'Vrsta ugovora' }, h(Input, { name: 'type' })),
    ),
  );
  assert.match(html, /<fieldset[^>]*class="uix-fieldset"[^>]*aria-describedby="[^"]+"[^>]*>/);
  assert.match(html, /<legend class="uix-fieldset__legend">Ugovor<\/legend>/);
  assert.match(html, /<p id="[^"]+" class="uix-fieldset__description">Osnovni podaci o ugovoru\.<\/p>/);
});

test('FormGrid defaults to 2 columns, supports 3 columns, and FormGrid.Item supports spans', () => {
  const html = renderToStaticMarkup(
    h(FormGrid, { columns: 3 },
      h(FormGrid.Item, null, h(Field, { label: 'Ime' }, h(Input, { name: 'first' }))),
      h(FormGrid.Item, { span: 2 }, h(Field, { label: 'Prezime' }, h(Input, { name: 'last' }))),
      h(FormGrid.Item, { span: 'full' }, h(Field, { label: 'Napomena' }, h(Input, { name: 'note' }))),
    ),
  );
  assert.match(html, /uix-form-grid uix-form-grid--cols-3/);
  assert.match(html, /uix-form-grid__item--span-2/);
  assert.match(html, /uix-form-grid__item--span-full/);
  // Source order matches declaration order
  assert.ok(html.indexOf('Ime') < html.indexOf('Prezime'));
  assert.ok(html.indexOf('Prezime') < html.indexOf('Napomena'));

  const defaultGrid = renderToStaticMarkup(h(FormGrid, null, h(FormGrid.Item, null, 'A')));
  assert.match(defaultGrid, /uix-form-grid--cols-2/);
});
