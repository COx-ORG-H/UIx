/* Unit tests for the pure helpers in docs.js. Run: node --test docs/docs.test.js  (zero deps).
   Mirrors guide/app.test.js: node:test + node:assert/strict, imports the ESM helpers directly.
   The module's DOM block is guarded by `typeof document`, so importing it here is DOM-free. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { COMPONENT_SPECIMENS } from './component-specimens.js';
import { COMPONENT_GUIDANCE } from './component-guidance.js';
import {
  slugify,
  componentNav,
  renderPropsTable,
  esc,
  normalizeHash,
  buildSearchIndex,
  matchDocs,
  COMPONENT_GROUPS,
  COMPONENT_ITEMS,
  COMPOSITE_PATTERNS,
  SHOWCASE_SECTION_MAP,
  REACT_COMPONENT_SLUGS,
  exampleRouteFor,
  getPage,
  pageContent,
} from './docs.js';
import { ADDITIONAL_EXAMPLES, SHOWCASE_PAGES } from './showcase-data.js';

const docsDirectory = dirname(fileURLToPath(import.meta.url));

test('documentation links and metadata follow the current package and catalogue', () => {
  const html = readFileSync(resolve(docsDirectory, 'explorer.html'), 'utf8');
  const source = readFileSync(resolve(docsDirectory, 'docs.js'), 'utf8');
  assert.equal(/v2\.13|81 CSS modules|58 React components|82 documented entries/.test(html + source), false, 'stale version or catalogue count');
  // The feedback kit shipped in 2.47–2.49: the motion page lists primitives that exist, not plans.
  assert.doesNotMatch(pageContent('motion'), />coming<\/span>|marked <em>coming<\/em>/);
  // The written rules say what the gate enforces: overshoot only on controls, no CSS-animated filter.
  assert.doesNotMatch(pageContent('motion'), /No bounce in staff UI|<code>filter<\/code> \/ <code>clip-path<\/code> when needed/);
  assert.match(pageContent('theming'), /--uix-brand-fg: #000000/);
  // The Motion page and the roadmap state the same result hold as --uix-hold-result.
  assert.match(pageContent('motion'), /held 1\.5 s/);
  // View transitions (useViewTransition): documented with their frequency budget and the live demo
  assert.match(pageContent('motion'), /id="view-transitions"[\s\S]*useViewTransition[\s\S]*Never the work queue[\s\S]*a queue row opening its Peek/);
  assert.match(readFileSync(resolve(docsDirectory, '../../../Docs/component-roadmap.md'), 'utf8'), /held 1\.5 s/);
  // The plain-JS state-feedback demo copies the latency ladder; it must match the tokens.
  const effect = readFileSync(resolve(docsDirectory, '../tokens/base/effect.json'), 'utf8');
  const demos = readFileSync(resolve(docsDirectory, 'feedback-demos.js'), 'utf8');
  for (const [constant, token] of [['PENDING_DELAY_MS', 'delay-pending'], ['PENDING_MIN_VISIBLE_MS', 'hold-pending'], ['RESULT_HOLD_MS', 'hold-result']]) {
    const tokenMs = effect.match(new RegExp(`"${token}":\\s*\\{[^}]*"\\$value":\\s*"(\\d+)ms"`))?.[1];
    const demoMs = demos.match(new RegExp(`const ${constant} = (\\d+);`))?.[1];
    assert.ok(tokenMs && demoMs, `${constant} / ${token} not found`);
    assert.equal(demoMs, tokenMs, `feedback-demos.js ${constant} drifted from --uix-${token}`);
  }
  // Undo deltas (roadmap #23): the Toast page renders (a helper out of scope once broke it) with its live demo and the window token
  assert.match(pageContent('toast'), /id="try-undo"[\s\S]*data-live-demo="toast-undo-demo"[\s\S]*--uix-hold-undo/);
  assert.match(source, /data-api-report/);
  assert.match(html, /data-api-report/);
});

test('slugify: lowercases, hyphenates, trims edges', () => {
  assert.equal(slugify('Button'), 'button');
  assert.equal(slugify('Status Pill'), 'status-pill');
  assert.equal(slugify('  App  Shell  '), 'app-shell');
  assert.equal(slugify('Tabs / Nav'), 'tabs-nav');
  assert.equal(slugify('Input(v2)!'), 'input-v2');
});

test('slugify: collapses runs and strips leading/trailing separators', () => {
  assert.equal(slugify('--Foo--Bar--'), 'foo-bar');
  assert.equal(slugify('a   b'), 'a-b');
  assert.equal(slugify(''), '');
});

test('componentNav: strings → {name, slug, href, group:null}', () => {
  assert.deepEqual(componentNav(['Button', 'Status Pill']), [
    { name: 'Button', slug: 'button', href: '#button', group: null },
    { name: 'Status Pill', slug: 'status-pill', href: '#status-pill', group: null },
  ]);
});

test('componentNav: objects carry a group through', () => {
  assert.deepEqual(componentNav([{ name: 'Table', group: 'Data display' }]), [
    { name: 'Table', slug: 'table', href: '#table', group: 'Data display' },
  ]);
});

test('componentNav: empty/absent list → empty array', () => {
  assert.deepEqual(componentNav([]), []);
  assert.deepEqual(componentNav(), []);
});

test('renderPropsTable: empty → muted note, not a table', () => {
  const html = renderPropsTable([]);
  assert.match(html, /No props documented\./);
  assert.doesNotMatch(html, /<table/);
  assert.equal(renderPropsTable(), renderPropsTable([]));
});

test('renderPropsTable: builds a header + one row per prop', () => {
  const html = renderPropsTable([
    { name: 'variant', type: "'primary' | 'ghost'", default: 'primary', description: 'Visual style' },
    { name: 'disabled', type: 'boolean' },
  ]);
  assert.match(html, /<table class="uix-table">/);
  assert.match(html, /<th scope="col">Prop<\/th>/);
  assert.match(html, /variant/);
  assert.match(html, /disabled/);
  // exactly two body rows
  assert.equal((html.match(/<tr>/g) || []).length, 3); // 1 header row + 2 body rows
});

test('renderPropsTable: missing type/default render as em dash', () => {
  const html = renderPropsTable([{ name: 'onClick' }]);
  assert.match(html, /<td>—<\/td>/);
});

test('renderPropsTable: required flag renders a marker', () => {
  const html = renderPropsTable([{ name: 'id', type: 'string', required: true }]);
  assert.match(html, /uix-docs__req/);
});

test('renderPropsTable: escapes HTML in every field (no injection)', () => {
  const html = renderPropsTable([
    { name: '<x>', type: '<T>', default: '<d>', description: '<script>alert(1)</script>' },
  ]);
  assert.doesNotMatch(html, /<script>/);
  assert.match(html, /&lt;script&gt;/);
  assert.match(html, /&lt;x&gt;/);
  assert.match(html, /&lt;T&gt;/);
});

test('esc: escapes the five HTML-significant characters', () => {
  assert.equal(esc(`<a href="x" data='y'>&`), '&lt;a href=&quot;x&quot; data=&#39;y&#39;&gt;&amp;');
});

test('normalizeHash: creates a stable route and falls back to introduction', () => {
  assert.equal(normalizeHash('#Design Tokens'), 'design-tokens');
  assert.equal(normalizeHash('#status-pill?theme=dark'), 'status-pill');
  assert.equal(normalizeHash(''), 'introduction');
});

test('matchDocs: exact and prefix name matches outrank keyword matches', () => {
  const index = buildSearchIndex([
    { name: 'Table', group: 'Components', summary: 'Dense data display', keywords: ['grid'] },
    { name: 'Data workflows', group: 'Patterns', summary: 'Table filters and saved views', keywords: ['table'] },
    { name: 'Tabs', group: 'Components', summary: 'Peer navigation', keywords: [] },
  ]);
  assert.deepEqual(matchDocs(index, 'table').map((item) => item.name), ['Table', 'Data workflows']);
  assert.equal(matchDocs(index, 'tab')[0].name, 'Table');
});

test('matchDocs: all query terms must match and results respect the limit', () => {
  const index = buildSearchIndex([
    { name: 'Status Pill', group: 'Components', summary: 'Semantic status and SLA', keywords: ['badge'] },
    { name: 'Alert', group: 'Components', summary: 'Semantic feedback', keywords: ['status'] },
    { name: 'Theming', group: 'Foundations', summary: 'Product brand profiles', keywords: ['dark'] },
  ]);
  assert.deepEqual(matchDocs(index, 'status semantic').map((item) => item.name), ['Status Pill', 'Alert']);
  assert.equal(matchDocs(index, '', 2).length, 2);
  assert.deepEqual(matchDocs(index, 'missing'), []);
});

test('component catalogue covers every independently importable CSS module exactly once', () => {
  const componentDirectory = resolve(docsDirectory, '../styles/components');
  const cssModules = readdirSync(componentDirectory)
    .filter((name) => name.endsWith('.css'))
    .map((name) => name.slice(0, -4))
    .sort();
  const documentedModules = COMPONENT_ITEMS
    .filter((item) => !item.composite)
    .map((item) => item.slug)
    .sort();

  assert.equal(new Set(COMPONENT_ITEMS.map((item) => item.slug)).size, COMPONENT_ITEMS.length);
  assert.deepEqual(documentedModules, cssModules);
});

test('each component has an explicit specimen using a selector from its own CSS contract', () => {
  assert.deepEqual(Object.keys(COMPONENT_GUIDANCE).sort(), COMPONENT_ITEMS.map((item) => item.slug).sort());
  assert.deepEqual(Object.keys(COMPONENT_SPECIMENS).sort(), COMPONENT_ITEMS.map((item) => item.slug).sort());
  for (const item of COMPONENT_ITEMS) {
    const spec = COMPONENT_SPECIMENS[item.slug];
    assert(SHOWCASE_PAGES.some((page) => page.slug === spec.route), item.slug);
    if (item.composite) continue;
    const css = readFileSync(resolve(docsDirectory, `../styles/components/${item.slug}.css`), 'utf8');
    assert(css.includes(spec.selector), `${item.slug} does not own ${spec.selector}`);
  }
});

test('showcase-only compositions are explicit and never presented as CSS exports', () => {
  assert.deepEqual(COMPOSITE_PATTERNS, [
    'Search bar', 'Nav favourites', 'Filter popover', 'Saved view menu', 'Relative time', 'Confirm dialog', 'Prompt dialog',
    'Async operation status', 'Detail page', 'Related links', 'Toggle row', 'Collapsible section', 'Composer', 'Markdown',
  ]);
  assert.deepEqual(
    COMPONENT_ITEMS.filter((item) => item.composite).map((item) => item.name),
    COMPOSITE_PATTERNS,
  );
  assert.equal(Object.values(COMPONENT_GROUPS).flat().length, 131);
});

test('every retired style-guide section is preserved as a documentation route', () => {
  const sectionIds = SHOWCASE_PAGES
    .filter((page) => page.source === 'core')
    .map((page) => page.sectionId)
    .sort();
  assert.deepEqual(Object.keys(SHOWCASE_SECTION_MAP).sort(), sectionIds);
  for (const route of Object.values(SHOWCASE_SECTION_MAP)) {
    assert.equal(getPage(route), route);
  }
});

test('every catalogue entry resolves to its own reference route', () => {
  for (const item of COMPONENT_ITEMS) {
    assert.equal(getPage(item.slug), item.slug);
    assert.equal(getPage(exampleRouteFor(item)), exampleRouteFor(item));
  }
  assert.equal(getPage('not-a-real-page'), 'introduction');
});

test('specialized component references open their closest integrated example', () => {
  const routeFor = (slug) => exampleRouteFor(COMPONENT_ITEMS.find((item) => item.slug === slug));
  assert.equal(routeFor('chart'), 'examples-workflows-pipelines');
  assert.equal(routeFor('flow'), 'examples-workflows-pipelines');
  assert.equal(routeFor('pipeline'), 'examples-workflows-pipelines');
  assert.equal(routeFor('color-picker'), 'examples-color-picker');
});

test('all migrated showcase routes resolve and remain uniquely addressable', () => {
  assert.equal(SHOWCASE_PAGES.length, 31);
  assert.equal(new Set(SHOWCASE_PAGES.map((page) => page.slug)).size, SHOWCASE_PAGES.length);
  assert.equal(SHOWCASE_PAGES.filter((page) => page.source === 'advanced').length, 15);
  assert.equal(SHOWCASE_PAGES.filter((page) => page.source === 'workspace').length, 1);
  for (const page of SHOWCASE_PAGES) assert.equal(getPage(page.slug), page.slug);
});

test('every CSS module is exercised by an integrated example', () => {
  const componentDirectory = resolve(docsDirectory, '../styles/components');
  const exampleMarkup = [
    ...SHOWCASE_PAGES.map((page) => page.html),
    ...ADDITIONAL_EXAMPLES.map((example) => example.html),
  ].join('\n');
  const uncovered = readdirSync(componentDirectory)
    .filter((name) => name.endsWith('.css'))
    .filter((name) => {
      const css = readFileSync(resolve(componentDirectory, name), 'utf8');
      const classes = [...css.matchAll(/\.([a-zA-Z_][\w-]*)/g)]
        .map((match) => match[1])
        .filter((className) => className.startsWith('uix-'));
      return !classes.some((className) => exampleMarkup.includes(className));
    });
  assert.deepEqual(uncovered, []);
});

test('integrated examples do not use phantom public UIx classes', () => {
  const stylesDirectory = resolve(docsDirectory, '../styles');
  const cssFiles = [];
  const visit = (directory) => {
    for (const entry of readdirSync(directory, { withFileTypes: true })) {
      const path = resolve(directory, entry.name);
      if (entry.isDirectory()) visit(path);
      else if (entry.name.endsWith('.css')) cssFiles.push(path);
    }
  };
  visit(stylesDirectory);
  const defined = new Set(cssFiles.flatMap((file) =>
    [...readFileSync(file, 'utf8').matchAll(/\.([a-zA-Z_][\w-]*)/g)].map((match) => match[1])));
  const guideClasses = new Set(
    [...readFileSync(resolve(docsDirectory, '../guide/guide.css'), 'utf8').matchAll(/\.([a-zA-Z_][\w-]*)/g)]
      .map((match) => match[1]),
  );
  const reactDirectory = resolve(docsDirectory, '../../react/src/components');
  const reactClasses = new Set(readdirSync(reactDirectory)
    .filter((name) => name.endsWith('.tsx'))
    .flatMap((name) => [...readFileSync(resolve(reactDirectory, name), 'utf8').matchAll(/\buix-[a-z0-9_-]+\b/g)]
      .map((match) => match[0])));
  const markup = [...SHOWCASE_PAGES.map((page) => page.html), ...ADDITIONAL_EXAMPLES.map((example) => example.html)].join('\n');
  const used = new Set([...markup.matchAll(/class="([^"]+)"/g)].flatMap((match) => match[1].split(/\s+/)));
  const phantom = [...used]
    .filter((className) => className.startsWith('uix-'))
    .filter((className) => !defined.has(className))
    .filter((className) => !guideClasses.has(className))
    .filter((className) => !reactClasses.has(className))
    .sort();
  assert.deepEqual(phantom, []);
});

test('React availability mappings are explicit, unique, and catalogue-backed', () => {
  assert.equal(new Set(REACT_COMPONENT_SLUGS).size, REACT_COMPONENT_SLUGS.length);
  assert.equal(REACT_COMPONENT_SLUGS.length, 118);
  const catalogueSlugs = new Set(COMPONENT_ITEMS.map((item) => item.slug));
  assert.deepEqual(REACT_COMPONENT_SLUGS.filter((slug) => !catalogueSlugs.has(slug)), []);
});

test('React availability mappings point to the shipped component inventory or an explicit hook', () => {
  const inventory = JSON.parse(readFileSync(resolve(docsDirectory, '../../react/component-inventory.json'), 'utf8'));
  const slug = (name) => name.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase();
  const names = new Set(inventory.components.map((item) => item.name));
  const slugs = new Set(inventory.components.map((item) => slug(item.name)));
  const aliases = {
    'editorial-home': 'PageIntro', form: 'Field', labels: 'UixLabelsProvider',
    'stat-tile': 'Stat', states: 'LoadingState', 'rich-text': 'RichTextEditor',
    reactions: 'ReactionBar', 'list-motion': 'MotionList', matrix: 'MatrixInput', 'file-kit': 'FileRow', sla: 'SlaTimer',
    'ai-assistance': 'ProposalReview',
  };
  for (const entry of REACT_COMPONENT_SLUGS) {
    if (entry === 'drag') {
      const api = readFileSync(resolve(docsDirectory, '../../react/etc/uix-react.api.md'), 'utf8');
      assert.match(api, /export function useKeyboardGrab\b/, 'drag is supported by a hook, not a component');
    } else {
      assert.ok(aliases[entry] ? names.has(aliases[entry]) : slugs.has(entry), `No public React export for ${entry}`);
    }
  }
});

test('the Motion page states the text-swap rule in tokens: out, then in, no overlap', () => {
  const motion = pageContent('motion');
  assert.match(motion, /Text swaps go out, then in/);
  for (const token of ['--uix-dur-exit-fast', '--uix-dur-swap-out', 'transition-delay', 'calc(var(--uix-dur) - var(--uix-dur-exit-fast))']) assert.ok(motion.includes(token), token);
  assert.match(motion, /Icons and images may overlap/);
  // the 2.60 tooltip hand-over (two labels sliding past each other) is gone: a neighbour is simply there
  assert.doesNotMatch(motion, /tooltip hand-over/);
});

test('the Motion page states the frequency rule and what it sets for the daily controls', () => {
  const motion = pageContent('motion');
  assert.match(motion, /The more often something is seen, the less it moves/);
  assert.match(motion, /anything started from the keyboard is instant/);
  for (const token of ['--uix-dur-menu', '--uix-dur-glide-hover', '--uix-dur-check', '--uix-dur-arrive-count', '[data-uix-key-opened]', '[data-uix-instant]']) assert.ok(motion.includes(token), token);
  for (const gone of ['--uix-ease-tooltip', '--uix-ease-bounce', '--uix-swap-blur', 'from the keyboard too']) assert.ok(!motion.includes(gone), gone);
});

test('docs prose list rules never reach kit lists', () => {
  // docs.css is unlayered, so a bare `.uix-docs__page ul` / `li + li` beats every @layer uix.components
  // rule and gives list-based specimens (ul.uix-menu, .uix-tree ul, .uix-prose ul …) prose indents and gaps.
  const css = readFileSync(resolve(docsDirectory, 'docs.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
  const selectors = [...css.matchAll(/([^{}]+)\{[^}]*\}/g)].flatMap((m) => m[1].split(/,(?![^(]*\))/).map((s) => s.trim()));
  const bare = selectors.filter((s) => /^\.uix-docs__page\s+(ul|ol|li(\s*\+\s*li)?)$/.test(s));
  assert.deepEqual(bare, [], 'scope prose list rules to docs-authored lists (see the :where(:not(...)) rule)');
  assert.ok(selectors.some((s) => s.includes('[class*="uix-"]:not([class*="uix-docs"]) *') && s.endsWith('> li + li')), 'the scoped prose li + li rule exists');
});

test('the #chart CSS demo uses only classes the built CSS defines (HAR-1556)', () => {
  // The demo once used uix-chart__tick-strip, uix-chart__delta--good and uix-chart__legend, none of
  // which exist: the plot rendered empty and the value ran into its delta.
  const source = readFileSync(resolve(docsDirectory, 'docs.js'), 'utf8');
  const start = source.indexOf('data-testid="chart-css-demo"');
  assert.ok(start > 0, 'the #chart page has its CSS demo');
  const demo = source.slice(source.lastIndexOf('<article', start), source.indexOf('</article>', start));
  const built = readFileSync(resolve(docsDirectory, '../build/css/styles.css'), 'utf8');
  const defined = new Set([...built.matchAll(/\.([a-zA-Z_][\w-]*)/g)].map((match) => match[1]));
  const used = [...new Set([...demo.matchAll(/class="([^"]+)"/g)].flatMap((match) => match[1].split(/\s+/)))];
  assert.ok(used.length > 10, `checked ${used.length} classes`);
  assert.deepEqual(used.filter((name) => name.startsWith('uix-') && !defined.has(name)), []);
});

test('the status colour policy is a Foundations page with its rules, matrix and both queues (HAR-1564)', () => {
  assert.equal(getPage('status-colour'), 'status-colour');
  assert.match(readFileSync(resolve(docsDirectory, 'docs.js'), 'utf8'), /\{ name: 'Status colour', slug: 'status-colour', group: 'Foundations'/);
  const html = pageContent('status-colour');
  assert.equal((html.match(/<ol data-status-rules>(.*?)<\/ol>/s)[1].match(/<li>/g) ?? []).length, 10);
  assert.equal((html.match(/data-status-matrix[^>]*>.*?<tbody>(.*?)<\/tbody>/s)[1].match(/<tr>/g) ?? []).length, 10);
  const rowsOf = (kind) => html.match(new RegExp(`data-status-queue="${kind}">.*?<tbody>(.*?)</tbody>`, 's'))[1].split('</tr>').filter((r) => r.includes('<td>'));
  // a filled hued pill: soft treatment (no --dot / --outline modifier) of any tone but neutral
  const filled = (row) => [...row.matchAll(/class="uix-pill uix-pill--([a-z0-9-]+)"/g)].map((m) => m[1]).filter((tone) => tone !== 'neutral' && tone !== 'muted');
  const dont = rowsOf('dont');
  const policy = rowsOf('do');
  assert.equal(dont.length, 6);
  assert.equal(policy.length, 6);
  assert.ok(dont.every((row) => filled(row).length >= 2), 'the don\u2019t queue colours every row');
  assert.ok(policy.every((row) => filled(row).length <= 1), 'at most one filled hued pill per row');
  assert.ok(policy.filter((row) => filled(row).length > 0).length / policy.length <= 0.3, 'filled hues on no more than 30% of the rows');
  const family = { progress: 'blue', info: 'blue', p4: 'blue', warning: 'amber', attention: 'amber', p2: 'amber', p3: 'amber', 'sla-at-risk': 'amber', danger: 'red', critical: 'red', overdue: 'red', p1: 'red', 'sla-breached': 'red', success: 'green', 'sla-ok': 'green' };
  const hues = new Set(policy.flatMap((row) => [...row.matchAll(/class="uix-pill uix-pill--([a-z0-9-]+)/g)].map((m) => family[m[1]]).filter(Boolean)));
  assert.ok(hues.size <= 3, `at most three hues: ${[...hues]}`);
});

test('Rules for apps is a Foundations page with the five rule sets and the gates that enforce them', () => {
  assert.equal(getPage('rules-for-apps'), 'rules-for-apps');
  assert.match(readFileSync(resolve(docsDirectory, 'docs.js'), 'utf8'), /\{ name: 'Rules for apps', slug: 'rules-for-apps', group: 'Foundations'/);
  const html = pageContent('rules-for-apps');
  for (const id of ['signal-budget', 'brand-neutrals', 'chart-grammar', 'motion-grammar', 'files', 'enforced']) assert.match(html, new RegExp(`id="${id}"`), id);
  assert.match(html, /Red is never a series/);
  assert.match(html, /never a solid fill/);
  assert.match(html, /The only loops are indeterminate loading indicators/);
  const gates = html.match(/data-app-rule-gates.*?<tbody>(.*?)<\/tbody>/s)[1];
  for (const gate of ['check-motion', 'chart-palette.test.mjs', 'calm-kit.test.mjs']) assert.ok(gates.includes(gate), gate);
  // the status policy points at the app rules for red
  assert.match(pageContent('status-colour'), /href="#rules-for-apps"/);
});

test('Localisation checks is a Foundations page naming the pseudo-locale lane, the logical gate and the Serbian italic finding (roadmap #20)', () => {
  assert.equal(getPage('localisation-checks'), 'localisation-checks');
  assert.match(readFileSync(resolve(docsDirectory, 'docs.js'), 'utf8'), /\{ name: 'Localisation checks', slug: 'localisation-checks', group: 'Foundations'/);
  const html = pageContent('localisation-checks');
  for (const id of ['expansion', 'pseudo-locale', 'logical-properties', 'serbian-italic', 'review']) assert.match(html, new RegExp(`id="${id}"`), id);
  for (const file of ['pseudo-locale.spec.mjs', 'check-logical.mjs', 'logical-properties.baseline.json', 'logical-allow:', 'serbian-italic.spec.mjs']) assert.ok(html.includes(file), file);
  assert.ok(!html.includes('SERBIAN_FINDING'), 'the Serbian finding is written in');
});

test('the status-colour policy is linked from Status pill, Alert, Stat, SchedulingCalendar and SchedulingTimeline', () => {
  for (const slug of ['status-pill', 'alert', 'stat-tile', 'scheduling-calendar', 'scheduling-timeline']) {
    assert.match(pageContent(slug), /<a href="#status-colour">status colour policy<\/a>/, slug);
  }
});


test('Usage roles is a Foundations page: five status roles in order, one critical in the applied table (HAR-2816)', () => {
  assert.equal(getPage('usage-roles'), 'usage-roles');
  assert.match(readFileSync(resolve(docsDirectory, 'docs.js'), 'utf8'), /\{ name: 'Usage roles', slug: 'usage-roles', group: 'Foundations'/);
  const html = pageContent('usage-roles');
  for (const id of ['status-roles', 'controls', 'surfaces-text', 'applied', 'react', 'gates']) assert.match(html, new RegExp(`id="${id}"`), id);
  const roles = [...html.match(/data-status-roles.*?<tbody>(.*?)<\/tbody>/s)[1].matchAll(/data-role="([a-z]+)"/g)].map((m) => m[1]);
  assert.deepEqual(roles, ['neutral', 'info', 'success', 'warning', 'critical']);
  const applied = html.match(/data-roles-applied.*?<tbody>(.*?)<\/tbody>/s)[1];
  assert.equal((applied.match(/uix-pill--danger|uix-pill--critical|uix-status-dot--critical/g) ?? []).length, 1, 'one critical, as a dot');
  assert.match(applied, /uix-status-dot--critical">Supportende seit 12 Tagen überschritten/);
  assert.match(html, /<button class="uix-btn uix-btn--secondary" type="button" disabled/);
  assert.match(html, /usage-roles\.test\.mjs/);
  assert.match(pageContent('button'), /disabledReason/);
});

test('Area tokens, Area mark and Sidebar document the six-slot area orientation system (2.79)', () => {
  assert.equal(getPage('area-tokens'), 'area-tokens');
  assert.match(readFileSync(resolve(docsDirectory, 'docs.js'), 'utf8'), /\{ name: 'Area tokens', slug: 'area-tokens', group: 'Foundations'/);
  const tokensHtml = pageContent('area-tokens');
  for (const id of ['palette', 'three-channels', 'hooks', 'gates']) assert.match(tokensHtml, new RegExp(`id="${id}"`), id);
  for (let slot = 1; slot <= 6; slot += 1) assert.match(tokensHtml, new RegExp(`--uix-area-${slot}`), `slot ${slot}`);
  assert.match(tokensHtml, /area-palette\.test\.mjs/);
  assert.match(pageContent('area-mark'), /href="#area-tokens"/);
  assert.match(pageContent('area-mark'), /AreaMark/);
  assert.match(pageContent('sidebar'), /sidebar-area-orientation/);
  assert.match(pageContent('sidebar'), /href="#area-tokens"/);
  assert.match(pageContent('rules-for-apps'), /id="area-orientation"/);
  assert.match(pageContent('rules-for-apps'), /area-palette\.test\.mjs/);
});
