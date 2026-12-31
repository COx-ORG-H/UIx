/* TaskChecklist (PERSOx HAR-4186) — structured task checklist with states, overdue cues,
 * read-only system rows, evidence slots, and polite live progress.
 * Renders the BUILT dist — run `npm run build` first; CI does. */
import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import { createElement as h, act } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { JSDOM } from 'jsdom';
import { TaskChecklist, UixLabelsProvider } from '../dist/index.js';
import { bs } from '../dist/locales/bs.js';

let dom;
let createRoot;
const expose = (name, value) => Object.defineProperty(globalThis, name, { value, configurable: true, writable: true });

before(async () => {
  dom = new JSDOM('<!doctype html><html><body></body></html>', { pretendToBeVisual: true });
  expose('window', dom.window);
  expose('document', dom.window.document);
  expose('navigator', dom.window.navigator);
  expose('IS_REACT_ACT_ENVIRONMENT', true);
  ({ createRoot } = await import('react-dom/client'));
});

after(() => {
  dom.window.close();
  for (const name of ['window', 'document', 'navigator', 'IS_REACT_ACT_ENVIRONMENT']) delete globalThis[name];
});

const SAMPLE_TASKS = [
  {
    id: 't1',
    title: 'Issue access badge',
    stateLabel: 'In progress',
    tone: 'info',
    assignee: 'Amra Hodžić',
    dueLabel: '18.11.2026',
    overdue: true,
    evidenceLabel: 'Badge log',
    actions: [
      { id: 'complete', label: 'Complete' },
      { id: 'skip', label: 'Skip' },
    ],
  },
  {
    id: 't2',
    title: 'Revoke VPN access',
    stateLabel: 'Done',
    tone: 'success',
    detail: 'Executed 16.11.2026 00:00',
    readOnly: true,
    actions: [{ id: 'complete', label: 'Should not render' }],
  },
];

test('TaskChecklist renders one row per task and announces progress politely', () => {
  const html = renderToStaticMarkup(h(TaskChecklist, { tasks: SAMPLE_TASKS, progress: '7 of 12 complete, 2 overdue' }));
  assert.equal((html.match(/class="uix-task-checklist__row"/g) || []).length, 2);
  assert.match(html, /role="status"[^>]*aria-live="polite"[^>]*>7 of 12 complete, 2 overdue/);
});

test('TaskChecklist read-only rows have no actions and show the readOnly label', () => {
  const html = renderToStaticMarkup(h(TaskChecklist, { tasks: [SAMPLE_TASKS[1]], progress: '1 of 1' }));
  assert.ok(!html.includes('<button'), 'read-only row must render no action buttons');
  assert.ok(html.includes('Updated by the system'), html);
  assert.ok(html.includes('Executed 16.11.2026 00:00'), html);
});

test('TaskChecklist overdue is announced as text with warning tone', () => {
  const html = renderToStaticMarkup(h(TaskChecklist, { tasks: [SAMPLE_TASKS[0]], progress: '0 of 1' }));
  assert.match(html, /data-overdue=""/);
  assert.match(html, /uix-pill--warning[^>]*>Overdue</);
  assert.ok(html.includes('Evidence: '), html);
  assert.ok(html.includes('Badge log'), html);
});

test('TaskChecklist onAction receives taskId and action id', () => {
  const host = document.createElement('div');
  document.body.append(host);
  const root = createRoot(host);
  const calls = [];
  act(() => {
    root.render(h(TaskChecklist, {
      tasks: SAMPLE_TASKS,
      progress: '1 of 2',
      onAction: (taskId, action) => calls.push([taskId, action]),
    }));
  });
  const buttons = host.querySelectorAll('button');
  assert.equal(buttons.length, 2);
  act(() => buttons[0].click());
  act(() => buttons[1].click());
  assert.deepEqual(calls, [['t1', 'complete'], ['t1', 'skip']]);
  act(() => root.unmount());
  host.remove();
});

test('TaskChecklist reads Bosnian labels from UixLabelsProvider', () => {
  const html = renderToStaticMarkup(
    h(UixLabelsProvider, { labels: bs }, h(TaskChecklist, { tasks: SAMPLE_TASKS, progress: '1 od 2' })),
  );
  assert.ok(html.includes('kasni'), html);
  assert.ok(html.includes('ažurira sistem'), html);
  assert.ok(html.includes('dokaz: '), html);
});

test('TaskChecklist shows a blocked action with its reason, and a running one as busy (TENSOR HAR-6425)', () => {
  const host = document.createElement('div');
  document.body.append(host);
  const root = createRoot(host);
  const calls = [];
  act(() => {
    root.render(h(TaskChecklist, {
      tasks: [
        {
          id: 'a', title: 'Verify', stateLabel: 'Open', tone: 'neutral',
          detail: h('p', { id: 'why-a' }, 'Evidence is missing. ', h('a', { href: '#evidence' }, 'Add it')),
          actions: [{ id: 'complete', label: 'Complete', variant: 'secondary', disabled: true, describedBy: 'why-a' }],
        },
        {
          id: 'b', title: 'Back up', stateLabel: 'Open', tone: 'neutral',
          actions: [{ id: 'complete', label: 'Complete', loading: true }],
        },
      ],
      onAction: (taskId, action) => calls.push([taskId, action]),
    }));
  });
  const [blocked, running] = host.querySelectorAll('button');
  assert.equal(blocked.disabled, true);
  assert.equal(blocked.getAttribute('aria-describedby'), 'why-a');
  assert.ok(blocked.classList.contains('uix-btn--secondary'));
  assert.equal(host.querySelector('#why-a a').getAttribute('href'), '#evidence');
  assert.equal(host.querySelector('p p'), null, 'rich detail is not nested in a paragraph');
  assert.equal(running.getAttribute('aria-busy'), 'true');
  act(() => { blocked.click(); running.click(); });
  assert.deepEqual(calls, []);
  assert.equal(host.querySelector('[role="status"].uix-task-checklist__progress'), null, 'no progress, no empty live region');
  act(() => root.unmount());
  host.remove();
});
