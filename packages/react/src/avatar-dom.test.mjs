import test from 'node:test';
import assert from 'node:assert/strict';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

const { Avatar } = await import('../dist/index.js');

test('Avatar <img> defaults to loading="lazy", decoding="async", and intrinsic width/height', () => {
  const md = renderToStaticMarkup(h(Avatar, { src: '/u/1.jpg', alt: 'Ana' }));
  assert.match(md, /loading="lazy"/);
  assert.match(md, /decoding="async"/);
  assert.match(md, /width="32"/);
  assert.match(md, /height="32"/);

  const xl = renderToStaticMarkup(h(Avatar, { src: '/u/1.jpg', alt: 'Ana', size: 'xl' }));
  assert.match(xl, /width="64"/);
  assert.match(xl, /height="64"/);

  const custom = renderToStaticMarkup(h(Avatar, { src: '/u/1.jpg', alt: 'Ana', size: 48, loading: 'eager', decoding: 'sync' }));
  assert.match(custom, /loading="eager"/);
  assert.match(custom, /decoding="sync"/);
  assert.match(custom, /width="48"/);
  assert.match(custom, /height="48"/);
});
