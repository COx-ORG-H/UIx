/* UIx Docs — pure helpers plus a dependency-free documentation application. */

import { ADDITIONAL_EXAMPLES, SHOWCASE_PAGES } from './showcase-data.js';
import { initShowcase, disposeShowcase } from '../guide/app.js';
import { initAdvancedShowcase } from '../guide/phase-46-9.js';
import { COMPONENT_SPECIMENS } from './component-specimens.js';
import { initFormSpecimens, selectMarkup } from './form-specimens.js';
import { DRAG_ALTERNATIVES, DRAG_STATUS_LABELS } from './drag-alternatives.js';
import { initFeedbackDemos } from './feedback-demos.js';
import { COMPONENT_GUIDANCE as COMPONENT_INTENT } from './component-guidance.js';
import { AT_AUTOMATED, AT_PAIRINGS, AT_STATUS } from './at-status.js';

export const slugify = (name) =>
  String(name)
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

export const componentNav = (list = []) =>
  list.map((item) => {
    const name = typeof item === 'string' ? item : item.name;
    const slug = slugify(name);
    return {
      name,
      slug,
      href: `#${slug}`,
      group: (typeof item === 'object' && item.group) || null,
    };
  });

export const esc = (value) =>
  String(value).replace(/[&<>"']/g, (character) =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character]);

export const renderPropsTable = (props = [], label = 'Reference table') => {
  if (!Array.isArray(props) || props.length === 0) {
    return '<p class="uix-docs__empty">No props documented.</p>';
  }
  const rows = props.map((prop) => {
    const required = prop.required ? ' <span class="uix-docs__req" aria-label="required">*</span>' : '';
    const type = prop.type == null || prop.type === '' ? '—' : `<code>${esc(prop.type)}</code>`;
    const defaultValue = prop.default == null || prop.default === '' ? '—' : `<code>${esc(prop.default)}</code>`;
    return `<tr><td><code>${esc(prop.name)}</code>${required}</td><td>${type}</td><td>${defaultValue}</td><td>${esc(prop.description || '')}</td></tr>`;
  }).join('');
  return `<div class="uix-docs__table-scroll" tabindex="0" role="region" aria-label="${esc(label)}"><table class="uix-table"><thead><tr><th scope="col">Prop</th><th scope="col">Type</th><th scope="col">Default</th><th scope="col">Description</th></tr></thead><tbody>${rows}</tbody></table></div>`;
};

export const normalizeHash = (hash, fallback = 'introduction') => {
  const value = String(hash || '').replace(/^#/, '').split('?')[0].trim();
  return slugify(value) || fallback;
};

export const buildSearchIndex = (items = []) => items.map((item, order) => ({
  ...item,
  order,
  searchText: [item.name, item.group, item.summary, ...(item.keywords || [])].filter(Boolean).join(' ').toLowerCase(),
}));

export const matchDocs = (index = [], query = '', limit = 8) => {
  const terms = String(query).trim().toLowerCase().split(/\s+/).filter(Boolean);
  const scored = index.map((item) => {
    if (!terms.length) return { item, score: item.featured ? 25 : 1 };
    const name = item.name.toLowerCase();
    let score = 0;
    for (const term of terms) {
      if (!item.searchText.includes(term)) return null;
      if (name === term) score += 120;
      else if (name.startsWith(term)) score += 80;
      else if (name.includes(term)) score += 50;
      else if ((item.group || '').toLowerCase().includes(term)) score += 20;
      else score += 10;
    }
    return { item, score };
  }).filter(Boolean);
  return scored.sort((a, b) => b.score - a.score || a.item.order - b.item.order).slice(0, limit).map(({ item }) => item);
};

const NAV_ITEMS = [
  { name: 'Introduction', slug: 'introduction', group: 'Getting started', summary: 'What UIx is and how its packages fit together.', keywords: ['overview', 'quick start'], featured: true },
  { name: 'Installation', slug: 'installation', group: 'Getting started', summary: 'Install CSS, tokens, Tailwind, or React.', keywords: ['npm', 'imports', 'setup'], featured: true },
  { name: 'React', slug: 'react', group: 'Getting started', summary: 'Use UIx primitives in React applications.', keywords: ['tsx', 'components', 'package'] },
  { name: 'Build with UIx', slug: 'build-with-uix', group: 'Getting started', summary: 'Compose a complete interface with UIx layout, components, tokens and behavior.', keywords: ['style guide', 'system', 'composition', 'utilities'], featured: true },
  { name: 'Extend the system', slug: 'extend-the-system', group: 'Getting started', summary: 'Turn discoveries from each product into reusable components.', keywords: ['contribute', 'agent', 'new component', 'workflow'] },
  { name: 'Design tokens', slug: 'design-tokens', group: 'Foundations', summary: 'The stable --uix-* contract and generated outputs.', keywords: ['css variables', 'dtcg', 'style dictionary'], featured: true },
  { name: 'Chart tokens', slug: 'chart-tokens', group: 'Foundations', summary: 'The categorical palette, analytic roles and the shipped ECharts theme.', keywords: ['chart', 'palette', 'echarts', 'threshold', 'forecast', 'dataviz'] },
  { name: 'Area tokens', slug: 'area-tokens', group: 'Foundations', summary: 'The six-slot spatial orientation palette (--uix-area-1..6), AreaMark and sidebar area parity.', keywords: ['area', 'orientation', 'module', 'sidebar', 'area-mark', 'palette', 'navigation', 'cvd'] },
  { name: 'Theming', slug: 'theming', group: 'Foundations', summary: 'Light, dark, and product brand profiles.', keywords: ['color mode', 'brand', 'dark mode'] },
  { name: 'Usage roles', slug: 'usage-roles', group: 'Foundations', summary: 'What each colour is for: surfaces, text, controls, selected, disabled and the five status roles by meaning.', keywords: ['roles', 'usage', 'neutral', 'info', 'success', 'warning', 'critical', 'disabled', 'selected', 'interactive', 'surface', 'contrast'] },
  { name: 'Status colour', slug: 'status-colour', group: 'Foundations', summary: 'Which state gets a colour, how loud it is on each surface, and the colour budget of a screen.', keywords: ['status', 'color', 'colour', 'policy', 'tone', 'neutral', 'badge', 'pill', 'dark mode'] },
  { name: 'Rules for apps', slug: 'rules-for-apps', group: 'Foundations', summary: 'The calm rules every app built on UIx follows: the signal budget, brand and neutrals, chart grammar, motion grammar and files, and which ones the kit enforces.', keywords: ['rules', 'calm', 'signal budget', 'red', 'critical', 'chart grammar', 'motion grammar', 'loop', 'pulse', 'brand', 'neutrals', 'files', 'policy'] },
  { name: 'Motion', slug: 'motion', group: 'Foundations', summary: 'Duration, easing, transition, scroll edges and reduced-motion contracts.', keywords: ['animation', 'transition', 'easing', 'scroll edge', 'scroll-driven', 'sticky header'] },
  { name: 'Icons & assets', slug: 'icons-assets', group: 'Foundations', summary: 'Icon, emoji, image, and media usage across UIx products.', keywords: ['icons', 'emoji', 'images', 'media'] },
  { name: 'Localisation checks', slug: 'localisation-checks', group: 'Foundations', summary: 'How the kit tests for longer words, right-to-left pages and Serbian Cyrillic: the pseudo-locale lane, the logical-properties gate and the Serbian italic check.', keywords: ['i18n', 'l10n', 'pseudo-locale', 'en-XA', 'en-XB', 'rtl', 'logical properties', 'text expansion', 'german', 'serbian', 'cyrillic', 'italic', 'locl', 'hyphens'] },
  { name: 'Accessibility', slug: 'accessibility', group: 'Foundations', summary: 'Keyboard, focus, contrast, and motion expectations.', keywords: ['a11y', 'wcag', 'screen reader'] },
  { name: 'Writing and translation', slug: 'writing-translation', group: 'Foundations', summary: 'Translate kit chrome once with UixLabelsProvider: plural-aware count labels, the shipped language packs, and how to test a translation.', keywords: ['i18n', 'l10n', 'translation', 'labels', 'plural', 'locale', 'language pack', 'german', 'bosnian', 'croatian', 'serbian', 'cyrillic', 'pseudo-locale'] },
  { name: 'All components', slug: 'all-components', group: 'Components', summary: 'Browse the complete CSS component inventory.', keywords: ['catalog', 'inventory'], featured: true },
  { name: 'Component status', slug: 'component-status', group: 'Components', summary: 'Compare CSS, React, documentation, and example coverage.', keywords: ['coverage', 'support', 'adoption', 'matrix'], featured: true },
  { name: 'Button', slug: 'button', group: 'Components', summary: 'Actions, variants, sizing, loading, and disabled states.', keywords: ['primary', 'danger', 'icon'] },
  { name: 'Input & field', slug: 'input', group: 'Components', summary: 'Labels, hints, errors, and adornments.', keywords: ['form', 'validation', 'text field'] },
  { name: 'Status pill', slug: 'status-pill', group: 'Components', summary: 'Semantic status, priority, and SLA tones.', keywords: ['badge', 'chip', 'severity'] },
  { name: 'Alert', slug: 'alert', group: 'Components', summary: 'Inline informational and semantic messages.', keywords: ['banner', 'feedback', 'warning'] },
  { name: 'Tabs', slug: 'tabs', group: 'Components', summary: 'Line, enclosed, and pill navigation.', keywords: ['navigation', 'tabpanel'] },
  { name: 'Table', slug: 'table', group: 'Components', summary: 'Dense enterprise data display and table states.', keywords: ['grid', 'rows', 'data'] },
  { name: 'Chart', slug: 'chart', group: 'Components', summary: 'Accessible analytical cards, legends, metrics, and renderer slots.', keywords: ['graph', 'visualization', 'echarts', 'mission control'] },
  { name: 'Calendar model', slug: 'calendar-model', group: 'Patterns', summary: 'Zoned days, real hour slots, "+1 day" and lane packing for calendar views.', keywords: ['time zone', 'dst', 'daylight saving', 'hour slots', 'packLanes', 'zonedDayBounds', 'addZonedDays'] },
  { name: 'App shell', slug: 'app-shell', group: 'Patterns', summary: 'Sidebar, top bar, and responsive workspace layout.', keywords: ['layout', 'navigation', 'sidebar'] },
  { name: 'Form errors', slug: 'form-errors', group: 'Patterns', summary: 'The error summary, validation timing, leaving with unsaved work, and saving over someone else’s change.', keywords: ['error summary', 'validation', 'ErrorSummary', 'useFormErrors', 'useLeaveGuard', 'ConflictNotice', 'unsaved changes', 'beforeunload', 'conflict', '409', 'gov.uk'] },
  { name: 'Data workflows', slug: 'data-workflows', group: 'Patterns', summary: 'Filters, saved views, pinning, and record peek.', keywords: ['table', 'filters', 'peek', 'pin'] },
  { name: 'Pipeline', slug: 'pipeline', group: 'Patterns', summary: 'Compact and detailed stage rails for operational progress.', keywords: ['workflow', 'stage', 'approval', 'duration', 'mission control'] },
  { name: 'Session timeout', slug: 'session-timeout', group: 'Patterns', summary: 'Warn before a session ends, let the person stay with one press, and keep their drafts when it does end.', keywords: ['SessionTimeout', 'useSessionTimeout', 'timeout', 'idle', 'sign out', 'expiry', 'drafts', 'wcag 2.2.1', 'timing adjustable', '2.2.6', 'one-time code', 'otp', 'paste', '3.3.8'] },
  { name: 'Flow', slug: 'flow', group: 'Patterns', summary: 'Presentational process graphs with explicit node state.', keywords: ['workflow', 'node', 'connector', 'graph', 'mission control'] },
  { name: 'Example gallery', slug: 'examples', group: 'Examples', summary: 'Browse every migrated component and pattern specimen inside the docs.', keywords: ['showcase', 'demos', 'style guide'], featured: true },
];

export const COMPONENT_GROUPS = {
  'Form controls': ['Button', 'Input', 'Textarea', 'Select', 'Checkbox', 'Radio', 'Switch', 'Slider', 'Segmented', 'Display preferences', 'Combobox', 'Search bar', 'Search suggest', 'Tag input', 'File upload', 'Date range picker', 'Date picker', 'Color picker', 'Metric input', 'Inline edit', 'Sortable list', 'QR scanner', 'Form'],
  'Navigation': ['App shell', 'Area mark', 'Sidebar', 'Breadcrumbs', 'Tabs', 'Pagination', 'Steps', 'Stepper', 'Page header', 'Command palette', 'Shortcut sheet', 'Menu', 'Nav favourites'],
  'Data display': ['Card', 'Table', 'Table toolbar', 'Data workspace', 'View menu', 'Filter popover', 'Saved view menu', 'List', 'Description list', 'List summary', 'Status pill', 'Overflow row', 'Avatar', 'Stat tile', 'Progress', 'Meter', 'Timeline', 'Tree', 'Org chart', 'Calendar', 'Chart', 'Insight card', 'Dashboard grid', 'Dashboard canvas', 'Tooltip', 'Info tip', 'States', 'Relative time', 'As of', 'QR code', 'Code display', 'Chart card', 'Matrix'],
  'Feedback & overlays': ['Alert', 'Toast', 'Modal', 'Confirm dialog', 'Prompt dialog', 'Async operation status', 'Save status', 'Task tray', 'Drawer', 'Popover', 'Peek', 'Spinner', 'Busy region', 'Lightbox', 'Arrival', 'Arrive', 'Change highlight', 'Count', 'List motion', 'Drag'],
  'Enterprise patterns': ['Inbox', 'Kanban', 'Detail layout', 'Detail page', 'Related links', 'Toggle row', 'Collapsible section', 'Comments', 'Composer', 'Contact card', 'Attachment', 'File kit', 'Audit log', 'Notification center', 'Task checklist', 'Pipeline', 'SLA', 'Heartbeat', 'AI assistance'],
  'Advanced workflows': ['Rule builder', 'Builder canvas', 'Relationship graph', 'Scheduling calendar', 'Scheduling timeline', 'Diff viewer', 'Text diff', 'Match review', 'License position bar', 'Brand profiles', 'Flow'],
  'Content & utilities': ['Typography', 'Prose', 'Rich text', 'Markdown', 'Editorial home', 'Labels', 'Reactions', 'Media', 'Icon', 'Kbd', 'Link', 'Copy button', 'Print layout', 'Utility bits'],
};

export const COMPOSITE_PATTERNS = ['Search bar', 'Nav favourites', 'Filter popover', 'Saved view menu', 'Relative time', 'Confirm dialog', 'Prompt dialog', 'Async operation status', 'Detail page', 'Related links', 'Toggle row', 'Collapsible section', 'Composer', 'Markdown'];

export const SHOWCASE_SECTION_MAP = {
  foundations: 'examples-foundations',
  motion: 'examples-motion',
  'form-controls': 'examples-form-controls',
  navigation: 'examples-navigation',
  'data-display': 'examples-data-display',
  'insight-charts': 'examples-insight-charts',
  overlays: 'examples-overlays',
  'crm-itsm': 'examples-crm-itsm',
  'workflows-pipelines': 'examples-workflows-pipelines',
  'editorial-home': 'examples-editorial-home',
  icons: 'examples-icons',
  emoji: 'examples-emoji',
  images: 'examples-images',
  prose: 'examples-prose',
  utility: 'examples-utility',
};

export const COMPONENT_ITEMS = Object.entries(COMPONENT_GROUPS).flatMap(([group, names]) =>
  names.map((name) => ({
    name,
    slug: slugify(name),
    group,
    composite: COMPOSITE_PATTERNS.includes(name),
  })));

export const REACT_COMPONENT_SLUGS = [
  'alert', 'app-shell', 'area-mark', 'async-operation-status', 'avatar', 'brand-profiles', 'builder-canvas', 'button', 'card',
  'chart', 'checkbox', 'collapsible-section', 'color-picker', 'command-palette', 'comments', 'composer',
  'confirm-dialog', 'date-range-picker', 'description-list', 'list-summary', 'detail-layout', 'detail-page', 'diff-viewer',
  'display-preferences', 'drawer', 'editorial-home', 'filter-popover', 'flow', 'form', 'inbox', 'input', 'kanban',
  'labels', 'license-position-bar', 'list', 'match-review', 'meter', 'metric-input', 'modal', 'nav-favourites',
  'page-header', 'pagination', 'peek', 'pipeline', 'popover', 'progress', 'prose', 'radio', 'relationship-graph', 'search-bar', 'search-suggest',
  'prompt-dialog', 'related-links', 'relative-time', 'rule-builder', 'saved-view-menu', 'scheduling-calendar',
  'segmented', 'select', 'sidebar', 'spinner', 'stat-tile', 'states', 'status-pill', 'switch', 'table', 'tabs',
  'textarea', 'timeline', 'toast', 'toggle-row', 'tooltip', 'info-tip', 'tree', 'rich-text', 'markdown', 'reactions',
  'save-status', 'busy-region', 'change-highlight', 'count', 'list-motion', 'drag', 'copy-button', 'menu', 'steps', 'kbd', 'icon', 'scheduling-timeline', 'file-upload', 'text-diff',
  'dashboard-grid', 'dashboard-canvas', 'heartbeat', 'inline-edit', 'date-picker', 'insight-card', 'org-chart', 'combobox', 'tag-input',
  // the data, editing and navigation batch (HAR-1375, HAR-1826)
  'sortable-list', 'lightbox', 'audit-log', 'data-workspace',
  'qr-code', 'code-display', 'contact-card', 'print-layout', 'qr-scanner',
  // two-axis grids (HAR-2752, HAR-2753)
  'matrix',
  // the calm kit (2.56): glance cards and the first-paint arrival
  'chart-card', 'arrive',
  // the file kit (2.57): kind colours and glyphs, the file row, the slim drop row
  'file-kit',
  // a row of badges that shows the ones that fit whole and counts the rest (HAR-3072)
  'overflow-row',
  // background work that keeps running: the pill, the panel and the `tasks` store
  'task-tray',
  // AI proposals v1: the AI mark, suggestions, the field state, approval and output cards, the event seam
  'ai-assistance',
  // the shortcut registry: ShortcutProvider, useShortcut, ShortcutScope and the ? sheet
  'shortcut-sheet',
  // an SLA's clock in a queue cell or a record header (roadmap #17)
  'sla',
  // 2.85.0 cross-portfolio wave: AsOf (HAR-3718), TaskChecklist (HAR-4186), NotificationCenter (HAR-4196), Attachment
  'as-of', 'task-checklist', 'notification-center', 'attachment',
];

const CATALOG_SEARCH_ITEMS = COMPONENT_ITEMS
  .filter((component) => !NAV_ITEMS.some((item) => item.slug === component.slug))
  .map((component) => ({ ...component, summary: `Open the ${component.name} reference.`, keywords: ['component', component.slug], kind: 'Catalog' }));

const EXAMPLE_SEARCH_ITEMS = SHOWCASE_PAGES.map((page) => ({
  name: `${page.title} examples`,
  slug: page.slug,
  group: 'Examples',
  summary: page.summary,
  keywords: ['showcase', page.sectionId, page.source],
  kind: 'Example',
}));

const SEARCH_INDEX = buildSearchIndex([...NAV_ITEMS, ...CATALOG_SEARCH_ITEMS, ...EXAMPLE_SEARCH_ITEMS]);

let codeCounter = 0;
const codeBlock = (code, language = 'html') => {
  const id = `docs-code-${++codeCounter}`;
  return `<div class="uix-docs__code"><div class="uix-docs__code-head"><span>${esc(language)}</span><button class="uix-docs__copy" type="button" data-copy-target="${id}">Copy</button></div><pre id="${id}" tabindex="0"><code>${esc(code.trim())}</code></pre></div>`;
};

const demo = (markup, code = markup, options = {}) => {
  const id = `docs-demo-${++codeCounter}`;
  const stageClass = options.column ? ' uix-docs__demo-stage--column' : '';
  const previewMarkup = String(markup).replace(
    /<ol class="([^"]*\buix-pipeline--detailed\b[^"]*)"(?![^>]*\btabindex=)/g,
    '<ol class="$1" tabindex="0"',
  );
  const copiedCode = code === markup ? previewMarkup : code;
  return `<div class="uix-docs__demo" data-demo>
    <div class="uix-docs__demo-head" role="tablist" aria-label="Example view">
      <button class="uix-docs__demo-tab" id="${id}-tab-preview" type="button" role="tab" aria-selected="true" tabindex="0" data-demo-tab="preview" aria-controls="${id}-preview">Preview</button>
      <button class="uix-docs__demo-tab" id="${id}-tab-code" type="button" role="tab" aria-selected="false" tabindex="-1" data-demo-tab="code" aria-controls="${id}-code">Code</button>
    </div>
    <div class="uix-docs__demo-stage${stageClass}" id="${id}-preview" role="tabpanel" aria-labelledby="${id}-tab-preview" tabindex="0">${previewMarkup}</div>
    <div class="uix-docs__demo-code" id="${id}-code" role="tabpanel" aria-labelledby="${id}-tab-code" tabindex="0" hidden>${codeBlock(copiedCode, options.language || 'html')}</div>
  </div>`;
};

const pageHeader = (eyebrow, title, lead, meta = []) => `<header>
  <p class="uix-docs__eyebrow">${esc(eyebrow)}</p>
  <h1>${esc(title)}</h1>
  <p class="uix-docs__lead">${esc(lead)}</p>
  ${meta.length ? `<div class="uix-docs__meta">${meta.map((item) => `<span>${esc(item)}</span>`).join('')}</div>` : ''}
</header>`;

const section = (id, title, content) => `<section class="uix-docs__page-section" id="${id}"><h2>${esc(title)}</h2>${content}</section>`;

const callout = (title, body, tone = 'info') => `<div class="uix-docs__callout${tone === 'warning' ? ' uix-docs__callout--warning' : ''}"><strong>${esc(title)}</strong><p>${body}</p></div>`;

const DRAG_STATUS_TONE = { had: 'success', added: 'success', gap: 'warning', other: 'neutral' };
/** The Accessibility page's WCAG 2.5.7 table: one row per drag in the kit (drag-alternatives.js). */
const renderDragAlternatives = () => `<p>WCAG 2.2 adds 2.5.7 Dragging Movements (AA), and EN 301 549 V4.1.1 brings it in: anything done by dragging must also work with single clicks or taps and no drag. A keyboard path does not count here (that is 2.1.1), so it has its own column. The rows marked added or in place are driven with clicks only in <code>tests/a11y/single-pointer.spec.mjs</code>; a gap is a drag whose click path the product has to supply until the kit does.</p><div class="uix-table-wrap"><table class="uix-docs__token-table uix-docs__drag-alternatives"><thead><tr><th scope="col">Component</th><th scope="col">Drag</th><th scope="col">Single-pointer alternative</th><th scope="col">Keyboard</th></tr></thead><tbody>${DRAG_ALTERNATIVES.map((row) => `<tr><td><strong>${esc(row.component)}</strong><br><span class="uix-pill uix-pill--${DRAG_STATUS_TONE[row.status]}">${esc(DRAG_STATUS_LABELS[row.status])}</span></td><td>${esc(row.drag)}</td><td>${row.pointer}</td><td>${row.keyboard}</td></tr>`).join('')}</tbody></table></div>`;
const REPO_DOCS = 'https://github.com/COx-ORG-H/UIx/blob/master/Docs';
const A11Y_DOCS = `${REPO_DOCS}/a11y`;
const atVerdict = (value) => value === 'pass' ? '<span class="uix-pill uix-pill--success">pass</span>'
  : value === 'fail' ? '<span class="uix-pill uix-pill--danger">fail</span>'
    : value === 'na' ? '<span class="uix-text-muted">n/a</span>' : '<span class="uix-text-muted">not run</span>';
/** The Accessibility page's status table: one row per Docs/a11y/results file (at-status.js). */
function renderAtStatus() {
  const rows = AT_STATUS.map((row) => {
    const run = AT_PAIRINGS.filter(({ key }) => ['pass', 'fail'].includes(row.results[key]));
    const missingT1 = AT_PAIRINGS.filter(({ key, tier, touch }) => (tier === 'T1' || (touch && row.touch)) && !['pass', 'fail', 'na'].includes(row.results[key] ?? 'not-run'));
    const item = (label, value) => `<li><span class="uix-docs__at-label">${esc(label)}</span> ${atVerdict(value)}</li>`;
    const tested = run.length ? `<ul class="uix-docs__at-list">${run.map(({ key, label }) => item(label, row.results[key])).join('')}</ul>` : '<p>No human run yet.</p>';
    const needs = missingT1.length ? `<p class="uix-text-muted">Not run yet: ${missingT1.map(({ label }) => esc(label)).join(', ')}${row.touch ? ' (touch-relevant)' : ''}.</p>` : '';
    const automated = AT_AUTOMATED.filter(({ key }) => row.results[key] != null).map(({ key, short }) => item(short, row.results[key])).join('');
    return `<tr><td><a href="${A11Y_DOCS}/results/${row.id}.md"><strong>${esc(row.name)}</strong></a><br><code>${esc(row.id)}</code><br><span class="uix-text-muted">${esc(row.version)} · ${esc(row.date)}</span></td><td>${tested}${needs}</td><td>${automated ? `<ul class="uix-docs__at-list">${automated}</ul>` : '—'}</td><td><ul class="uix-docs__at-issues">${row.knownIssues.map((issue) => `<li>${esc(issue)}</li>`).join('')}</ul></td></tr>`;
  }).join('');
  return `<p>What each component has been tested with, after Carbon's status tags and GOV.UK's known issues. A <strong>pass</strong> is a person running the pairing's script (<a href="${A11Y_DOCS}/scripts/README.md">scripts</a>, <a href="${A11Y_DOCS}/manual-sr-protocol.md">protocol</a>). The automated columns prove the semantics are in place and what NVDA spoke when a script pressed the keys; neither is a person listening. Stable needs NVDA + Chrome and JAWS + Chrome, and VoiceOver iOS and TalkBack for a component that renders in a touch layout. This is the kit's evidence, not a product's conformance verdict; what an Accessibility Conformance Report can cite alongside a product's own test: <a href="${A11Y_DOCS}/acr-readiness.md">ACR readiness</a>.</p><div class="uix-table-wrap"><table class="uix-docs__token-table uix-docs__at-status"><thead><tr><th scope="col">Component</th><th scope="col">Tested with (people)</th><th scope="col">Automated</th><th scope="col">Known issues</th></tr></thead><tbody>${rows}</tbody></table></div>`;
}

const compare = (doText, dontText) => `<div class="uix-docs__compare">
  <div class="uix-docs__compare-card uix-docs__compare-card--do"><strong>Do</strong><p>${esc(doText)}</p></div>
  <div class="uix-docs__compare-card uix-docs__compare-card--dont"><strong>Don’t</strong><p>${esc(dontText)}</p></div>
</div>`;

const COMPONENT_GUIDANCE = {
  'Form controls': ['Keep the visible label, current value, validation state, and recovery guidance available together.', 'Use the native control semantics first; add ARIA only for behavior the native element cannot express.'],
  Navigation: ['Use this pattern for wayfinding or switching context, never as a disguised action control.', 'Expose the current destination and preserve a predictable keyboard and focus order.'],
  'Data display': ['Choose a density that preserves comparison and scanning without hiding the meaning of the data.', 'Provide text alternatives for visual encoding and keep reading order meaningful without CSS.'],
  'Feedback & overlays': ['Match interruption level to urgency and always provide a clear dismissal or recovery path.', 'Manage focus for modal surfaces and announce asynchronous feedback at the least disruptive live-region level.'],
  'Enterprise patterns': ['Keep status, ownership, next action, and exceptional branches explicit in operational workflows.', 'Ensure every action is keyboard reachable and every loading, empty, error, and forbidden state has a useful next step.'],
  'Advanced workflows': ['Use progressive disclosure so complex authoring remains inspectable, reversible, and testable.', 'Represent connections and state with labels and structure as well as position, motion, or color.'],
  'Content & utilities': ['Use the shared primitive to reinforce hierarchy and avoid product-local visual dialects.', 'Preserve semantic HTML, readable zoom behavior, alternative text, and reduced-motion preferences.'],
};

export const exampleRouteFor = (item) => {
  const direct = {
    'brand-profiles': 'examples-brand-profiles',
    'builder-canvas': 'examples-builder-canvas',
    chart: 'examples-workflows-pipelines',
    'color-picker': 'examples-color-picker',
    'date-range-picker': 'examples-date-range-picker',
    'diff-viewer': 'examples-diff-viewer',
    'text-diff': 'examples-text-diff',
    'dashboard-grid': 'examples-dashboard-grid',
    'dashboard-canvas': 'examples-dashboard-canvas',
    'busy-region': 'examples-motion',
    'change-highlight': 'examples-motion',
    count: 'examples-motion',
    'list-motion': 'examples-motion',
    drag: 'examples-motion',
    'org-chart': 'examples-org-chart',
    'insight-card': 'examples-insight-charts',
    'license-position-bar': 'examples-metrics',
    'match-review': 'examples-match-review',
    'metric-input': 'examples-metrics',
    flow: 'examples-workflows-pipelines',
    pipeline: 'examples-workflows-pipelines',
    'relationship-graph': 'examples-relationship-graph',
    'rule-builder': 'examples-rule-builder',
    'scheduling-calendar': 'examples-scheduling-calendar',
    icon: 'examples-icons',
    'scheduling-timeline': 'examples-scheduling-calendar',
  }[item.slug];
  if (direct) return direct;
  if (item.slug === 'editorial-home') return 'examples-editorial-home';
  if (item.slug === 'prose') return 'examples-prose';
  if (item.slug === 'media') return 'examples-images';
  if (item.group === 'Form controls') return 'examples-form-controls';
  if (item.group === 'Navigation') return 'examples-navigation';
  if (item.group === 'Data display') return 'examples-data-display';
  if (item.group === 'Feedback & overlays') return 'examples-overlays';
  if (item.group === 'Enterprise patterns') return item.slug === 'pipeline' ? 'examples-workflows-pipelines' : 'examples-crm-itsm';
  if (item.group === 'Advanced workflows') return 'examples-workflows-pipelines';
  return 'examples-utility';
};

/** Reference pages that show status colour link to the policy (HAR-1564). */
const STATUS_COLOUR_SLUGS = new Set(['stat-tile', 'scheduling-calendar', 'scheduling-timeline']);
const statusColourSection = () => section('status-colour', 'Status colour', `<p>Which state gets a colour and how loud it is follows the <a href="#status-colour">status colour policy</a>: neutral first, colour for what someone should act on, and a colour budget per screen.</p>`);

const areaMarkSections = () => `${section('area-mark-api', 'React API and CSS hooks', `<p><code>AreaMark</code> paints a rounded-square tinted icon tile bound to one of the six validated <a href="#area-tokens">area tokens</a> (<code>--uix-area-1..6</code>). Its square silhouette stays distinct from <code>StatusDot</code> circles and <code>StatusPill</code> capsules, and it is decorative by default (<code>aria-hidden="true"</code>) unless <code>label</code> is passed (<code>role="img"</code>).</p>${proseTable(['Prop / hook', 'Type / values', 'Purpose'], [
  ['<code>area</code>', '<code>1 | 2 | 3 | 4 | 5 | 6</code>', 'Required area slot. Emits <code>data-area="{area}"</code> so scoped <code>--uix-area</code>, <code>--uix-area-bg</code> and <code>--uix-area-border</code> resolve on the element.'],
  ['<code>icon</code>', '<code>ReactNode</code>', 'Area glyph rendered inside the tile (12 px at <code>sm</code>, 14 px at <code>md</code>, 18 px at <code>lg</code>).'],
  ['<code>size</code>', '<code>"sm" | "md" | "lg"</code>', '<code>sm</code> (20 px) for breadcrumbs, record eyebrows, quick-view peeks and mixed rows; <code>md</code> (24 px, default) for page headers; <code>lg</code> (32 px) for spacious area hubs.'],
  ['<code>plain</code>', '<code>boolean</code>', 'Drops the 1 px hairline border (<code>data-plain</code>) for quiet inline placement.'],
  ['<code>label</code>', '<code>string</code>', 'Optional accessible name; switches the tile from decorative (<code>aria-hidden="true"</code>) to <code>role="img"</code>.'],
  ['<code>[data-area-edge]</code> / <code>.uix-area-icon</code>', 'CSS attributes / classes', '2 px logical start-edge indicator on area containers and inline icon-only tint for cross-area references.'],
])}${codeBlock(`import { AreaMark } from "@tensor_1/react";

<AreaMark area={1} size="sm" icon={<ShieldAlert aria-hidden="true" />} />
<AreaMark area={2} size="md" icon={<Boxes aria-hidden="true" />} />
<AreaMark area={4} size="lg" plain icon={<Scale aria-hidden="true" />} label="Governance" />`, 'tsx')}`)}`;

const sidebarAreaSections = () => `${section('sidebar-area-orientation', 'Area orientation (expanded, rail and mixed lists)', `<p><code>NavGroup</code> and <code>NavItem</code> accept <code>area?: 1 | 2 | 3 | 4 | 5 | 6</code> to orient people across product areas in both expanded and collapsed rail modes using the dedicated <a href="#area-tokens">area tokens</a> (<code>--uix-area-1..6</code>, decoupled from <code>--uix-chart-*</code>). The legacy <code>moduleTone</code> prop and <code>[data-module-tone]</code> attribute stay supported as deprecated aliases.</p>${proseTable(['Surface', 'Prop / attribute', 'Visual behavior'], [
  ['Expanded <code>NavGroup</code>', '<code>area={1..6}</code> (emits <code>data-area</code>)', 'Draws a 2 px leading spine in <code>--uix-area-border</code> while collapsed and full <code>--uix-area</code> when expanded or containing <code>[aria-current="page"]</code>. Resting row icons stay neutral; hover, focus and current icons take <code>--uix-area</code> while selection fill stays brand.'],
  ['Collapsed rail group', '<code>data-area="1..6"</code> on rail list', 'Full-contrast 2 px leading bar and <code>--uix-area</code> icons; the active rail icon sits on a <code>--uix-area-bg</code> tile.'],
  ['Mixed list (Favourites)', '<code>NavItem area={1..6}</code>', 'Tints the pinned item icon in its origin area colour at rest so mixed destinations remain distinguishable across areas.'],
  ['Reduced motion & forced colours', 'Automatic', 'Respects <code>prefers-reduced-motion</code> and <code>[data-motion="reduce"]</code>; collapses to <code>CanvasText</code> / <code>Highlight</code> under <code>forced-colors: active</code>.'],
])}${codeBlock(`import { NavGroup, NavItem } from "@tensor_1/react";

<NavGroup area={1} label="Service desk" expanded>
  <NavItem href="/incidents" icon={<ShieldAlert />}>Incidents</NavItem>
</NavGroup>

{/* Mixed list: each favourite keeps its origin area icon colour */}
<NavItem area={2} href="/cmdb/cis" icon={<Boxes />}>Configuration items</NavItem>`, 'tsx')}`)}`;

/* AI assistance (AI proposals v1, archive/UIx/Docs/specs/2026-11-20-ai-proposals.md): the rules, then the live demo. */
const aiAssistanceSections = () => `${section('ai-rules', 'Rules for AI in a product', `<p>Explanations raise acceptance whether or not the AI is right (Bansal et al., CHI 2021), and the mere presence of sources raises trust. So these pieces do not make AI more persuasive. They make it disclosed, reversible and, for consequential writes, approved by structure, not by a review step someone can skip.</p>
<ul>
<li><strong>Mark every AI value.</strong> Use <code>AiLabel</code>, <code>AiSuggestion</code>, <code>Field ai</code> or a card. The mark opens what it is, why (the inputs it used), its sources and what is shared. It is never a glow, gradient or shimmer, and AI work never passes as a person's: audit and activity rows use <code>AiActor</code> ("Proposed by Assist AI, approved by Ana").</li>
<li><strong>The consequence decides the gate.</strong> Read it from <code>consequencePolicy(band)</code>, not from a setting in the page.</li>
</ul>
<table class="uix-table uix-table--compact"><caption class="uix-visually-hidden">Approval bands</caption><thead><tr><th scope="col">Band</th><th scope="col">For example</th><th scope="col">Surface</th><th scope="col">Auto-apply</th><th scope="col">Approval</th></tr></thead><tbody>
<tr><th scope="row">Low</th><td>Category, labels, priority</td><td><code>AiSuggestion</code></td><td>Allowed, as admin data</td><td>One click</td></tr>
<tr><th scope="row">Medium</th><td>Assignment, a duplicate link, an internal work note</td><td><code>AiSuggestion</code> or <code>ProposalReview</code></td><td>No</td><td>One click, then an undo toast and an audit entry</td></tr>
<tr><th scope="row">High</th><td>Resolve or close, change a CI, a mass update, a customer-visible reply</td><td><code>ProposalReview</code> only</td><td>Never</td><td>An explicit Approve after every change is shown</td></tr>
</tbody></table>
<ul>
<li><strong>No pre-fill-and-save path for a high write.</strong> <code>ProposalReview</code> never approves on mount, on Enter or after a timer, and Approve never takes focus by itself. Every card says whether it can be undone ("Can be undone for 30 s", "Cannot be undone"). Offer a timed undo only where the backend can honour it.</li>
<li><strong>Never announce tokens.</strong> <code>AiOutputCard</code> and <code>startAiGeneration</code> speak through the page's one polite region: the status once ("Summarising 12 work notes", never "Processing…"), a shared "Loading" about every 5 s, then the whole answer once. Use <code>announce="final"</code> for secondary chatter such as tool-call steps. Under reduced motion there is no caret, and <code>useStreamingText</code> hands text over in whole sentences.</li>
<li><strong>Pair acceptance with reversion.</strong> Every piece reports what the person did through the <code>uix-proposal</code> event: shown, accepted, dismissed, edited, reverted, undone, feedback, stopped and retried, with ids, enums and timings only. Acceptance alone rewards overreliance. Report it next to reversion ((reverted + undone) ÷ accepted) and next to downstream correctness, such as reopened incidents or reassignment after an AI assignment.</li>
<li><strong>No content in events.</strong> Ids and <code>type</code> must look like ids (<code>INC-1042:category</code>, <code>incident.category</code>). A sentence, a name or an e-mail address is refused and the event is not sent. UIx has no sink: subscribe with <code>onProposalEvent(listener)</code> and hand the detail to your own analytics adapter, aggregated to group sizes, never per agent.</li>
</ul>`)}
${section('try-ai-assistance', 'Try it: a fake model', `<p>This demo mounts the real <code>@tensor_1/react</code> pieces with a fake model that answers from canned text. Accept or dismiss a suggestion, edit the AI-filled field and revert it, approve or reject the high-impact resolution, and generate a summary: stop it half-way, retry it and rate it. The log lists every <code>uix-proposal</code> event as products receive it. No content reaches the log, only ids, enums and timings.</p><div class="uix-docs__live" data-live-demo="ai-assistance-demo"><p class="uix-docs__live-status" data-live-demo-status role="status">Loading the live demo…</p></div>`)}`;
/** A two-or-more column prose table on a component page (the Motion page keeps its own copy in scope). */
const proseTable = (head, rows) => `<table class="uix-docs__token-table uix-docs__token-table--prose"><thead><tr>${head.map((h) => `<th>${h}</th>`).join('')}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table>`;

const renderComponentReference = (item) => {
  const [usage, accessibility] = COMPONENT_GUIDANCE[item.group];
  const exampleRoute = exampleRouteFor(item);
  const availability = item.composite
    ? callout('Composite example pattern', `${esc(item.name)} is assembled from existing UIx primitives. It does not have a standalone <code>@tensor_1/tokens/components/${esc(item.slug)}</code> export.`)
    : `${codeBlock(`@import "@tensor_1/tokens/components/${item.slug}";`, 'css')}<p>This stylesheet is independently exported by <code>@tensor_1/tokens</code>. Import the full bundle instead when the product uses many UIx components.</p>`;
  return `${pageHeader(item.group, item.name, COMPONENT_DETAILS[item.slug]?.[0] || COMPONENT_INTENT[item.slug][0], [item.composite ? 'composite pattern' : 'CSS module', REACT_COMPONENT_SLUGS.includes(item.slug) ? 'React adapter available' : 'CSS + application behavior', 'live preview'])}
    ${componentPreview(item)}
    ${section('availability', 'Availability', availability)}
    ${section('behavior-contract', 'Behavior and expected result', `<p>${esc(COMPONENT_DETAILS[item.slug]?.[1] || COMPONENT_INTENT[item.slug][1])}</p><p>${REACT_COMPONENT_SLUGS.includes(item.slug) ? 'A React adapter is available. See the <a href="#react">React integration guide</a> and the <a data-api-report href="../../react/etc/uix-react.api.md">exported API</a> for its exact props. The preview here demonstrates HTML/CSS with docs behavior; it does not mount React.' : 'This is a CSS contract. Your application owns events, state, validation and persistence; importing CSS does not install those behaviors.'}</p><p>Start with <code>@import "@tensor_1/tokens/bundle";</code> to include tokens, base styles, components and layout utilities. A component-only import requires those shared layers separately. <a href="#installation">Installation</a> · <a href="#build-with-uix">Composition and styling</a></p>`)}
    ${item.slug === 'shortcut-sheet' ? section('try-shortcuts', 'Try it: the real shortcut registry', `<p>This demo mounts the real <code>@tensor_1/react</code> <code>ShortcutProvider</code> around a small ticket queue. Press <kbd class="uix-kbd">G</kbd> then <kbd class="uix-kbd">I</kbd> or <kbd class="uix-kbd">M</kbd> to switch the view. Focus a ticket and press <kbd class="uix-kbd">J</kbd> / <kbd class="uix-kbd">K</kbd> to move, <kbd class="uix-kbd">A</kbd> to assign it and <kbd class="uix-kbd">E</kbd> to resolve it: those keys work only while focus is in the list. Press <kbd class="uix-kbd">?</kbd> for the sheet and turn single-key shortcuts off there; Ctrl+K or ⌘K still opens the palette, which can run the same commands. Turn on the Alt+A remap and every hint changes at once: the buttons, the row menu, the palette and the sheet read their keys from the registry.</p><div class="uix-docs__live" data-live-demo="shortcut-demo"><p class="uix-docs__live-status" data-live-demo-status role="status">Loading the live demo…</p></div><p>In an app, mount <code>&lt;ShortcutProvider&gt;</code> and <code>&lt;ShortcutSheet /&gt;</code> once near the root and bind keys where the action lives with <code>useShortcut({ id, keys, label, handler })</code>. Wrap a list or panel in <code>&lt;ShortcutScope label="…"&gt;</code> for keys that work only with focus inside it. Give hints the command's <code>shortcutId</code> (<code>Button</code>, <code>MenuItem</code>, <code>Tooltip</code>, <code>KbdCombo</code>, a palette item) instead of literal keys, so a remap or the switch can never leave a hint that lies. The preferences are stored like the display preferences (<code>localStorage</code>, <code>uix-shortcut-preferences</code>), or pass <code>preferences</code> to keep them per user on the server.</p>`) : ''}
    ${item.slug === 'data-workspace' ? section('try-selection-scope', 'Try it: select all matching', `<p>This demo mounts the real <code>@tensor_1/react</code> <code>DataWorkspace</code> over a fake server with 4,000 incidents, filtered to Status: Open. Tick the header checkbox: it selects the 25 rows on this page, and a banner offers <strong>Select all N matching</strong>. Take it, and the selection becomes the query itself: every open incident, across all pages, except the rows you untick. The banner and the bulk bar say which scope applies, with the count and the filter in words, and the row menus are off while the bulk bar acts. Under the table is the scope exactly as the bulk endpoint receives it. Change the filter or the search: the selection is cleared, or with <strong>Ask</strong> held aside until you select all matching the new filter or clear it. With focus in the table, <kbd class="uix-kbd">X</kbd> selects the focused row, <kbd class="uix-kbd">Shift</kbd>+<kbd class="uix-kbd">X</kbd> the rows from the last one you picked, and Ctrl+A or ⌘A the page; <kbd class="uix-kbd">?</kbd> lists them.</p><div class="uix-docs__live" data-live-demo="selection-scope-demo"><p class="uix-docs__live-status" data-live-demo-status role="status">Loading the live demo…</p></div><p>In an app, keep the scope in state and pass <code>selectionScope={{ value, onChange, total, query, onQueryChange }}</code>; <code>total</code> defaults to an offset pager's total and <code>query</code> to <code>{ search, filters }</code>. <code>bulkActions(ids, scope)</code> gets the scope: send it to the bulk endpoint as it is. An ids scope names the records; a query scope is <code>{ kind: 'query', query, excludedIds, total }</code>, which the server runs as "matching the query and not excluded". The model (<code>selectAllMatching</code>, <code>setInSelectionScope</code>, <code>selectionScopeCount</code>, <code>selectionQueryKey</code>) is exported for the product's own tests.</p>`) : ''}
    ${item.slug === 'command-palette' ? section('try-command-palette', 'Try it: sources, pages and ranking', `<p>This demo mounts the real <code>@tensor_1/react</code> <code>CommandPalette</code> over a fake server that answers after a short delay. Press Ctrl+K or ⌘K, or the button. Type <kbd class="uix-kbd">vpn</kbd> to search tickets on the server: a loading row appears only if the answer takes a moment, and the rows already shown stay while the next answer loads. Turn on <em>Server fails</em> for the error row; choose it to retry. Type <kbd class="uix-kbd">archive</kbd>: <em>Mark done (Archive)</em> says which alias matched. Choose <em>Assign to…</em> to open a page of people; Escape, or Backspace in an empty field, goes back with your query. Switch the screen to <em>In the queue</em> and the navigation commands lead; nothing is hidden. Commands you choose rise in the ranking and lead the recent list.</p><div class="uix-docs__live" data-live-demo="command-palette-demo"><p class="uix-docs__live-status" data-live-demo-status role="status">Loading the live demo…</p></div><p>Give a source <code>{ id, label, load: (query, signal) =&gt; Promise&lt;items&gt; }</code> and pass <code>signal</code> to <code>fetch</code>: the palette debounces, aborts a search the next keystroke overtakes and drops its late answer. Server results list after the commands in the order the server returns them. An item's <code>page</code> opens a nested page with its own <code>items</code> and <code>sources</code>. <code>aliases</code> are shown when they matched; <code>keywords</code> never are. Set <code>contextBoost</code> from the current screen. Keep frecency with <code>useCommandFrecency()</code> (localStorage by default, or pass a <code>storage</code> adapter that keeps it with the person on the server) and pass it as <code>frecency</code>. The open key belongs to the shortcut registry: <code>shortcut="Mod+K"</code> registers <code>COMMAND_PALETTE_SHORTCUT_ID</code>, so a person's remap applies.</p>`) : ''}
    ${item.slug === 'data-workspace' ? section('try-row-actions', 'Try it: row actions from the keyboard', `<p>This demo mounts the real <code>@tensor_1/react</code> <code>DataWorkspace</code> with <code>getRowActions</code> in a small ticket queue. Focus a ticket and press <kbd class="uix-kbd">Enter</kbd> to open it (the primary action), or Ctrl+K (⌘K on a Mac) for its action panel: every action of the ticket with its keys, searchable, the destructive ones last. Press Ctrl+K or ⌘K again and the panel hands over to the command palette; with no ticket focused, the palette opens at once. <kbd class="uix-kbd">A</kbd>, <kbd class="uix-kbd">P</kbd> and <kbd class="uix-kbd">E</kbd> assign, re-prioritise and resolve the focused ticket, only while focus is in the rows. Archive runs at once and offers Undo; Delete (Ctrl+Backspace or ⌘⌫) asks first. Press <kbd class="uix-kbd">?</kbd> for the sheet: it lists the row keys under the queue, and its switch turns the single keys off while the panel still reaches every action.</p><div class="uix-docs__live" data-live-demo="action-panel-demo"><p class="uix-docs__live-status" data-live-demo-status role="status">Loading the live demo…</p></div><p>Give each action a stable <code>id</code> (its keys, remaps and palette items find it by that), mark one <code>primary</code>, and mark actions that remove or break something <code>destructive</code>: they confirm unless <code>undoable</code>. For any other item (a card, a record header), wrap it in <code>&lt;ActionPanelScope name="…" actions={…}&gt;</code>.</p>`) : ''}
    ${item.slug === 'toast' ? section('try-undo', 'Try it: undo instead of confirm', `<p>This demo mounts the real <code>@tensor_1/react</code> <code>Toaster</code> with its own queue. Resolve a ticket: the toast says so and offers Undo, with a thin bar that runs down the undo window (<code>--uix-hold-undo</code>, 8 s) and stops while the pointer or focus is on the toasts or the tab is hidden, so nobody is raced to the button (WCAG 2.2.1). Resolve a few in a row: they merge into one toast, “Resolved 3 tickets”, and Undo reverts all of them (or one at a time, with the switch). Press <kbd class="uix-kbd">Ctrl</kbd>+<kbd class="uix-kbd">Z</kbd> (<kbd class="uix-kbd">⌘</kbd><kbd class="uix-kbd">Z</kbd> on a Mac) anywhere outside a text field to undo the newest one; in the note field the same keys undo your typing. Press <kbd class="uix-kbd">?</kbd> and the sheet lists it. Start an alert storm: five toasts show and the rest wait in one “7 notifications waiting” toast. Turn on Do not disturb: normal toasts are held until you turn it off, while errors and your own undo toasts still show (WCAG 2.2.4). With reduced motion on, the bar becomes the seconds left, written beside Undo.</p><div class="uix-docs__live" data-live-demo="toast-undo-demo"><p class="uix-docs__live-status" data-live-demo-status role="status">Loading the live demo…</p></div>${proseTable(['API', 'What it does'], [
      ['<code>toast.undoable(message, { onUndo, onCommit })</code>', 'An optimistic action with Undo and a countdown. The window is <code>--uix-hold-undo</code> (8 s; no study gives a length, so it is the kit’s read-and-decide tier, the time a warning stays); pass <code>duration</code> per call, <code>pauseOnHover: false</code> for a commit at an exact time, <code>countdown: false</code> to hide the bar'],
      ['Ctrl/⌘+Z', 'The <code>Toaster</code> registers <code>TOAST_UNDO_SHORTCUT_ID</code> in the shortcut registry’s global scope: it undoes the newest undoable toast and announces “Undone: …”. Never inside a text field or a contenteditable; with nothing to undo the key goes on to the page. <code>undoShortcut={false}</code> on a second Toaster; remap it like any shortcut. <code>toast.undoLatest()</code> does the same from code'],
      ['<code>group</code>, <code>groupMessage</code>', 'Toasts with the same <code>group</code> merge into the open one, which counts up and starts its timer again: <code>groupMessage: (n) =&gt; …</code> words the count (give it a plural label), else the toast shows “×3”. On an undoable group, <code>undoGroup: \'all\'</code> (default) reverts every merged action, <code>\'each\'</code> the newest one at a time'],
      ['Rate limit', 'At most five normal toasts in ten seconds (<code>DEFAULT_TOAST_RATE_LIMIT</code>); the rest wait in one “N notifications waiting” toast whose Show brings them and whose × drops them (reason <code>dropped</code>). <code>toast.configure({ rateLimit: { max, per } })</code>, or <code>false</code>'],
      ['<code>toast.setQuiet(true)</code>', 'Do not disturb for focus work: normal toasts are held, and summarised once it ends. Errors, loading and undoable toasts (<code>priority: \'high\'</code>) always show. <code>useToastQuiet()</code> for a switch'],
    ])}<p>Keep confirmation for what cannot be undone or reaches far (a <code>ConfirmDialog</code>); undo is for frequent, reversible actions.</p>`) : ''}
    ${item.slug === 'task-tray' ? section('try-task-tray', 'Try it: the real TaskTray', `<p>This demo mounts the real <code>@tensor_1/react</code> <code>TaskTray</code> with its own <code>createTaskStore()</code>. Start a job: the pill appears at the bottom of the window, counts the running jobs and opens into the list. Start several, cancel one, let the bulk update fail and retry it. Escape collapses the panel onto the pill.</p><div class="uix-docs__live" data-live-demo="task-tray-demo"><p class="uix-docs__live-status" data-live-demo-status role="status">Loading the live demo…</p></div><p>In an app, mount <code>&lt;TaskTray /&gt;</code> once in the shell beside <code>&lt;Toaster /&gt;</code> and start work from anywhere with <code>tasks.start(title, options)</code> or <code>tasks.run(title, work, options)</code>. The store outlives every page, so a route change keeps the tasks.</p>`) : ''}
    ${item.slug === 'data-workspace' ? section('try-column-resize', 'Try it: resize columns', `<p>This demo mounts the real <code>@tensor_1/react</code> <code>DataWorkspace</code> with <code>onColumnWidthsChange</code>. Drag a header's end edge; or Tab to it and use <kbd>←</kbd> / <kbd>→</kbd> (8 px), <kbd>Shift</kbd> + an arrow (the next stop of the column-width scale: 92, 112, 132, 176, 208, 240, 340 px), <kbd>Home</kbd> / <kbd>End</kbd> (the column's floor and the cap); or click it, without dragging, for a width field with − and +, <em>Fit to content</em> and <em>Default width</em> (the single-pointer way, WCAG 2.5.7). A double-click fits the widest content. The widths are committed once per resize, when it ends, never per pointer move: the line under the table is the view's link, written then.</p><div class="uix-docs__live" data-live-demo="column-resize-demo"><p class="uix-docs__live-status" data-live-demo-status role="status">Loading the live demo…</p></div><p>In a product, keep the widths in the view: pass <code>columnWidths</code> from the view state and write <code>onColumnWidthsChange</code>'s widths into it (<code>ViewState.widths</code>, which <code>serializeView</code> puts in the URL as <code>widths=status:176,title:400</code> and a saved view stores as it is). A column narrows to its <code>minWidth</code>, else 340 px for the <code>uix-col--flex</code> title and 92 px for the rest; <code>resizable: false</code> keeps a column fixed. Resize uses the fixed layout; the cards step of <code>mobile</code> has no grips.</p>`) : ''}
    ${item.slug === 'ai-assistance' ? aiAssistanceSections() : ''}
    ${item.slug === 'sla' ? section('try-sla-timer', 'Try it: the real SlaTimer', `<p>This demo mounts the real <code>@tensor_1/react</code> <code>SlaTimer</code> on your clock: a queue sorted by <code>slaSortValue</code> (most urgent first) and the open ticket's record header. <strong>Skip 10 minutes</strong> moves every deadline closer, so the warning, the urgent diamond and the breach show up without waiting; <strong>Request info</strong> pauses the open ticket's clock with its reason, and the reply resumes it with the deadline moved on by the pause. The header's timer has <code>announce</code>: a crossing is said once through the polite region; the queue's timers stay silent.</p><div class="uix-docs__live" data-live-demo="sla-timer-demo"><p class="uix-docs__live-status" data-live-demo-status role="status">Loading the live demo…</p></div><p>The server owns the clock: pass the instants it computed through its business calendar (<code>dueAt</code>, <code>startedAt</code>, <code>breachedAt</code>, <code>pausedAt</code>, <code>completedAt</code>). Each timer re-renders when its minute or state changes, never on a fixed tick, and not while the tab is hidden.</p>`) : ''}
    ${item.slug === 'area-mark' ? areaMarkSections() : ''}
    ${item.slug === 'sidebar' ? sidebarAreaSections() : ''}
    ${STATUS_COLOUR_SLUGS.has(item.slug) ? statusColourSection() : ''}
    ${section('usage-guidance', 'Usage guidance', `<p>${esc(usage)}</p>${compare(`Reuse the shared ${item.name} contract and verify it in the context where people complete the task.`, `Fork the visual language locally or infer unsupported behavior from the stylesheet alone.`)}`)}
    ${section('accessibility-notes', 'Accessibility notes', `<p>${esc(accessibility)}</p><p>Verify keyboard access, focus visibility, forced colors, 200% zoom, and both UIx themes in the consuming workflow.</p>`)}
    ${section('state-matrix', 'Examples and state matrix', `<p>Examples now live in the same documentation system as the component contract, so variants, combinations, and dense product context stay searchable and versioned together.</p><p><a class="uix-btn uix-btn--primary" href="#${esc(exampleRoute)}">Open ${esc(item.name)} examples</a> <a class="uix-btn uix-btn--outline" href="#all-components">Back to all components</a></p>`)}`;
};

const COMPONENT_DETAILS = {
  'color-picker': ['Choose an exact color for a brand, label or visual property. Keep semantic status colors tied to the theme rather than arbitrary user selections.', 'Open the swatch, edit a six-digit hex value or the HSV controls. Expect a normalized hex value, an updated swatch and contrast feedback. Escape closes the picker and returns focus. Your application stores the chosen value; contrast feedback is advisory, not a validation gate.'],
  'tag-input': ['Collect several short labels in one field. Use a select or combobox when values must come from a controlled vocabulary.', 'Type a label and press Enter or a comma to add it; use each Remove button to remove it. This example trims whitespace and rejects duplicates. In React, TagInput does this with suggestions, validate, maxTags, the keyboard between the field and the chips, and one hidden form value per tag; the app owns the allowed vocabulary and the saved array.'],
  'file-upload': ['Let people choose attachments with a centred UIx button inside a drop zone. Show selected filenames before starting a transfer.', 'Choose files to see a local selection list. No bytes are uploaded by this documentation example. The app owns size/type validation, transfer progress, cancellation, server validation and retry. File selection alone is not upload success.'],
};

const componentPreview = (item) => section('component-preview', 'Preview and markup', `<div data-component-preview="${item.slug}"></div><p class="uix-text-muted">Uses the shared UIx stylesheet. The Code view shows the initial HTML; application behavior is separate.</p>`);

const PORTABLE_SPECIMEN_IMAGE = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 160 96'%3E%3Crect width='160' height='96' rx='12' fill='%23dbeafe'/%3E%3Cpath d='M18 70l32-32 24 24 18-18 50 50H18z' fill='%2360a5fa'/%3E%3Ccircle cx='118' cy='27' r='10' fill='%23f8fafc'/%3E%3C/svg%3E";
const portableSpecimenMarkup = (html) => String(html).replace(/(?:\.\.\/)?assets\/img\/[^"']+/g, PORTABLE_SPECIMEN_IMAGE);

const showcaseTemplateCache = new Map();
const getShowcaseTemplate = (key, html) => {
  let template = showcaseTemplateCache.get(key);
  if (!template) {
    template = document.createElement('template');
    template.innerHTML = html;
    showcaseTemplateCache.set(key, template);
  }
  return template;
};

// Resolve from the same maintained markup as composition pages: no second set of demos.
export const mountComponentPreview = (item, host) => {
  const spec = COMPONENT_SPECIMENS[item.slug];
  if (!spec) throw new Error(`Missing component specimen: ${item.slug}`);
  const page = SHOWCASE_PAGES.find((entry) => entry.slug === spec.route);
  const additional = ADDITIONAL_EXAMPLES.find((entry) => entry.module === item.slug);
  const cacheKey = additional ? `additional:${item.slug}` : `route:${page.slug}`;
  const template = getShowcaseTemplate(cacheKey, additional?.html || page.html);
  const target = template.content.querySelector(spec.anchor || spec.selector);
  if (!target) throw new Error(`Missing specimen selector: ${item.slug} ${spec.selector}`);
  // Explicit parts keep native overlay triggers beside their top-layer content without
  // copying the surrounding docs-only family layout into a consumer example.
  const fragment = spec.parts
    ? spec.parts.map((selector) => template.content.querySelector(selector)?.outerHTML).filter(Boolean).join('\n')
    : page.source === 'advanced'
      ? stripShowcaseFrame(additional?.html || page.html)
    : (spec.container ? target.closest(spec.container).outerHTML : target.closest('[data-tag-example], [data-file-example]')?.outerHTML || target.closest('[data-uix-example]')?.querySelector('.uix-example__preview')?.innerHTML || target.outerHTML);
  if (!fragment) throw new Error(`Missing specimen parts: ${item.slug}`);
  const portableFragment = portableSpecimenMarkup(fragment);
  host.innerHTML = demo(portableFragment, portableFragment, { column: true });
  host.dataset.showcaseSource = page.source;
};

const renderCatalog = () => Object.entries(COMPONENT_GROUPS).map(([group, names]) => section(
  slugify(group),
  group,
  `<div class="uix-docs__component-grid">${names.map((name) => {
    const component = COMPONENT_ITEMS.find((item) => item.name === name);
    const route = NAV_ITEMS.find((item) => item.name === name || (name === 'Input' && item.slug === 'input'));
    const summary = route?.summary || (component.composite ? 'Composite pattern documented in the canonical showcase.' : 'Independently importable production CSS module.');
    return `<a class="uix-docs__component-card${component.composite ? ' uix-docs__component-card--catalog' : ''}" href="#${component.slug}"><strong>${esc(name)}</strong><span>${esc(summary)}</span><em>Open reference →</em></a>`;
  }).join('')}</div>`
)).join('');

const exampleCards = (source) => SHOWCASE_PAGES
  .filter((page) => page.source === source)
  .map((page) => `<a class="uix-docs__component-card" href="#${page.slug}"><strong>${esc(page.title)}</strong><span>${esc(page.summary)}</span><em>Open examples →</em></a>`)
  .join('');

const renderExamplesOverview = () => `${pageHeader('Examples', 'Example gallery', 'See how UIx components work together in forms, workspaces and operational workflows. Each composition connects back to the component contracts it uses.', [`${SHOWCASE_PAGES.length} examples`, `${COMPONENT_ITEMS.filter((item) => !item.composite).length} CSS modules`, 'shared component specimens'])}
  ${section('product-example', 'Complete product composition', `<div class="uix-docs__component-grid">${exampleCards('workspace')}</div>`)}
  ${section('core-examples', 'Foundations and component families', `<div class="uix-docs__component-grid">${exampleCards('core')}</div>`)}
  ${section('advanced-examples', 'Advanced workflow examples', `<div class="uix-docs__component-grid">${exampleCards('advanced')}</div>`)}
  ${section('how-to-read', 'How to read an example', `<ul><li>The component reference owns availability, imports, guidance, and accessibility requirements.</li><li>The example route shows the component in realistic product context and exercises its interaction model.</li><li>The status matrix reports CSS, React, documentation, and demonstration coverage independently.</li></ul><p><a class="uix-btn uix-btn--primary" href="#component-status">Open component status</a></p>`)}`;

const stripShowcaseFrame = (html) => String(html)
  .replace(/^<section\b[^>]*>/i, '')
  .replace(/<\/section>\s*$/i, '')
  .replace(/^\s*<h2>[\s\S]*?<\/h2>\s*<p class="lead">[\s\S]*?<\/p>/i, '');

const renderShowcasePage = (page) => {
  const additional = ADDITIONAL_EXAMPLES
    .filter((example) => example.route === page.slug)
    .map((example) => section(`additional-${example.module}`, example.title, demo(example.html)))
    .join('');
  const related = COMPONENT_ITEMS.filter((item) => COMPONENT_SPECIMENS[item.slug]?.route === page.slug);
  const sourceLabel = page.source === 'advanced' ? 'advanced workflow' : page.source === 'workspace' ? 'product composition' : 'component composition';
  return `${pageHeader('Examples', page.title, page.summary, [sourceLabel, 'live UIx contract', 'integrated reference'])}
    ${section('live-example', 'Live example', `<div class="uix-docs__showcase" data-showcase-source="${page.source}">${stripShowcaseFrame(page.html)}</div>`)}
    ${additional}
    ${section('reference-links', 'Components in this composition', `<div class="uix-cluster">${related.map((item) => `<a class="uix-btn uix-btn--outline" href="#${item.slug}">${esc(item.name)}</a>`).join('')}</div><p><a href="#all-components">All component references</a> · <a href="#examples">Example gallery</a> · <a href="#build-with-uix">Composition guidance</a></p>`)}`;
};

const statusCell = (available, label = 'Available') => available
  ? `<span class="uix-docs__status" data-status="yes"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" focusable="false" class="uix-icon uix-icon--sm" aria-hidden="true"><path d="M20 6 9 17l-5-5"></path></svg>${esc(label)}</span>`
  : '<span class="uix-docs__status" data-status="no"><span aria-hidden="true">—</span>Not available</span>';

const renderComponentStatus = () => {
  const rows = COMPONENT_ITEMS.map((item) => {
    const css = !item.composite;
    const react = REACT_COMPONENT_SLUGS.includes(item.slug);
    return `<tr><th scope="row"><a href="#${item.slug}">${esc(item.name)}</a><span>${esc(item.group)}</span></th><td>${statusCell(css, css ? 'CSS module' : 'Composed')}</td><td>${statusCell(react, 'React')}</td><td>${statusCell(true, 'Reference')}</td><td><a href="#${exampleRouteFor(item)}">Open example</a></td></tr>`;
  }).join('');
  return `${pageHeader('Components', 'Component status', 'Implementation layers are reported independently. A CSS module does not imply a React adapter, and a visual example does not imply a supported behavior API.', [`${COMPONENT_ITEMS.filter((item) => !item.composite).length} CSS modules`, `${REACT_COMPONENT_SLUGS.length} mapped React entries`, `${COMPONENT_ITEMS.length} documented entries`])}
    ${callout('What “covered” means', 'Every row has a maintained reference and an integrated example. CSS and React availability remain explicit so product teams can choose the correct integration without guessing.')}
    ${section('coverage-matrix', 'Coverage matrix', `<div class="uix-docs__status-table"><table class="uix-table"><thead><tr><th scope="col">Component</th><th scope="col">CSS</th><th scope="col">React</th><th scope="col">Docs</th><th scope="col">Examples</th></tr></thead><tbody>${rows}</tbody></table></div>`)}
    ${section('coverage-policy', 'Coverage policy', `<ul><li>New public CSS modules must add a catalogue entry, reference route, and example in the same change.</li><li>React availability is verified from the package export surface, not inferred from a similarly named stylesheet.</li><li>Showcase-only classes must be declared in <code>guide/guide.css</code> and are never presented as product contracts.</li><li>Any class defined in neither production CSS nor the showcase stylesheet fails the documentation coverage test.</li></ul>`)}`;
};

const buttonProps = [
  { name: 'variant', type: "'primary' | 'secondary' | 'outline' | 'ghost' | 'danger' | 'link'", default: 'secondary', description: 'Sets the visual action hierarchy.' },
  { name: 'size', type: "'xs' | 'sm' | 'md' | 'lg'", default: 'md', description: 'Sets the control height and horizontal padding.' },
  { name: 'icon', type: 'boolean', default: 'false', description: 'Creates a square icon-only control.' },
  { name: 'wrap', type: 'boolean', default: 'false', description: 'Allows long labels to wrap onto multiple lines; ignored when icon is true.' },
  { name: 'loading', type: 'boolean', default: 'false', description: 'Shows progress and disables interaction.' },
  { name: 'loadingDelay', type: 'number', default: '300', description: 'Milliseconds before the loading spinner appears; 0 shows it immediately.' },
  { name: 'result', type: "'success' | 'error' | null", default: '—', description: 'Announces and displays the action outcome for 1.5 s before returning to the label.' },
  { name: 'resultLabels', type: '{ success?: string; error?: string }', default: '—', description: 'Overrides the default result text (or configure globally via UixLabelsProvider).' },
  { name: 'shortcut', type: 'KeyShortcut', default: '—', description: 'Displays a keyboard shortcut hint on hover/focus and appends it to the accessible description.' },
  { name: 'shortcutId', type: 'string', default: '—', description: 'Reads active keys for a registered shortcut from ShortcutProvider, reflecting user remaps.' },
  { name: 'disabledReason', type: 'string', default: '—', description: 'With disabled: keeps the button focusable as aria-disabled, takes no press, and shows and announces why in a Tooltip (Usage roles). Silent while enabled; pass it for as long as the button can become unavailable, so toggling disabled keeps the same button and its focus.' },
];

const PAGES = {
  'build-with-uix': () => `${pageHeader('Getting started', 'Build with UIx', 'The style guide is the system: foundations define the visual language, components implement it, and compositions show how the pieces work together.', ['UIx CSS', 'optional React', 'shared theme'])}
    ${section('start-with-the-system', 'Start with the system', `<p>Import the bundle once at the application entry. Use semantic HTML and UIx classes in any framework, or use the React adapters for their supported behavior. UIx does not require Tailwind.</p>${codeBlock('@import "@tensor_1/tokens/bundle";', 'css')}<p><a href="#installation">Installation paths</a> · <a href="#component-status">CSS and React availability</a></p>`)}
    ${section('compose-a-screen', 'Compose a screen', `<p>Use App shell for navigation and workspace structure, Page header for the task title and actions, Card for a related content group, and Field for each label/control/message pair. Use <code>uix-stack</code> for vertical rhythm and <code>uix-cluster</code> for wrapping actions.</p>${demo(`<section class="uix-card"><header class="uix-card__header"><h3 class="uix-card__title">Project settings</h3></header><div class="uix-card__body uix-stack"><label class="uix-field"><span class="uix-field__label">Project name</span><input class="uix-input" value="Customer portal"><span class="uix-field__hint">A name people recognize in navigation.</span></label><div class="uix-cluster"><span class="uix-pill uix-pill--info">Draft</span><span class="uix-text-muted">Changes stay local in this preview.</span></div></div></section>`)}<p>This composition needs no product-specific stylesheet. For a complete workspace, <a href="#examples-workspace">open the workspace composition</a>.</p>`)}
    ${section('choose-the-layer', 'Choose the right styling layer', renderPropsTable([
      {name:'Theme',type:'--uix-*',description:'Set supported brand slots once for the product; switch light/dark with data-theme on the root. See Theming.'},
      {name:'Component',type:'uix-* classes',description:'Use the documented structure, variants and state attributes. Do not override internal selectors per screen.'},
      {name:'Layout',type:'uix-stack / uix-cluster / App shell',description:'Compose existing primitives. For genuinely new layout needs, add a reusable primitive to UIx.'},
      {name:'Behavior',type:'React adapter or application code',description:'Own state, validation and persistence explicitly. CSS styles a state; it does not create a backend or event handler.'},
    ], 'Styling layers'))}
    ${section('expected-result', 'What to expect', `<p>Components inherit the same typography, spacing, surfaces, focus rings and semantic colors in both themes. A product-specific layout may still need CSS; use UIx tokens and contribute repeated patterns back to the system. UIx is an expanding library, not a promise that every possible interface already exists.</p><p><a href="#theming">Theme your product</a> · <a href="#design-tokens">Inspect tokens</a> · <a href="#accessibility">Verify accessibility</a> · <a href="#extend-the-system">Add missing patterns</a></p>`)}`,
  'extend-the-system': () => `${pageHeader('Getting started', 'Extend the system', 'Make each project improve the starting point for the next one. Promote reusable structure and behavior into UIx while keeping product data and policy in the application.')}
    ${section('reuse-first', 'Find the existing contract', `<p>Search the component catalogue and inspect its preview, markup and availability. Check whether a variant or composition solves the need before creating a component. <a href="#all-components">Browse components</a> · <a href="#examples">Explore compositions</a></p>`)}
    ${section('contribution-contract', 'Add a component as one complete change', `<ol><li>Define who needs it, when to use it, input/output, keyboard behavior, empty/loading/error/disabled states and expected appearance.</li><li>Add production styles in <code>packages/tokens/styles/components/&lt;slug&gt;.css</code>, using existing UIx tokens and the component cascade layer. Register the stylesheet in <code>styles/component-list.css</code>.</li><li>If stateful React behavior belongs in the system, add an adapter in <code>packages/react/src/components</code>, export it from <code>src/index.ts</code>, and document the public props. Keep network requests and product policy in the consumer.</li><li>Add a maintained specimen in <code>docs/showcase-data.js</code> and a selector in <code>docs/component-specimens.js</code>. Register the component and specific usage guidance in <code>docs/docs.js</code>. Its own page must visibly render the component.</li><li>Test appearance in both themes, narrow layout, keyboard operation, validation and state transitions. Copy the example into a consumer and confirm it uses published UIx exports.</li><li>Add a changeset for package changes, update the API report when needed, run the repository gates and release through the maintainer workflow. Upgrade consuming projects and verify the actual rendered component.</li></ol>`)}
    ${section('agent-handoff', 'Contract for humans and agents', `${codeBlock('Component: <name and slug>\nUse when: <user task>\nAvoid when: <better alternative>\nInputs and outputs: <values, events, ownership>\nVisual states: <default, focus, disabled, invalid, empty, loading>\nKeyboard: <tab order and shortcuts>\nPreview: <component route and specimen selector>\nIntegration: <CSS imports; React export if available>\nVerification: <behavior checks and screenshots>\nConsumer: <project that proves the contract>', 'text')}<p>Use <a href="${REPO_DOCS}/contract-change-process.md">the contract change process</a> and <a href="${REPO_DOCS}/maintainer-runbook.md">the maintainer runbook</a> for versioning and release rules.</p>`)}
    ${section('completion-gate', 'Completion means usable and documented', `<p>A stylesheet appearing somewhere in a gallery is insufficient. Every catalogue entry must resolve to a visible specimen on its own page. The component-to-specimen registry and browser coverage tests enforce this relationship. New behavior also needs its own interaction tests.</p>`)}`,
  introduction: () => `${pageHeader('Getting started', 'Build enterprise interfaces with less drift.', 'UIx is the shared visual and interaction contract for dense operational products—available as framework-neutral CSS, typed tokens, Tailwind bindings, and React primitives.', [`${COMPONENT_ITEMS.filter((item) => !item.composite).length} CSS modules`, `${REACT_COMPONENT_SLUGS.length} mapped React entries`])}
    <div class="uix-docs__hero-grid">
      <div>
        <div class="uix-docs__hero-actions">
          <a class="uix-btn uix-btn--primary uix-btn--lg" href="#installation">Start building</a>
          <a class="uix-btn uix-btn--outline uix-btn--lg" href="#all-components">Browse components</a>
        </div>
        ${codeBlock(`npm install @tensor_1/tokens @tensor_1/react`, 'terminal')}
      </div>
      <div class="uix-docs__specimen" role="group" aria-label="UIx interface specimen">
        <div class="uix-docs__specimen-top"><span class="uix-docs__specimen-kicker">Service operations</span><span class="uix-pill uix-pill--success"><span class="uix-pill__dot"></span>Healthy</span></div>
        <div><div class="uix-docs__specimen-value">98.7%</div><span class="uix-docs__specimen-kicker">SLA attainment · last 30 days</span></div>
        <div class="uix-docs__spark" role="img" aria-label="SLA trend rising"><span style="height:35%"></span><span style="height:48%"></span><span style="height:44%"></span><span style="height:60%"></span><span style="height:56%"></span><span style="height:76%"></span><span style="height:82%"></span><span style="height:91%"></span></div>
        <div class="uix-docs__specimen-row"><label class="uix-field"><span class="uix-field__label">Queue</span>${selectMarkup({ id: 'intro-queue', value: ['priority'], items: [{ value: 'priority', label: 'Priority incidents' }, { value: 'major', label: 'Major incidents' }, { value: 'all', label: 'All incidents' }] })}</label><button class="uix-btn uix-btn--primary" type="button" data-demo-action="Queue opened">Open queue</button></div>
      </div>
    </div>
    ${section('why-uix', 'One contract, every product surface', `<p>UIx separates stable product semantics from framework choices. The <code>--uix-*</code> contract controls color, type, spacing, motion, and layout; CSS primitives consume that contract; React components add typed behavior without changing the visual language.</p><div class="uix-docs__principles"><div class="uix-docs__principle"><span class="uix-docs__principle-number">01</span><strong>Stack neutral</strong><p>Use the same system in plain HTML, React, Vue, Tailwind, or server-rendered applications.</p></div><div class="uix-docs__principle"><span class="uix-docs__principle-number">02</span><strong>Operational by default</strong><p>Dense tables, state models, overlays, shells, and domain patterns are first-class.</p></div><div class="uix-docs__principle"><span class="uix-docs__principle-number">03</span><strong>Governed change</strong><p>Generated outputs, parity checks, API reports, and accessibility gates keep consumers aligned.</p></div></div>`)}
    ${section('choose-a-path', 'Choose the smallest integration', `<div class="uix-docs__component-grid"><a class="uix-docs__component-card" href="#installation"><strong>CSS bundle</strong><span>Tokens, base styles, motion, utilities, and every component in one import.</span><em>Fastest start →</em></a><a class="uix-docs__component-card" href="#design-tokens"><strong>Tokens only</strong><span>Use the UIx contract with your own components, charts, or native renderer.</span><em>Explore outputs →</em></a><a class="uix-docs__component-card" href="#react"><strong>React primitives</strong><span>Typed components and hooks that render the same production classes.</span><em>Read React guide →</em></a></div>`)}
    ${section('design-position', 'Designed for serious product work', `<p>UIx favors clear hierarchy, compact information density, explicit state, and resilient interaction patterns. It is especially suited to CRM, ITSM, operations, compliance, administration, and internal platforms where a component library must cover more than a marketing surface.</p>${callout('Build-free reference', 'The documentation and style guide consume the shipped CSS directly. If the reference looks wrong, the contract is wrong—there is no parallel documentation theme hiding the problem.')}`)}`,

  installation: () => `${pageHeader('Getting started', 'Installation', 'Adopt the full interface layer or only the contract you need. UIx keeps each path explicit so consumers do not pay for unused layers.', ['npm workspaces', 'CSS exports', 'Tailwind v3/v4'])}
    ${section('bundle', 'Plain CSS', `<p>Use the full bundle when UIx should own tokens, element defaults, utilities, motion, and every component in one import.</p>${codeBlock(`@import "@tensor_1/tokens/bundle";`, 'css')}<p>For minimal route CSS (recommended for Next.js App Router), load tokens + core globally and import feature stylesheets only on the routes that render those widgets.</p>${codeBlock(`/* app/globals.css — global layout, typography, forms, buttons, pills, dialogs, tables */
@import "@tensor_1/tokens/tokens.css";
@import "@tensor_1/tokens/themes/tensor";
@import "@tensor_1/tokens/core.css";

/* route-level feature imports (only where needed) */
@import "@tensor_1/tokens/rich-text.css";
@import "@tensor_1/tokens/charts.css";
@import "@tensor_1/tokens/kanban.css";
@import "@tensor_1/tokens/scheduling.css";
@import "@tensor_1/tokens/diff.css";
@import "@tensor_1/tokens/tree.css";
@import "@tensor_1/tokens/editorial.css";
@import "@tensor_1/tokens/workspace.css";`, 'css')}`)}
    ${section('tailwind', 'Tailwind', `<p>Tailwind v4 consumes UIx’s generated <code>@theme</code> layer. Base element resets live in <code>@layer uix-base</code>; declare the cascade order before imports (with <code>uix-base</code> before the <code>uix.*</code> parent layer) so UIx components and Tailwind <code>@layer utilities</code> always win.</p>${codeBlock(`@layer theme, base, uix-base, uix.tokens, uix.base, uix.util, uix.motion,
  uix.components, components, utilities;

@import "@tensor_1/tokens/tokens.css";
@import "@tensor_1/tokens/themes/tensor";
@import "@tensor_1/tokens/core.css";
@import "@tensor_1/tokens/tailwind";
@import "tailwindcss";`, 'css')}${callout('Why the layer line matters', 'Cascade layer order beats selector specificity. Declaring it first keeps Tailwind utilities above UIx element defaults.', 'warning')}`)}
    ${section('typed-tokens', 'TypeScript and charts', `<p>For ECharts, React Native, canvas renderers, or any non-CSS integration, use the typed output.</p>${codeBlock(`import { cssVar, light, dark, num } from "@tensor_1/tokens/ts";

const chartColor = cssVar.color.chart1; // respects the live brand/theme
const radius = num.radius.md;           // renderer-ready number`, 'ts')}`)}
    ${section('verify', 'Verify the integration', `<ol class="uix-docs__steps"><li><h3>Render a primitive</h3><p>Add a primary button and confirm the component class resolves.</p></li><li><h3>Switch color mode</h3><p>Set <code>data-theme="dark"</code> on <code>&lt;html&gt;</code> and confirm the same markup changes theme.</p></li><li><h3>Test keyboard focus</h3><p>Tab to the control and verify the visible UIx focus ring is not clipped.</p></li></ol>`)} `,

  react: () => `${pageHeader('Getting started', 'React integration', 'The React package adds typed primitives and interaction models while keeping the CSS contract canonical.', ['@tensor_1/react', 'RSC-aware build', 'typed exports'])}
    ${section('setup', 'Set up the package', `${codeBlock(`npm install @tensor_1/tokens @tensor_1/react`, 'terminal')}${codeBlock(`import "@tensor_1/tokens/bundle";
import { Button, Field, Input, StatusPill } from "@tensor_1/react";`, 'tsx')}`)}
    ${section('first-component', 'Build a validated field', `${demo(`<div class="uix-stack" style="width:min(100%,360px)"><label class="uix-field"><span class="uix-field__label" data-required>Email</span><input class="uix-input" type="email" value="maya@example.com" readonly><span class="uix-field__msg"><span class="uix-field__hint">Used for account notifications.</span></span></label><button class="uix-btn uix-btn--primary" type="button" data-demo-action="Changes saved">Save changes</button></div>`, `<Field label="Email" required hint="Used for account notifications.">
  <Input type="email" defaultValue="maya@example.com" />
</Field>
<Button variant="primary">Save changes</Button>`, { language: 'tsx' })}`)}
    ${section('composition', 'Composition rules', `<ul><li>Import the CSS once at the application boundary; components do not inject style at runtime.</li><li>Pass <code>className</code> for layout composition, not to recreate component states.</li><li>Prefer exported interaction models and hooks for tables, dialogs, anchored overlays, calendars, and builders.</li><li>Use the package API report as the exhaustive type reference.</li></ul><p><a data-api-report href="../../react/etc/uix-react.api.md">Open the generated React API report →</a></p>`)}
    ${section('server-components', 'React Server Components', `<p>The package build preserves per-file client boundaries. Import server-safe modules normally and keep browser-dependent interactions at the client edge; do not mark an entire application layout as client code to host a single UIx control.</p>${callout('CSS remains canonical', 'React components render UIx class names. A version bump only changes a bespoke consumer if that consumer actually uses the shared contract.')}`)}`,

  'design-tokens': () => `${pageHeader('Foundations', 'Design tokens', 'One DTCG source generates the CSS variables, Tailwind theme, typed constants, and per-product brand profiles that keep UIx consumers swappable.', ['W3C DTCG source', 'Style Dictionary 4', 'parity gated'])}
    ${section('contract', 'The contract', `<p>Use existing <code>--uix-*</code> names instead of introducing local aliases for concepts UIx already owns. Values may change between compatible releases; semantic names and their meaning are the stable integration boundary.</p>${codeBlock(`.account-summary {
  padding: var(--uix-space-5);
  border: 1px solid var(--uix-border);
  border-radius: var(--uix-radius-lg);
  background: var(--uix-surface);
  color: var(--uix-text);
}`, 'css')}`)}
    ${section('core-families', 'Core families', `<table class="uix-docs__token-table"><thead><tr><th>Family</th><th>Examples</th><th>Use</th></tr></thead><tbody><tr><td>Surface</td><td><code>--uix-bg-app</code><br><code>--uix-surface</code></td><td>Application, panel, and elevated backgrounds</td></tr><tr><td>Text</td><td><code>--uix-text</code><br><code>--uix-text-muted</code></td><td>Primary, supporting, and reverse text roles</td></tr><tr><td>Semantic</td><td><code>--uix-success</code><br><code>--uix-danger-bg</code></td><td>Status, validation, and feedback</td></tr><tr><td>Area</td><td><code>--uix-area-1..6</code><br><code>--uix-area-1..6-bg</code></td><td>Spatial product-area orientation (<a href="#area-tokens">Area tokens</a>)</td></tr><tr><td>Shape</td><td><code>--uix-radius-md</code><br><code>--uix-shadow-popover</code></td><td>Corner and elevation hierarchy</td></tr><tr><td>Rhythm</td><td><code>--uix-space-4</code><br><code>--uix-control-h</code></td><td>Spacing and control density</td></tr><tr><td>Motion</td><td><code>--uix-dur-fast</code><br><code>--uix-ease-out</code></td><td>State and spatial transitions</td></tr></tbody></table>`)}
    ${section('concentric-corners', 'Concentric corners', `<p>When a rounded surface sits inside a rounded container, its corner is the container's corner minus the gap between them, so the two curves stay parallel. A selected segment, a pill tab, a menu row, a listbox option, a chip in a tag field and an input's trailing button follow this rule. The container names its corner and the gap; the nested surface reads the result.</p>${codeBlock(`.filter-bar {
  --uix-radius-outer: var(--uix-radius-lg);             /* the container's corner */
  --uix-radius-inset: calc(1px + var(--uix-space-2));   /* its border plus its padding */
  border: 1px solid var(--uix-border);
  border-radius: var(--uix-radius-outer);
  padding: var(--uix-space-2);
}
.filter-bar__chip { border-radius: var(--uix-radius-inner); }  /* 16 - 9 = 7 px */`, 'css')}<p>Change the container's corner and its nested surfaces follow. The second control sets only <code>--uix-radius-outer: var(--uix-radius-pill)</code>.</p>${demo(`<div class="uix-cluster"><div class="uix-segmented" role="group" aria-label="Status"><button class="uix-segmented__option" type="button" aria-pressed="true">Alle</button><button class="uix-segmented__option" type="button" aria-pressed="false">Offen</button><button class="uix-segmented__option" type="button" aria-pressed="false">Erledigt</button></div><div class="uix-segmented" role="group" aria-label="Status, runde Form" style="--uix-radius-outer: var(--uix-radius-pill)"><button class="uix-segmented__option" type="button" aria-pressed="true">Alle</button><button class="uix-segmented__option" type="button" aria-pressed="false">Offen</button><button class="uix-segmented__option" type="button" aria-pressed="false">Erledigt</button></div></div>`)}<ul><li>The result never goes below 0. Set <code>--uix-radius-inner-min</code> on the nested surface when it should keep a corner even where the gap is as large as the container's corner.</li><li>A pill stays a pill: 999 px less a few pixels still draws a round end.</li><li>Each element works out <code>--uix-radius-inner</code> from the nearest container above it that sets <code>--uix-radius-outer</code>. With no such container it has no value, so a surface that also appears on its own needs a fallback: <code>var(--uix-radius-inner, var(--uix-radius-sm))</code>.</li><li>Set the corner and the gap on the container, never <code>--uix-radius-inner</code> itself: a value set on a parent does not reach its children, because each one works out its own.</li><li>Tailwind: <code>rounded-uix-inner</code>.</li></ul><p>The contract gate fails a hand-computed corner such as <code>calc(var(--uix-radius-md) - 3px)</code>, and a raw pixel in <code>--uix-radius-inset</code> other than the container's own border width.</p>`)}
    ${section('semantic-color', 'Semantic color', `<div class="uix-docs__swatches"><div class="uix-docs__swatch"><div class="uix-docs__swatch-color" style="--swatch:var(--uix-accent)"></div><div class="uix-docs__swatch-meta"><strong>Accent</strong><code>--uix-accent</code></div></div><div class="uix-docs__swatch"><div class="uix-docs__swatch-color" style="--swatch:var(--uix-success)"></div><div class="uix-docs__swatch-meta"><strong>Success</strong><code>--uix-success</code></div></div><div class="uix-docs__swatch"><div class="uix-docs__swatch-color" style="--swatch:var(--uix-warning)"></div><div class="uix-docs__swatch-meta"><strong>Warning</strong><code>--uix-warning</code></div></div><div class="uix-docs__swatch"><div class="uix-docs__swatch-color" style="--swatch:var(--uix-danger)"></div><div class="uix-docs__swatch-meta"><strong>Danger</strong><code>--uix-danger</code></div></div></div>`)}
    ${section('outputs', 'Generated outputs', `${codeBlock(`tokens/base/*.json + tokens/dark/*.json
  ├─ build/css/tokens.css
  ├─ build/tailwind/theme.css
  ├─ build/tailwind/preset.cjs
  └─ build/ts/tokens.{js,d.ts}`, 'text')}<p>Edit DTCG source files, then run the token build. Do not hand-edit generated files: parity and contract checks treat source-to-output agreement as a release gate.</p>`)}`,

  'chart-tokens': () => {
    const sw = (token, name) => `<div class="uix-docs__swatch"><div class="uix-docs__swatch-color" style="--swatch:var(${token})"></div><div class="uix-docs__swatch-meta"><strong>${esc(name)}</strong><code>${token}</code></div></div>`;
    const palette = ['Blue · the series', 'Teal', 'Violet', 'Green', 'Plum', 'Olive', 'Cyan', 'Moss'].map((name, i) => sw(`--uix-chart-${i + 1}`, `${i + 1} · ${name}`)).join('');
    const roles = [
      ['--uix-chart-series', 'Series', 'The one series colour of a glance chart (= chart-1). A second series is the grey comparison.'],
      ['--uix-chart-series-soft', 'Series wash', 'The series colour as a faint fill: the area under a glance line.'],
      ['--uix-chart-grid', 'Grid', 'Solid 1 px hairline behind analytic data. A glance chart (ChartCard) draws three dashed lines in the axis ink instead, and no axis titles.'],
      ['--uix-chart-axis', 'Axis', 'Axis line. Labels use --uix-text-muted.'],
      ['--uix-chart-reference', 'Reference', 'Neutral ink for target, budget and baseline lines.'],
      ['--uix-chart-zone-warning', 'Warning zone', 'Alpha fill for a warning threshold band.'],
      ['--uix-chart-zone-danger', 'Danger zone', 'Alpha fill for a danger threshold band.'],
      ['--uix-chart-forecast-band', 'Forecast band', 'Neutral alpha fill for a forecast or confidence interval.'],
      ['--uix-chart-event', 'Event', 'Marker line and label for deploys, incidents and releases.'],
      ['--uix-chart-partial', 'Partial period', 'Hatch base for an incomplete period.'],
      ['--uix-chart-comparison', 'Comparison', 'Muted ghost line for the previous period.'],
    ].map(([token, name, use]) => `<tr><td><span class="uix-docs__chip-swatch" style="--swatch:var(${token})" aria-hidden="true"></span> <code>${token}</code></td><td>${esc(name)}</td><td>${esc(use)}</td></tr>`).join('');
    return `${pageHeader('Foundations', 'Chart tokens', 'Every UIx chart reads its palette, grid, axes, tooltip and analytic marks from tokens, so a chart with no styling of its own looks like UIx in both themes.', ['8 validated slots', '9 analytic roles', 'uixChartTheme()'])}
    ${section('palette', 'Categorical palette', `<p>Assign slots in this fixed order, one per series, never cycled. A ninth series folds into “Other” or a second chart. Both modes pass the palette checks on adjacent slots: lightness band, chroma ≥ 0.10, colour-vision separation ΔE ≥ 8, normal-vision ΔE ≥ 15 and ≥ 3:1 on the surface (<code>packages/tokens/tests/chart-palette.test.mjs</code>). Toggle the theme to see the dark steps.</p><div class="uix-docs__swatches">${palette}</div>`)}
    ${section('roles', 'Analytic roles', `<p>Thresholds, forecasts and events get their own channel, separate from series colour, so a target line never reads as “series 9”. Status colours stay reserved for status.</p><table class="uix-docs__token-table"><thead><tr><th>Token</th><th>Role</th><th>Use</th></tr></thead><tbody>${roles}</tbody></table>`)}
    ${section('theme', 'The shipped theme', `<p><code>Chart</code> merges <code>uixChartTheme()</code> under your option and re-applies it when the page theme changes, without a remount. Your option always wins; pass <code>theme="none"</code> to opt out.</p>${codeBlock(`import { Chart } from "@tensor_1/react/chart";

// No styling: palette, fonts, grid and tooltip come from tokens.
<Chart title="Throughput" option={{
  xAxis: { type: "category", data: weeks },
  yAxis: { type: "value" },
  series: [{ type: "line", data: merged }],
}} />`, 'tsx')}${codeBlock(`import { mergeChartTheme, uixChartTheme, uixChartTokens } from "@tensor_1/react/chart";

// Raw ECharts: merge the same theme yourself.
const k = uixChartTokens(); // the analytic roles
chart.setOption(mergeChartTheme(uixChartTheme(), {
  series: [{
    type: "line",
    data,
    markLine: {
      lineStyle: { color: k.reference, type: "dashed" },
      data: [{ yAxis: 15 }],
    },
  }],
}));`, 'tsx')}`)}
    ${section('rules', 'Rules', `<p><a class="uix-btn uix-btn--secondary" href="#examples-data-display">Open the chart examples</a></p>${compare('Draw the grid as a quiet solid hairline. Keep dashes for thresholds and projections, so a dashed line always means “not measured”. Label values and legends in text tokens.', 'Dash the gridlines, colour a target line with a series or status hue, or paint axis labels in the series colour.')}`)}`;
  },

  'area-tokens': () => {
    const SLOTS = [
      [1, 'Cobalt', 'Primary operations / service desk'],
      [2, 'Teal', 'Inventory / assets / CMDB'],
      [3, 'Violet', 'Risk / security / lifecycle'],
      [4, 'Plum', 'Governance / compliance'],
      [5, 'Moss', 'Reporting / analytics'],
      [6, 'Slate', 'Administration / platform operations'],
    ];
    const swatches = SLOTS.map(([slot, name]) => `<div class="uix-docs__swatch"><div class="uix-docs__swatch-color" style="--swatch:var(--uix-area-${slot})"></div><div class="uix-docs__swatch-meta"><strong>${slot} · ${esc(name)}</strong><code>--uix-area-${slot}</code></div></div>`).join('');
    const marks = SLOTS.map(([slot, name, example]) => `<tr><td><span class="uix-area-mark" data-area="${slot}" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75"><rect x="4" y="4" width="16" height="16" rx="3"/></svg></span></td><td><strong>${slot} · ${esc(name)}</strong></td><td><code>--uix-area-${slot}</code><br><code>--uix-area-${slot}-bg</code><br><code>--uix-area-${slot}-border</code></td><td>${esc(example)}</td></tr>`).join('');
    const hooks = proseTable(['Hook / class', 'What it sets'], [
      ['<code>[data-area="1..6"]</code>', 'Re-declares scoped <code>--uix-area</code>, <code>--uix-area-bg</code> and <code>--uix-area-border</code> on the element so nested consumers never freeze on a root fallback. <code>[data-module-tone="1..6"]</code> remains as a deprecated alias.'],
      ['<code>.uix-area-mark</code> (<code>--sm</code> 20 px, default 24 px, <code>--lg</code> 32 px, <code>[data-plain]</code>)', 'Rounded-square tinted icon tile — shape-distinct from <code>StatusDot</code> (circle) and <code>StatusPill</code> (capsule). Rendered by React <code>&lt;AreaMark /&gt;</code>.'],
      ['<code>[data-area-edge]</code>', 'Draws a 2 px logical start-edge rule in <code>--uix-area</code> (<code>inset-inline-start: 0</code>) for area containers and navigation groups.'],
      ['<code>.uix-area-icon</code>', 'Tints an inline cross-area reference icon in <code>--uix-area</code> while keeping surrounding link text neutral.'],
    ]);
    return `${pageHeader('Foundations', 'Area tokens', 'A dedicated six-slot spatial orientation channel decoupled from charts and status: area colour marks where you are, never an action or a condition.', ['6 validated slots', 'decoupled from charts', 'AA + CVD gated'])}
    ${section('palette', 'Six area slots', `<p>Assign one stable slot per top-level product area across all themes and locales. Never cycle slots or reuse chart tokens (<code>--uix-chart-*</code>) for navigation chrome. Every slot clears WCAG AA (≥ 4.5:1) against <code>--uix-bg-subtle</code>, <code>--uix-surface</code>, <code>--uix-bg-app</code> and its own composited <code>-bg</code> tint in light and dark modes, separates adjacent slots under normal vision (ΔE ≥ 10) and Machado protan/deutan CVD (ΔE ≥ 8), and stays perceptually clear of <code>danger</code>, <code>warning</code>, <code>attention</code> and <code>success</code>. Toggle the theme to inspect both modes.</p><div class="uix-docs__swatches">${swatches}</div><div class="uix-table-wrap" tabindex="0" role="region" aria-label="Area token slots"><table class="uix-table" data-area-slots><thead><tr><th scope="col">Mark</th><th scope="col">Slot</th><th scope="col">Tokens</th><th scope="col">Typical product area</th></tr></thead><tbody>${marks}</tbody></table></div>`)}
    ${section('three-channels', 'Three-channel colour boundary', `<p>UIx keeps three colour channels strictly orthogonal so orientation never competes with interaction or operational alerts:</p><ul><li><strong>Brand</strong> (<code>--uix-brand</code> / <code>--uix-accent</code>) — actions, links, focus rings, checkboxes, selection and tab underlines.</li><li><strong>Status</strong> (<code>--uix-danger</code>, <code>--uix-warning</code>, <code>--uix-success</code>) — operational health, SLA state, validation and severities (<a href="#status-colour">Status colour</a>).</li><li><strong>Area</strong> (<code>--uix-area-1..6</code>) — spatial orientation only: <a href="#area-mark">AreaMark</a> tiles, <a href="#sidebar">Sidebar</a> leading edges and icons, and cross-area reference icons.</li></ul>${compare('Keep area colour to AreaMark tiles, Sidebar group spines/icons and cross-area list origin icons while leaving page backgrounds, buttons, selection fills and status pills untouched.', 'Tint primary buttons, focus rings, tab underlines, status pills, single-area table rows or full-page banners with area colour, or read raw --uix-area-* tokens directly in product CSS.')}`)}
    ${section('hooks', 'CSS hooks and React primitives', `${hooks}${codeBlock(`import { AreaMark, NavGroup, NavItem } from "@tensor_1/react";

// Page header, record eyebrow, quick-view peek or mixed-list row
<AreaMark area={1} size="sm" icon={<ShieldAlert aria-hidden="true" />} />

// Expanded and collapsed sidebar parity
<NavGroup area={1} label="Service desk" expanded>
  <NavItem href="/incidents" icon={<ShieldAlert />}>Incidents</NavItem>
</NavGroup>

// Mixed-list origin colour (e.g. Favourites)
<NavItem area={2} href="/cmdb/cis" icon={<Boxes />}>Configuration items</NavItem>`, 'tsx')}`)}
    ${section('gates', 'How it is tested', `<p><code>packages/tokens/tests/area-palette.test.mjs</code> (<code>npm run test:tokens</code>) checks every slot in light and dark themes for ≥ 4.5:1 contrast on subtle, surface, app and composited <code>-bg</code>, adjacent normal separation (ΔE ≥ 10), Machado protan/deutan CVD separation (ΔE ≥ 8) and distance from reserved status tones. <code>packages/react/src/area-mark-dom.test.mjs</code> verifies <code>AreaMark</code>, <code>NavGroup</code> and <code>NavItem</code> attributes and accessible semantics.</p><p><a class="uix-btn uix-btn--secondary" href="#area-mark">Open Area mark reference</a> <a class="uix-btn uix-btn--outline" href="#sidebar">Open Sidebar reference</a></p>`)}`;
  },

  'rules-for-apps': () => {
    // The calm-kit rules (2.56) as rules for every app that uses UIx, not one product. The same list
    // is in Docs/design-system.md and in the portfolio UI lessons; keep the three in step.
    const RULES = [
      ['signal-budget', 'Signal budget', [
        'Neutral by default, then <strong>info</strong> (the accent), <strong>attention</strong> (amber) and <strong>critical</strong> (red), in that order of loudness.',
        'Red only as a dot plus words (<a href="#status-pill">StatusDot</a>), for what is broken now.',
        'At most one red-tinted surface per screen: the critical pill is the danger tint, never a solid fill.',
        'A notice (<a href="#alert">Alert</a>, Note, ErrorSummary, toast) never tints its box: the surface stays neutral and the icon carries the tone. Amber means something needs doing, red means something failed; a greeting, a tip or a result is neither.',
        'Tints, dots or coloured text instead of fills. The <a href="#status-colour">status colour policy</a> maps each state to its tone.',
      ]],
      ['brand-neutrals', 'Brand and neutrals', [
        'The brand blue is for actions, links, selection and <code>--uix-chart-1</code>, never a category or a status.',
        'The cool neutrals stay: no warm or tinted greys for backgrounds, surfaces or text.',
      ]],
      ['chart-grammar', 'Chart grammar', [
        'One question per chart; the headline number answers it (<a href="#chart-card">ChartCard</a>).',
        'At most two series, the second a grey comparison. Direct labels, at most three gridlines, no axis titles.',
        'Red is never a series. An empty chart is one sentence.',
        'It draws in on the first load only.',
        'On home and overview surfaces only these forms: a number, a number with a sparkline, an area or line, bars (at most 12, or the days of one month), a bar list, progress to a target, service status.',
      ]],
      ['motion-grammar', 'Motion grammar', [
        'Arrive, respond and settle, with the timings in the motion tokens and the arrival helper (<a href="#motion">Motion</a>, <code>Arrive</code>).',
        'A refresh never replays the arrival.',
        'Reduced motion is a fade of 200 ms or less.',
        'No pulsing, shaking, looping or overshoot on data or status. The only loops are indeterminate loading indicators: Spinner, Skeleton, indeterminate progress.',
        'A state of unknown duration shows text, not only motion.',
      ]],
      ['files', 'Files', [
        'A file takes the colour people know from its program: Word blue, Excel green, PowerPoint orange, PDF red. Every other file takes its kind’s colour; the file kit sets the kinds and their icons.',
        'Each office colour is tuned so it never reads as the danger red, the attention orange or the brand blue.',
      ]],
      ['area-orientation', 'Area orientation', [
        'Use the six dedicated area tokens (<code>--uix-area-1..6</code>, <a href="#area-tokens">Area tokens</a>) via <a href="#area-mark">AreaMark</a> and <a href="#sidebar">Sidebar</a> <code>area</code> props — never borrow <code>--uix-chart-*</code> for chrome.',
        'Area colour marks a place only: never tint buttons, focus rings, checkboxes, selection fills, status pills or full-page backgrounds with area colour, and pair every area hue with an icon or text label.',
      ]],
    ];
    const GATES = [
      ['No loop outside a loader', '<code>check-motion</code> (<code>npm run test:contract</code>), rule <code>loop-not-loading</code>: an infinite animation outside its short allowlist of loading indicators fails the build.'],
      ['Only geometry overshoots', '<code>check-motion</code> (<code>npm run test:contract</code>), rule <code>overshoot-effect</code>: an overshooting curve on opacity, a colour or anything else that is not a transform or clip-path fails the build.'],
      ['Red is never a series', '<code>packages/tokens/tests/chart-palette.test.mjs</code> (<code>npm run test:tokens</code>): a series token that equals a danger role, or sits within dE 10 of one, fails.'],
      ['Critical is not a solid fill', '<code>packages/tokens/tests/calm-kit.test.mjs</code> (<code>npm run test:tokens</code>): a critical or danger status that paints a solid fill, in any treatment or mode, fails.'],
      ['Files keep their program colour', '<code>packages/tokens/tests/file-kinds.test.mjs</code> (<code>npm run test:tokens</code>): an office kind outside its hue band, or any kind within dE 8 of the danger text or the brand blue (dE 7 of the danger dot or the attention orange), fails.'],
      ['Area slots stay legible and clear of status', '<code>packages/tokens/tests/area-palette.test.mjs</code> (<code>npm run test:tokens</code>): an area slot below 4.5:1 AA contrast, too close to an adjacent slot under normal or CVD vision, or colliding with status tones fails.'],
      ['Reduced motion is a short fade', '<code>tests/a11y/calm-kit.spec.mjs</code> and the motion tokens test: the reduced arrival is a fade of 200 ms or less.'],
    ];
    const list = (items) => `<ul>${items.map((item) => `<li>${item}</li>`).join('')}</ul>`;
    return `${pageHeader('Foundations', 'Rules for apps', 'Every app built on UIx follows these rules, whatever its domain. The kit enforces the ones a test can see; the rest are review rules.', ['every app', 'calm by default', 'gated where testable'])}
    <div data-app-rules>${RULES.map(([id, title, items]) => section(id, title, list(items))).join('')}</div>
    ${section('enforced', 'What the kit enforces', `<p>Each of these fails the UIx build when a change breaks the rule, so an app that uses the kit components gets them for free. A product that styles its own status or chart colours is held to the same rules in review.</p><div class="uix-table-wrap" tabindex="0" role="region" aria-label="Rules the kit enforces"><table class="uix-table" data-app-rule-gates><thead><tr><th scope="col">Rule</th><th scope="col">Gate</th></tr></thead><tbody>${GATES.map(([rule, gate]) => `<tr><td>${esc(rule)}</td><td>${gate}</td></tr>`).join('')}</tbody></table></div>`)}`;
  },
  'usage-roles': () => {
    // HAR-2816: the usage roles, approved 2026-11-09 as drawn (TENSOR har-2816-entwurf.png).
    const pill = (tone, text) => `<span class="uix-pill uix-pill--${tone}"><span class="uix-pill__dot"></span>${esc(text)}</span>`;
    const dot = (tone, text) => `<span class="uix-status-dot uix-status-dot--${tone}">${esc(text)}</span>`;
    const ROLES = [
      ['neutral', 'Neutral', 'The default: facts, counts, lifecycle states, priorities and routine absences.', 'Inaktiv seit 92 Tagen'],
      ['info', 'Info', 'Worth noticing with no pressure to act: in flight, new, unread.', 'Neue Version verfügbar'],
      ['success', 'Success', 'The one achieved outcome a person waits for.', 'Prüflauf bestanden'],
      ['warning', 'Warning', 'Act soon: a deadline near, a value drifting.', 'Support endet in 42 Tagen'],
      ['critical', 'Critical', 'Broken or breached now, and rare: a dot and words, at most one red surface per screen.', 'Lizenz um 3 überbucht'],
    ];
    const roles = `<div class="uix-table-wrap" tabindex="0" role="region" aria-label="Status roles"><table class="uix-table" data-status-roles><thead><tr><th scope="col">Role</th><th scope="col">Use it for</th><th scope="col">Example</th></tr></thead><tbody>${ROLES.map(([role, name, use, text]) => `<tr data-role="${role}"><td>${dot(role, name)}</td><td>${esc(use)}</td><td>${pill(role, text)}</td></tr>`).join('')}</tbody></table></div>`;
    const APPLIED = [
      ['Member not signed in for 92 days', 'neutral', pill('neutral', 'Inaktiv · 92 Tage')],
      ['Support ends in 42 days', 'warning', pill('warning', 'Supportende in 42 Tagen')],
      ['Support end passed', 'critical', dot('critical', 'Supportende seit 12 Tagen überschritten')],
      ['Control run: object not applicable', 'neutral', pill('neutral', 'Nicht anwendbar')],
      ['Delete a licence', 'destructive', '<span class="uix-text-muted">under “Mehr”; red only on the confirm button</span>'],
    ];
    const applied = `<div class="uix-table-wrap" tabindex="0" role="region" aria-label="Roles applied in a product"><table class="uix-table" data-roles-applied><thead><tr><th scope="col">Situation</th><th scope="col">Role</th><th scope="col">Shown as</th></tr></thead><tbody>${APPLIED.map(([situation, role, shown]) => `<tr><td>${esc(situation)}</td><td>${esc(role)}</td><td>${shown}</td></tr>`).join('')}</tbody></table></div>`;
    const tokens = (rows) => `<table class="uix-docs__token-table uix-docs__token-table--prose"><thead><tr><th>Token</th><th>Role</th></tr></thead><tbody>${rows.map(([t, r]) => `<tr><td><code>--uix-${t}</code></td><td>${r}</td></tr>`).join('')}</tbody></table>`;
    return `${pageHeader('Foundations', 'Usage roles', 'What each colour is for and when not to use it: surfaces, text, controls, selection, disabled and the five status roles.', ['five status roles', 'colour is never the only cue', 'tested in both themes'])}
    ${section('status-roles', 'Status by meaning', `<p>Pick the role from what the state means for the person reading it, never from how important the screen feels. Neutral is the default; most of a screen is neutral. The <a href="#status-colour">status colour policy</a> maps domain states onto these roles and sets the treatment per surface; for spatial product-area orientation, use the separate <a href="#area-tokens">area tokens</a> channel.</p>${roles}${callout('Words first', 'Every status carries words (and a dot or an icon); colour is never the only cue. Red only when something is broken now, at most one red surface per screen; elsewhere a critical state is a dot and words.', 'warning')}`)}
    ${section('controls', 'Controls: interactive, selected and disabled', `<p>One primary action per decision area; secondary is the default; ghost for low-emphasis actions in toolbars. Selected is a surface and a hairline on its track, never a hue alone. Disabled is muted text, no fill and a hairline, with the not-allowed cursor and a reason, so it differs from enabled without relying on colour. A form control's edge (input, textarea, select, tag input, code cell) is <code>--uix-control-border</code>: at least 3:1 on every surface, light and dark, because an empty field is the colour of its surface and its edge alone shows where to type; <code>--uix-control-border-hover</code> is one step stronger.</p>${demo(`<div class="uix-stack" style="--gap:var(--uix-space-4)"><div class="uix-cluster"><button class="uix-btn uix-btn--primary" type="button" data-demo-action="Zugewiesen">Zuweisen</button><button class="uix-btn uix-btn--secondary" type="button" data-demo-action="Vorschau geöffnet">Vorschau</button><button class="uix-btn uix-btn--ghost" type="button" data-demo-action="Abgebrochen">Abbrechen</button><button class="uix-btn uix-btn--secondary" type="button" disabled title="Keine Änderungen zum Speichern">Speichern</button></div><div class="uix-segmented" role="group" aria-label="Filter"><button class="uix-segmented__option" type="button" aria-pressed="true">Alle</button><button class="uix-segmented__option" type="button" aria-pressed="false">Ruhend</button></div></div>`, `<Button variant="primary">Zuweisen</Button>
<Button>Vorschau</Button>
<Button variant="ghost">Abbrechen</Button>
<Button disabled disabledReason="Keine Änderungen zum Speichern">Speichern</Button>`)}${tokens([
      ['accent', 'interactive: the primary action; with <code>--uix-ring</code> the focus ring. Never a status.'],
      ['link', 'interactive: a link in prose'],
      ['choice-border', 'interactive: the edge of an unchecked checkbox or radio, the only thing that draws it (&ge; 3:1 on every row and surface)'],
      ['control-border', 'interactive: the edge of an input, textarea, select or tag input; &ge; 3:1 on every surface, light and dark (an empty field is the colour of its surface)'],
      ['control-border-hover', 'interactive: that edge under the pointer, one step stronger'],
      ['selected-bg', 'selected: the chosen option on its track'],
      ['selected-border', 'selected: the hairline that marks it (&ge; 3:1 on the track)'],
      ['disabled-text', 'disabled: the label of an unavailable control'],
      ['disabled-border', 'disabled: the hairline it keeps so it still reads as a control'],
    ])}<p>React: <code>&lt;Button disabled disabledReason="…"&gt;</code> keeps the button focusable as <code>aria-disabled</code>, takes no press, and shows and announces the reason in a Tooltip.</p>`)}
    ${section('surfaces-text', 'Surfaces and text', tokens([
      ['bg-app', 'surface: the page behind everything'],
      ['surface', 'surface: cards, panels, tables'],
      ['table-head-bg', 'surface: the table header band; the same surface as the card in light, a visible step above it in dark'],
      ['border', 'surface: row dividers, card edges and the header rule; in dark &ge; 1.35:1 on the card and the page'],
      ['bg-chrome', 'surface: the quiet sidebar, one step behind the page'],
      ['bg-subtle', 'surface: a track, a quiet band, a secondary button'],
      ['text', 'text: content and labels'],
      ['text-hushed', 'text: secondary text and the neutral status words'],
      ['text-muted', 'text: hints, metadata and disabled labels'],
    ]) + `<p>Dark separates by edges and steps, not by shadow: a black shadow cannot show on a near-black page. The page, the card and the table header are three visible steps, the card has a lit top edge, a selected row carries an accent edge on its leading cell (<code>--uix-row-selected-edge</code>) over a tint that keeps a checked checkbox at 3:1, and the side peek dims the list beside it lightly (<code>--uix-scrim-peek</code>), so the rows a person steps through stay legible. <code>packages/tokens/tests/dark-separation.test.mjs</code> holds each value; light is pinned unchanged.</p>`)}
    ${section('applied', 'Applied in a product', `<p>TENSOR, in German: a routine absence stays neutral and only a true breach is critical.</p>${applied}`)}
    ${section('react', 'Fold a pill tone onto a role', `<p>A product that keeps the finer <code>StatusPill</code> vocabulary (SLA, priority, time pressure) folds it onto the five roles with <code>statusRoleOf</code>, for a <code>StatusDot</code> or a surface.</p>${codeBlock(`import { StatusDot, statusRoleOf } from "@tensor_1/react";

<StatusDot tone={statusRoleOf("sla-breached")}>SLA seit 2 Std. überschritten</StatusDot>`, 'tsx')}<p>A severity has its own ramp: <code>severityTone</code> sends critical to the red tone, high to amber and medium and low to neutral. Never colour severity through a generic status map. It sends “high” to red, and every High on the screen spends the red budget. The <code>uix-page-rules</code> gate flags a hand map that does.</p>${codeBlock(`import { StatusPill, severityTone } from "@tensor_1/react";

<StatusPill tone={severityTone(finding.severity)} treatment="dot">Hoch</StatusPill>`, 'tsx')}`)}
    ${section('gates', 'How it is tested', `<p><code>packages/tokens/tests/usage-roles.test.mjs</code> (<code>npm run test:tokens</code>) measures every pair a role promises in light and dark, for the default palette and every product theme: text AA on each surface layer, the primary label and links AA, the focus ring and the selected hairline &ge; 3:1, the disabled label readable and &ge; 2:1 away from the enabled one, and each status role's words AA on the surface and on its tint. It also fails a disabled button that fades instead of dropping its fill. <code>packages/tokens/tests/choice-border-contrast.test.mjs</code> holds the unchecked checkbox and radio edge at &ge; 3:1 on the surfaces, the plain, zebra and hovered row and the app background, in every theme, both modes, more contrast and print. <code>packages/react/src/usage-roles-dom.test.mjs</code> holds <code>statusRoleOf</code> and the disabled reason.</p>`)}`;
  },
  'status-colour': () => {
    // The status colour policy (HAR-1564, colour K3 of the 2026-10-07 operator review).
    const pill = (tone, text, treatment = 'soft') => `<span class="uix-pill uix-pill--${tone}${treatment === 'soft' ? '' : ` uix-pill--${treatment}`}"><span class="uix-pill__dot"></span>${esc(text)}</span>`;
    const MATRIX = [
      ['New, draft, submitted', 'Lifecycle', 'neutral'],
      ['Approved, scheduled, on hold', 'Lifecycle', 'neutral'],
      ['Active, healthy, on track', 'Lifecycle', 'neutral'],
      ['Closed, merged, archived', 'Lifecycle', 'neutral'],
      ['Cancelled, rejected', 'A decision, not a failure', 'neutral'],
      ['In progress, in review, deploying', 'In flight', 'progress'],
      ['Restored, recovered, succeeded after a failure', 'Positive outcome worth noticing', 'success'],
      ['Due soon, at risk, waiting too long', 'Attention needed soon', 'warning'],
      ['Failed, breached, blocked', 'Actionable now', 'danger'],
      ['SEV-1, critical incident', 'Broken now: the danger tint and words, never a solid fill', 'critical'],
    ];
    const matrix = `<div class="uix-docs__status-table" data-status-matrix tabindex="0" role="region" aria-label="Status colour mapping matrix"><table class="uix-table"><thead><tr><th scope="col">State</th><th scope="col">Category</th><th scope="col">Table (dot)</th><th scope="col">Header (soft)</th><th scope="col">Flag (outline)</th></tr></thead><tbody>${MATRIX.map(([state, category, tone]) => `<tr><td>${esc(state)}</td><td>${esc(category)}</td><td>${pill(tone, tone, 'dot')}</td><td>${pill(tone, tone)}</td><td>${pill(tone, tone, 'outline')}</td></tr>`).join('')}</tbody></table></div>`;
    // One ITSM queue, twice: colour as the state (today) and colour as the exception (the policy).
    const ROWS = [
      ['INC-4821', 'Disk pressure on db-03', ['info', 'New'], ['neutral', 'New'], ['success', '2h 14m'], null, ['p3', 'P3'], null],
      ['INC-4822', 'DNS flap in eu-west', ['warning', 'In progress'], ['progress', 'In progress'], ['attention', '32m'], ['warning', 'Due in 32m'], ['p2', 'P2'], null],
      ['INC-4823', 'Certificate expiry on api-gw', ['attention', 'Waiting on vendor'], ['neutral', 'Waiting on vendor'], ['success', '5h'], null, ['p3', 'P3'], null],
      ['INC-4824', 'Payments API returns 502', ['danger', 'In progress'], ['progress', 'In progress'], ['overdue', 'Breached 14m'], ['danger', 'Breached 14m'], ['p1', 'P1'], ['critical', 'SEV-1']],
      ['INC-4825', 'VPN disconnects randomly', ['success', 'Resolved'], ['neutral', 'Resolved'], ['success', 'Met'], null, ['p4', 'P4'], null],
      ['INC-4826', 'Duplicate change request', ['danger', 'Cancelled'], ['neutral', 'Cancelled'], ['success', '—'], null, ['p5', 'P5'], null],
    ];
    const queue = (policy) => `<div class="uix-table-wrap" tabindex="0" role="region" aria-label="${policy ? 'Queue with the policy' : 'Queue with colour as the state'}" data-status-queue="${policy ? 'do' : 'dont'}"><table class="uix-table"><thead><tr><th scope="col">Incident</th><th scope="col">Status</th><th scope="col">SLA</th><th scope="col">Priority</th></tr></thead><tbody>${ROWS.map(([id, title, oldState, newState, oldSla, newSla, prio, sev]) => `<tr><td><strong>${esc(title)}</strong><span class="uix-cell-sub uix-cell-sub--tabular">${esc(id)}</span></td><td>${policy ? `${sev ? pill(sev[0], sev[1]) + ' ' : ''}${pill(newState[0], newState[1], 'dot')}` : pill(oldState[0], oldState[1])}</td><td>${policy ? (newSla ? pill(newSla[0], newSla[1], 'outline') : `<span class="uix-cell-sub--tabular">${esc(oldSla[1])}</span>`) : pill(oldSla[0], oldSla[1])}</td><td>${policy ? `<span>${esc(prio[1])}</span>` : pill(prio[0], prio[1])}</td></tr>`).join('')}</tbody></table></div>`;
    return `${pageHeader('Foundations', 'Status colour', 'Every product maps its domain states to colour by one policy: neutral first, colour only for what a person should notice, and a budget per screen.', ['neutral-first', 'treatment by surface', 'colour budget'])}
    ${section('rules', 'The rules', `<ol data-status-rules><li><strong>Neutral is the default.</strong> Every lifecycle state is neutral: new, draft, submitted, approved, scheduled, on hold, closed, cancelled, rejected, merged, archived, active, healthy.</li><li><strong>Blue</strong> (<code>progress</code>) means in flight: in progress, in review, deploying.</li><li><strong>Green</strong> (<code>success</code>) means a positive outcome worth noticing, such as restored after a failure. It never means on track, active or closed.</li><li><strong>Amber</strong> (<code>warning</code>, <code>attention</code>) means attention needed soon.</li><li><strong>Red</strong> (<code>danger</code>) means failed, breached or blocked, and actionable now. Cancel and reject are decisions, not failures: they stay neutral.</li><li><strong>Critical</strong> (<code>critical</code>, SEV-1: broken now) is the danger tint with semibold danger words, never a solid fill; at most one red-tinted surface per screen, and elsewhere red is a dot and words (<a href="#rules-for-apps">Rules for apps</a>).</li><li><strong>Colour budget:</strong> at most one filled hued pill per row; at most three hues on a screen outside charts; if more than 30% of the rows carry a filled hue, the mapping is wrong.</li><li><strong>Treatment by surface:</strong> a table cell uses <code>dot</code>, a record's own header uses <code>soft</code>, a flag among other chrome uses <code>outline</code> (<a href="#status-pill">Status pill</a>).</li><li><strong>Trends</strong> are coloured by sentiment, not by direction: a rise in breached SLAs is red (<a href="#stat-tile">Stat</a> <code>trend.sentiment</code>).</li><li><strong>Dark mode</strong> follows the targets below.</li></ol>`)}
    ${section('matrix', 'Mapping matrix', `<p>Map each domain state to a category first, then to the tone of that category. The treatment follows the surface, never the state.</p>${matrix}`)}
    ${section('do-dont', 'One queue, two mappings', `<p>The same six incidents. With colour as the state, every row shouts and the breach is one red among many. With the policy, the screen is calm, and the three things to act on — the SEV-1, the breach, the SLA due in 32 minutes — are the only colour.</p><div class="uix-stack" style="--gap:var(--uix-space-4)"><h3>Don’t: colour as the state</h3>${queue(false)}<h3>Do: neutral first, colour as the exception</h3>${queue(true)}${compare('Map lifecycle states to neutral and keep colour for what someone should act on; one filled pill per row at most.', 'Give every state its own hue, colour cancelled red, or colour “on track” green.')}</div>`)}
    ${section('budget', 'The colour budget', `<p>Count before you ship a screen. Outside charts: at most three hues, at most one filled hued pill per row, and filled hues on no more than 30% of the rows. The do-queue above uses three hues (blue, amber, red), one filled pill (the SEV-1) on one row of six (17%).</p>${callout('When the budget does not fit', 'If a screen needs more colour than the budget allows, the mapping is wrong: move lifecycle states back to neutral, and turn soft pills in a table into dots.', 'warning')}`)}
    ${section('dark-mode', 'Dark-mode targets', `<p>The dark status ramp is calm and balanced (HAR-1562): status text sits at OKLCH lightness 75–79% with chroma at most 0.10, solids (the dots) at chroma at most 0.14, and tints at 12% over the surface, so no hue out-shouts the text around it. <code>packages/tokens/tests/status-ramp.test.mjs</code> holds every status token to these numbers. Every dot clears 3:1 against the surface in both themes: the pale hues (success, warning, amber) mix 40% of their text colour into the solid.</p>`)}
    ${section('accessibility-notes', 'Accessibility notes', `<p>Colour never carries a state alone: every pill has its label, every trend its arrow and spoken direction. In forced-colors mode the dots are drawn in the system text colour.</p>`)}`;
  },
  theming: () => `${pageHeader('Foundations', 'Theming', 'UIx ships light and dark modes from the same semantic contract, with two write-only brand slots for product identity.', ['light + dark', 'no-flash', 'brand profiles'])}
    ${section('color-mode', 'Set the color mode', `<p>Apply the theme to the document root. Components inherit the correct semantic values without variant-specific markup.</p>${codeBlock(`<html data-theme="dark">`, 'html')}${codeBlock(`document.documentElement.dataset.theme = "dark";`, 'js')}`)}
    ${section('no-flash', 'Avoid a theme flash', `<p>Resolve the saved preference before styles paint. If no explicit preference exists, follow the operating system.</p>${codeBlock(`const saved = localStorage.getItem("uix-theme");
const theme = saved || (matchMedia("(prefers-color-scheme: dark)").matches
  ? "dark"
  : "light");
document.documentElement.dataset.theme = theme;`, 'js')}`)}
    ${section('display-preferences', 'Theme, contrast, text size, motion, transparency, density and focus ring', `<p>The same root attributes carry the rest of a person's display choices: <code>data-contrast="more"</code> (stronger secondary text and hairlines), <code>data-text-scale="sm|lg|xl"</code>, <code>data-motion="reduce"</code>, <code>data-transparency="reduce"</code> (no blur behind dialogs, drawers, progress overlays and arriving rows, and firmer scrims; <code>data-contrast="more"</code> implies it), <code>data-density="compact|comfortable"</code> and <code>data-focus-ring="always"</code> (keeps the <code>--uix-ring</code> focus outline visible on every focused control, after a pointer click as well as keyboard navigation, while leaving <code>tabindex="-1"</code> focus targets alone). In React, <code>&lt;DisplayPreferences&gt;</code> and <code>&lt;ThemeSwitcher&gt;</code> write and remember display preferences, and <code>displayPreferencesScript()</code> in the document head applies them before the first paint (<a href="#display-preferences">Display preferences</a>).</p>${codeBlock(`<head>
  <script>{displayPreferencesScript("staff-display")}</script>
</head>
<ThemeSwitcher storageKey="staff-display" display="icons" />`, 'tsx')}`)}
    ${section('brand', 'Brand a product', `<p>Override only the write slots. Accent, links, rings, and muted brand surfaces re-chain automatically.</p>${codeBlock(`:root {
  --uix-brand: #16a34a;
  --uix-brand-fg: #000000;
}

:root:where(.dark, [data-theme="dark"]) {
  --uix-brand: #22c55e;
}`, 'css')}${callout('Prefer a shipped profile', 'Tensor, POSx, SHOPx, and Mission Control profiles are available as package exports. Use a profile before adding a new product override.')}`)}
    ${section('preview', 'Theme-safe composition', `${demo(`<div class="uix-stack"><div class="uix-alert uix-alert--info"><span class="uix-alert__icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="M12 16v-4M12 8h.01"/></svg></span><div><div class="uix-alert__title">Semantic by construction</div><div class="uix-alert__body">This surface follows both theme and brand overrides.</div></div></div><div class="uix-cluster"><button class="uix-btn uix-btn--primary" type="button" data-demo-action="Primary action completed">Primary action</button><button class="uix-btn uix-btn--secondary" type="button" data-demo-action="Secondary action completed">Secondary</button></div></div>`, `<div class="uix-alert uix-alert--info">…</div>
<button class="uix-btn uix-btn--primary">Primary action</button>`, { column: true })}`)}`,

  motion: () => {
    const table = (head, rows) => `<table class="uix-docs__token-table uix-docs__token-table--prose"><thead><tr>${head.map((h) => `<th>${h}</th>`).join('')}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
    return `${pageHeader('Foundations', 'Motion', 'Motion earns its place by answering a question the user has right now. Entrances decelerate, exits are faster and never accelerate, and reduced motion removes movement but keeps feedback.', ['routine UI ≤ 300 ms', 'tokens only', 'gated by check-motion'])}
    ${section('purpose', 'Motion answers a question', `<p>Every animation answers one of four questions, or it does not ship:</p><ol><li><strong>Did it register?</strong> Press feedback, focus, the toggle moving.</li><li><strong>Is it working?</strong> Pending state, progress.</li><li><strong>Did it work?</strong> Success or failure in place; a toast for an outcome out of view.</li><li><strong>What changed, and where did it go?</strong> A value-changed highlight, an insert or removal, a panel opening from its trigger.</li></ol><p>Beyond those, motion may orient a spatial change (a drawer comes from the edge it returns to) or mark a genuine peak in an occasional journey. “It looks nicer” is never a purpose on a surface used daily.</p>`)}
    ${section('frequency', 'Frequency sets the budget', `<p><strong>The more often something is seen, the less it moves.</strong> Daily controls settle in about 150 ms or less, and anything started from the keyboard is instant. Occasional surfaces (a modal, a drawer, a toast, a first-run moment) keep their fuller motion. Simple feedback reads best at about 100 ms and large changes at 200–300 ms, with frequent animations shorter still (Nielsen Norman Group); highlights take about 150 ms (Atlassian); keyboard actions are never animated, and once one tooltip is open its neighbours appear instantly (Emil Kowalski’s animation standards).</p>${table(['How often the person does it', 'Motion budget'], [
      ['Keyboard-initiated, or 100+ times a day (command palette, list keyboard navigation, shortcuts, typing)', '<strong>None.</strong> Instant.'],
      ['Tens of times a day (row hover, tab switch, triage, assign, status change)', 'State feedback only: ≤ 150 ms, no travel, no flourish.'],
      ['Occasional (dialogs, drawers, toasts, saves, bulk actions)', 'Standard: 150–250 ms enter.'],
      ['Rare (request submitted, first run, a milestone)', 'A modest moment of delight; never blocks, never repeats, never gamified.'],
    ])}<p>What the rule sets for the kit’s daily controls (it took back the 2.60 animate-ui pace there; the occasional surfaces keep it):</p>${table(['Control', 'From the pointer', 'From the keyboard'], [
      ['Menu and Select list', 'Grows from .95 over <code>--uix-dur-menu</code> (120 ms) on <code>--uix-ease-out</code>, its rows with it (no stagger); leaves over <code>--uix-dur-exit-fast</code>', 'Instant (<code>[data-uix-key-opened]</code>)'],
      ['Hover highlight (Menu, Select, Sidebar)', 'Shows at once; moves between rows over <code>--uix-dur-glide-hover</code> (90 ms) on <code>--uix-ease-out</code>; fades out over <code>--uix-dur-exit-fast</code>', 'Never moves: the focused or active row paints its own background, and a key press takes the pointer’s mark away'],
      ['Sidebar group', 'No height animation; the rows fade in together and the chevron turns over <code>--uix-dur-fast</code>', 'Instant'],
      ['Checkbox', 'Fills and ticks at once, done within <code>--uix-dur-check</code> (120 ms)', 'The same: a tick is the answer, not a transition'],
      ['Radio', 'The dot grows from .6 over <code>--uix-dur-fast</code> on <code>--uix-ease-out</code>, no overshoot', 'The same'],
      ['Tooltip', 'After the 400 ms hover delay the first bubble grows from .95 over <code>--uix-dur</code>; a neighbour within <code>--uix-delay-tooltip-skip</code> is simply there (<code>[data-uix-instant]</code>)', 'Opens on focus at once'],
      ['Side peek', 'Slides in over <code>--uix-dur-slow</code> (240 ms) on <code>--uix-ease-out</code>, no overshoot', 'Instant (<code>useDialog</code>)'],
      ['Dashboard arrival', 'Numbers count up over <code>--uix-dur-arrive-count</code> (300 ms); give <code>Arrive</code> a <code>name</code> so a product dashboard arrives once per session', '—'],
      ['Animated icons', 'Opt-in (<code>animate</code>), off by default, every motion within 400 ms', 'Never'],
    ])}`)}
    ${section('latency', 'Timing and latency ladder', `${table(['Time since input', 'What the user must see'], [
      ['≤ 100 ms', 'Acknowledgement: pressed state, toggle moved, the field accepted the keystroke.'],
      ['100–300 ms', 'Nothing new. A spinner that would flash for 150 ms is noise.'],
      ['> 300 ms', 'A pending indicator in place (Button <code>loading</code>, a busy region), shown for at least ~500 ms once it appears so it does not flicker.'],
      ['> 1 s', 'The pending indicator says what is happening; long lists keep their previous rows.'],
      ['> 10 s', 'Determinate progress, the current step, and a way to leave while it continues in the background with a notification.'],
    ])}<p>Interactive responses target ≤ 400 ms at p75 (the Doherty threshold). Never add delay to look thorough.</p>`)}
    ${section('tokens', 'Tokens', `${codeBlock(`.surface {
  /* enter: strong ease-out at the enter duration */
  transition: opacity var(--uix-dur) var(--uix-ease-out),
              transform var(--uix-dur) var(--uix-ease-out);
}
.surface[data-leaving] {
  /* exit: about two-thirds of the enter, still ease-out — never ease-in */
  transition-duration: var(--uix-dur-exit);
}`, 'css')}${table(['Token', 'Value', 'Use'], [
      ['<code>--uix-dur-fast</code> / <code>--uix-dur-exit-fast</code>', '120 / 80 ms', 'Press, hover and state feedback; popovers, menus, select and tooltips'],
      ['<code>--uix-dur</code> / <code>--uix-dur-exit</code>', '160 / 110 ms', 'The bulk bar, a toast stack’s glide, a toast’s exit (it enters at <code>--uix-dur-slow</code>)'],
      ['<code>--uix-dur-slow</code> / <code>--uix-dur-exit-slow</code>', '240 / 160 ms', 'Modal, drawer, side peek'],
      ['<code>--uix-dur-slower</code>', '320 ms', 'Large surfaces only; routine UI stays ≤ 300 ms'],
      ['<code>--uix-delay-tooltip</code> / <code>--uix-delay-tooltip-skip</code>', '400 / 300 ms', 'Tooltip hover delay; a neighbour hovered inside the skip window opens at once'],
      ['<code>--uix-loop-spin</code>, <code>--uix-loop-progress</code>, <code>--uix-loop-shimmer</code>, <code>--uix-loop-ping</code>, <code>--uix-loop-blink</code>', '600 / 1200 / 1400 / 1600 / 1100 ms', 'One cycle of a looping indicator'],
      ['<code>--uix-loop-pulse</code>', '2000 ms', 'The reduced-motion opacity pulse that replaces every loop'],
      ['<code>--uix-dur-highlight</code>', '2400 ms', 'An arrival tint fading back; a held signal, not movement'],
      ['<code>--uix-dur-change</code>', '1200 ms', 'A change tint on the row or field that changed'],
      ['<code>--uix-delay-pending</code> / <code>--uix-hold-pending</code>', '300 / 500 ms', 'A pending indicator appears after 300 ms and, once shown, stays at least 500 ms'],
      ['<code>--uix-hold-result</code>', '1500 ms', 'An in-place result (success, error, copied) holds, then returns to rest'],
      ['<code>--uix-hold-undo</code>', '8000 ms', 'An undo toast’s window; its countdown bar shrinks over it on <code>transform</code> and stops with the paused timer. Not a transition budget'],
      ['<code>--uix-ease-out</code> / <code>--uix-ease-out-strong</code>', '', 'Entrances and exits'],
      ['<code>--uix-ease-in-out</code>', 'cubic-bezier(.77,0,.175,1)', 'Movement already on screen'],
      ['<code>--uix-ease-glide</code> / <code>--uix-dur-glide</code>', 'spring 550/43 as <code>linear()</code>, 280 ms', 'A mark gliding between items already on screen: the current-page tint, a view transition, a sortable row making room. No overshoot; reads as about 175 ms'],
      ['<code>--uix-dur-glide-hover</code>', '90 ms', 'The hover highlight moving from row to row under the pointer, on <code>--uix-ease-out</code>; it never trails the pointer and the keyboard never moves it'],
      ['<code>--uix-ease-pop</code> / <code>--uix-dur-pop</code>', 'spring 800/42 as <code>linear()</code>, 280 ms', 'A control moving in place (a button’s press, the switch thumb, a shortcut hint growing in): a 3 % overshoot of the travel. Controls only, never data or status'],
      ['<code>--uix-ease-enter</code> / <code>--uix-ease-leave</code>', 'cubic-bezier(.25,.1,.35,1) / (0,0,.58,1)', 'Content arriving in a surface that stays (a form step); a tick drawing or erasing'],
      ['<code>--uix-dur-swap-out</code>', '130 ms', 'The old text leaving in a swap paced like an overlay (a select’s value)'],
      ['<code>--uix-arrive-blur</code>', '4 px', 'The blur arriving list rows clear from. Driven per frame in script (<code>blurIn</code>), never by CSS: Linux WebKit crashes on a CSS-animated filter. 0px turns it off'],
      ['<code>--uix-dur-menu</code>', '120 ms', 'A menu or select list growing in from .95 on <code>--uix-ease-out</code>, opened from the pointer; from the keyboard it appears at once'],
      ['<code>--uix-ease-soft</code> / <code>--uix-dur-row</code>', 'cubic-bezier(.215,.61,.355,1); 300 ms', 'animate-ui’s soft curve: a value swapping and a dim fading (<code>--uix-dur-overlay</code>, 400 ms); <code>--uix-dur-row</code> is a form step sliding in'],
      ['<code>--uix-ease-drawer</code> / <code>--uix-dur-drawer</code> / <code>--uix-dur-drawer-out</code>', 'cubic-bezier(.34,1.2,.64,1); 400 ms; 160 ms', 'A drawer sliding in (a 1 % overshoot) and out (on <code>--uix-ease-in</code>, speeding up)'],
      ['Springs for native', '<code>spring</code> in <code>@tensor_1/tokens/ts</code>', 'Glide and pop as stiffness, damping and mass, with their overshoot, duration and a <code>cubic-bezier</code> fallback (also in each token’s <code>$extensions</code>), so React Native, SwiftUI or Compose run the same spring. The overshoot rule holds there too'],
      ['<code>--uix-ease-fill</code> / <code>--uix-dur-check</code>', 'cubic-bezier(.4,0,.2,1); 120 ms', 'A checkbox filling from .7 while its tick draws, both at once: fully ticked within 120 ms'],
      ['<code>--uix-dur-draw</code>', '300 ms', 'A select’s picked-option check and a finished task’s tick drawing'],
      ['<code>--uix-dur-fade-in</code>', '100 ms', 'The opacity half of an arrival whose movement takes longer'],
      ['<code>--uix-hold-pick</code>', '250 ms', 'A select list stays open this long after a mouse pick, so its check is seen drawing'],
      ['<code>--uix-dur-icon</code>, <code>-turn</code>, <code>-draw</code>, <code>-swing</code>, <code>-spin</code>', '300, 400, 400, 400, 400 ms', 'Animated icons (opt-in): a lean, a quarter turn, a check drawing, a bell tipping, a gear turning. None runs past 400 ms'],
      ['<code>--uix-dur-fade</code>, <code>--uix-ease-fade</code>, <code>--uix-dur-disclosure</code>, <code>--uix-delay-draw</code>, <code>--uix-stagger-rows</code>', '', 'Kept for compatibility; the kit no longer uses them (the frequency rule replaced the 2.60 hover fade, the sidebar group’s height animation, the delayed checkbox tick and the row stagger)'],
      ['<code>--uix-scrim-peek</code>', 'light .5, dark .32', 'The dim behind the side peek. Lighter in dark than <code>--uix-scrim</code>, so the list beside the peek stays legible'],
      ['<code>--uix-scrim-blur</code>', '4 px', 'How far a modal or drawer blurs the page behind its scrim. The radius is constant; only the dim fades. 0px turns it off'],
      ['<code>--uix-ease-spring</code>', '', 'Kept for compatibility; new work uses <code>--uix-ease-pop</code>'],
      ['<code>--uix-ease-in</code>', '', 'Kept for compatibility. Do not use: an accelerating curve on something the user watches reads as lag.'],
    ])}`)}
    ${section('mechanics', 'Mechanics', `<ul><li><strong>Tokens only.</strong> Durations and easings come from <code>--uix-dur-*</code>, <code>--uix-delay-*</code>, <code>--uix-loop-*</code> and <code>--uix-ease-*</code>; no raw times in CSS or JS.</li><li><strong>Easing.</strong> Enter with a strong ease-out. Move on screen with ease-in-out. Exit faster than the enter (about two-thirds) and never with ease-in; the exception is the operator’s 2.60 pick from animate-ui for the drawer, which leaves speeding up (the side peek, opened far more often, leaves on ease-out). Constant motion (indeterminate progress) is linear or in-out. No overshoot on data, status or anything that travels across the screen; a small spring overshoot is allowed only on a control moving in place (<code>--uix-ease-pop</code>), and never on a daily control such as a radio, a checkbox or a menu.</li><li><strong>Properties.</strong> Animate <code>transform</code> and <code>opacity</code>. A blur moves only from script (<code>blurIn</code>), never as a CSS-animated <code>filter</code> or <code>backdrop-filter</code>: Linux WebKit crashes on it. Never <code>width</code>, <code>height</code>, <code>grid-template-*</code>, <code>top</code>/<code>left</code>, <code>margin</code>, <code>padding</code> or <code>box-shadow</code> , and never <code>transition: all</code>. A shadow steps; a meter slides on <code>transform</code>.</li><li><strong>Interruptible.</strong> Anything that can re-trigger quickly (toasts, suggestions, the bulk bar, a row highlight) uses transitions or <code>@starting-style</code>, not keyframes that restart from zero. Nothing animates on a page’s first render.</li><li><strong>Text swaps go out, then in.</strong> Two texts fading over each other cannot be read mid-swap, so when one text replaces another in place (a button’s result, a select’s value, a drop zone’s prompt) the old text fades fully out before the new one fades in. The old one leaves on the exit token, <code>--uix-dur-exit-fast</code> (<code>--uix-dur-swap-out</code> in a swap paced like an overlay); the new one waits that long (<code>transition-delay</code>) and arrives over the rest of the swap’s time, for example <code>calc(var(--uix-dur) - var(--uix-dur-exit-fast))</code>, so the swap takes no longer than a crossfade did. Icons and images may overlap their fades. A number that ticks (<code>Count</code>) changes its text at once and fades the new figure in. When the old text is already empty (a drop zone’s summary as the drag ends), the new one comes back at once.</li><li><strong>Origin.</strong> Popovers, menus and tooltips grow from their trigger (<code>transform-origin</code>), from <code>scale(.95)</code> plus opacity, never <code>scale(0)</code>. Modals stay centred.</li><li><strong>Tooltips.</strong> Open after a delay; then neighbours open instantly, with no hand-over (a delay group). Keyboard focus opens at once.</li><li><strong>Hover.</strong> Movement and reveal-on-hover sit inside <code>@media (hover: hover) and (pointer: fine)</code>; hover is never the only path to an action. Row actions stay visible on a touch screen.</li><li><strong>Instant surfaces.</strong> An overlay opened from the keyboard (a menu, a select list, a popover, a dialog, a sidebar group), and the command palette, open and close with no animation: the components mark a keyboard open <code>[data-uix-key-opened]</code> themselves (<code>markKeyOpened</code>), and <code>[data-uix-instant]</code> is the standing choice (React: <code>Modal instant</code>; <code>CommandPalette</code> sets it itself).</li><li><strong>Concurrency.</strong> At most two or three things move on a screen at once, and one salient signal per region.</li></ul>`)}
    ${section('glide', 'Springs, glides and arrivals (2.60)', `<p>UIx renders springs as CSS <code>linear()</code> curves (the browser runs them on the compositor, with no animation library), so the kit can move like a native app while staying tokens-only. The patterns below came from a study of animate-ui and were rebuilt in UIx’s own code. <a href="#try-motion" data-toc-link>Try them live below →</a></p>${table(['Pattern', 'Where', 'Motion'], [
      ['One hover mark', 'Sidebar, Menu, Select lists (<code>useHoverGlide</code>)', 'One layer under the rows, moved with <code>transform</code> and reaching rows of another size by <code>scale</code>. The pointer’s row only: it shows at once, moves over <code>--uix-dur-glide-hover</code> on <code>--uix-ease-out</code> and fades out over <code>--uix-dur-exit-fast</code>. A row the arrow keys or Tab reach paints its own background at once.'],
      ['Current-page tint slides', 'Sidebar (<code>useSlidingIndicator</code>, as Tabs)', 'A click on another page slides the tint from the old row. Keyboard and reduced motion jump.'],
      ['Rows come with the list', 'Select list, Menu, a sidebar group', 'A list’s rows arrive with it, all at once: no stagger, slide or blur (the frequency rule). A sidebar group’s rows fade in together over <code>--uix-dur-fast</code>; they carry no bullet and start under the parent’s label.'],
      ['Tooltip delay group', 'Tooltip', 'The first bubble waits 400 ms, then grows from .95 over <code>--uix-dur</code>. It lingers 300 ms after the pointer leaves, and a neighbour hovered meanwhile is simply there (<code>[data-uix-instant]</code>): no travel, no label swap.'],
      ['Grow from the trigger', 'Tooltip, Select list, Menu, Popover', 'Opacity plus scale from .95 about the anchor, on <code>--uix-ease-out</code>: 120 ms for a menu or select list, 160 ms for a tooltip. From the keyboard, at once.'],
      ['A value swaps', 'Select trigger', 'The old value rises out while the new one rises in, 6 px, over <code>--uix-dur-overlay</code>, each through a 4 px blur; never on first render. A mouse pick holds the list open <code>--uix-hold-pick</code> so the check is seen drawing.'],
      ['A check draws itself', 'Checkbox, a picked Select option, an <code>animate</code>d <code>CheckIcon</code>', 'The box fills from .7 while the stroke draws, both within <code>--uix-dur-check</code> (120 ms); unticking erases it as fast. A picked Select option draws over <code>--uix-dur-draw</code>. A radio dot grows from .6 and fades in over <code>--uix-dur-fast</code> on <code>--uix-ease-out</code>, with no overshoot.'],
      ['Drawer', 'Drawer (side end/start)', 'Floats 8 px in from the screen edges; slides in over <code>--uix-dur-drawer</code> on <code>--uix-ease-drawer</code> and leaves in <code>--uix-dur-drawer-out</code>, speeding up; the dim fades over <code>--uix-dur-overlay</code> above a constant blur of the page behind. Touch or pen: drag toward the edge to close (a third of the panel, or a fling); with unsaved changes it settles back and asks.'],
      ['Step entrance', '<code>.uix-anim-step-forward</code> / <code>-back</code> on a panel keyed by its step', 'Fades and slides 24 px from the way the person is going over <code>--uix-dur-row</code> on <code>--uix-ease-enter</code>; mirrored in RTL.'],
      ['Animated icons', 'Any icon with <code>animate</code>', 'Plays one short motion when the pointer moves onto its control. See <a href="#icons-assets">Icons</a>.'],
    ])}<p>Studied and left out on purpose: a sliding pagination pill (tens of times a day, and the numbers re-window), a tilting alert dialog (too theatrical for a delete), a long count-up spring (Count ticks once; an arrival counts up over 300 ms), a collapsed toast deck (it hides the second message), and any visible bounce on something crossing the screen.</p>`)}
    ${section('try-motion', 'Try it: the kit’s motion, live', `<p>Every other preview on this site is HTML and CSS. These demos mount the real <code>@tensor_1/react</code> components, because the 2.60 motion is driven by the components themselves: the hover highlight, the tooltip delay group, a select's value swapping, the drawer's swipe and a toast swiped away (one shared set of swipe constants), table rows that arrive, leave and re-sort (<code>DataWorkspace rowMotion</code>) a dashboard card that lifts while you move it (<code>DashboardCanvas</code>), and a workspace and cards that morph between two states (<code>useViewTransition</code>, <a href="#view-transitions" data-toc-link>below</a>). What moves here is what your app gets.</p><div class="uix-docs__live" data-motion-playground><p class="uix-docs__live-status" data-motion-playground-status role="status">Loading the live demos…</p></div><p>Turn on reduced motion in the operating system (or emulate it in DevTools): the travel, the springs and the blur drop away, and the fades stay. Reduced transparency (<code>data-transparency="reduce"</code>, or more contrast) removes only the blur: a select's value still swaps. Opened from the keyboard, Select, Menu and a sidebar group are simply there and the highlight never follows the arrow keys (the frequency rule, <a href="#frequency" data-toc-link>above</a>).</p>`)}
    ${section('view-transitions', 'Surfaces that morph: view transitions', `<p>When an occasional surface changes shape, the change can travel: a workspace grows into the window and shrinks back to its place, dashboard cards glide to where a drop put them, a list row opens into its detail. <code>useViewTransition()</code> wraps the browser's View Transitions API: it takes a picture before the change and one after it, and morphs the parts you name from the first to the second. The box glides on <code>--uix-ease-glide</code> over <code>--uix-dur-glide</code> (280 ms, no overshoot) and the two pictures swap in <code>--uix-dur</code> (160 ms). The pictures never scale: each keeps its own size in the box's corner and the box clips them, so a row opens like a container rather than a zoomed screenshot. The rest of the page takes no picture and changes at once. <a href="#try-motion" data-toc-link>Try Maximize and a card drop live above →</a></p>${codeBlock(`import { useViewTransition } from "@tensor_1/react";

const morph = useViewTransition();

// in the click handler, instead of setting state directly
const open = (id: string) =>
  morph(() => setOpenId(id), {
    // before the change the row, after it the detail panel: one key, one morph
    parts: () => [["record", detailRef.current ?? rowRefs.current.get(id)]],
  });`, 'tsx')}${table(['Rule', 'What the hook does'], [
      ['Occasional surfaces only', 'Maximize in <code>DataWorkspace</code>, a pointer drop in <code>DashboardCanvas</code>, a list-to-detail step in a touch-first flow (a record opened now and then). Never the work queue a person runs through all day: a queue row opening its Peek, a tab, anything used a hundred times a day stays instant.'],
      ['The keyboard is instant', 'A change that follows a key press (<code>keyboardInitiated()</code>, the rule behind <code>[data-uix-key-opened]</code>) just runs. So does Escape restoring a maximized workspace.'],
      ['Reduced motion is instant', 'The OS setting or <code>&lt;html data-motion="reduce"&gt;</code>: the update runs with no transition, and one already running ends at once.'],
      ['No support, no transition', 'A browser without <code>document.startViewTransition</code> gets the update at once. The result says which happened (<code>animated</code>).'],
      ['Repeats never queue', 'A second start ends the running one where it is and starts from the current state. The held picture lets the pointer through, so a click elsewhere on the page lands mid-morph; the morphing part itself is drawn from the picture and takes clicks again once it settles.'],
      ['Scoped where it can be', 'With <code>scope</code>, an engine with element-scoped transitions (Chromium 147+) runs it on that element and leaves the rest of the page live; others run it on the document. Leave <code>scope</code> out for a surface that leaves its box, like a maximized workspace.'],
      ['The new state in the same commit', 'The morph shows what the update renders. A product that saves a drop first and passes the new <code>items</code> back later gets no morph, only the old jump: pass them back in the same handler (and roll back if the save fails).'],
      ['Names are borrowed', 'Only the parts get a <code>view-transition-name</code> (and the class <code>uix-morph</code>), for one transition; the hook gives back whatever was there. The update runs in <code>flushSync</code>, so React commits it while the old picture is held.'],
    ])}${compare('Morph a surface people open now and then, from the pointer, in under 300 ms.', 'Morph the ticket queue into the Peek, a tab switch or a keyboard step, or animate filter on the pictures.')}`)}
    ${section('continuity', 'Never make a change invisible', `<ul><li><strong>Keep previous data while refetching.</strong> A filter, sort, page or saved-view change keeps the rows, dims them, shows an indeterminate bar and sets <code>aria-busy</code>. A skeleton is for first load only.</li><li><strong>An in-place update carries three cues:</strong> a signal (the highlight), the location (on the row or field that changed) and the description (the new text, and where useful who changed it).</li><li><strong>Never re-sort under the pointer.</strong> A live re-sort waits, or animates and says so.</li><li><strong>Items leave visibly.</strong> A handled row fades and collapses before the list closes the gap; neighbours glide, they do not jump.</li></ul>`)}
    ${section('optimism', 'Optimism, honesty and recovery', `<ul><li><strong>Optimistic</strong> only for reversible, high-success, personal actions: star, pin, reaction, mark read, density, reordering your own saved views. On failure, roll back visibly and say what was restored.</li><li><strong>Pessimistic</strong> (Button <code>loading</code>, then confirm) for anything the server can refuse or an auditor reads: state transitions, assignment, approvals, priority changes, deletes. A pill that flips and flips back teaches people the UI lies.</li><li>Every mutation confirms its outcome, and every failure offers a way to recover.</li></ul>`)}
    ${section('state-changes', 'Which motion for which state change', `${table(['State change', 'UIx primitive', 'Motion'], [
      ['Press', '<code>.uix-btn:active</code>', 'scale .97, ≤ 120 ms'],
      ['Mutation pending', '<code>Button loading</code>; <code>useDelayedPending</code>', 'spinner after 300 ms, held at least 500 ms'],
      ['Mutation succeeded or failed in place', '<code>Button result</code>; <code>SaveStatus</code>', 'label out, then result in (text never over text), held 1.5 s, <code>aria-live</code>'],
      ['Outcome out of view, or undoable', '<code>Toast</code> with an action', 'enter from the edge, exit faster, pause on hover/focus/hidden tab; an undo window shows a countdown that stops with it (the seconds, under reduced motion); swipe sideways to dismiss'],
      ['Region refetching', '<code>BusyRegion</code>, <code>TableWrap refreshing</code>', 'dim plus a top indeterminate bar, <code>aria-busy</code>'],
      ['Value or row changed (live update, after a transition)', `<code>ChangeHighlight</code>; <code>.uix-arrival</code> for a landing target`, 'tint fades over 1–1.5 s; a steady outline under reduced motion'],
      ['Item inserted, removed or reordered', '<code>MotionList</code>: enter, exit-collapse, FLIP', 'opacity plus ≤ 8 px travel; collapse on transform'],
      ['Counter or badge changed', '<code>Count</code>', 'one tick on change, never a loop; no tweened numbers in dense tables'],
      ['Disclosure, tab change', '<code>CollapsibleSection</code> expand, <code>useSlidingIndicator</code> (Tabs, Segmented, Sidebar)', '≤ 200 ms'],
      ['Drag', '<code>[data-uix-drag]</code> lift, drop target, <code>.uix-drop-line</code>, settle', 'lift shadow on grab, settle ≤ 200 ms, keyboard alternative'],
      ['Copy', '<code>CopyButton</code>', 'icon → check for 1.5 s, <code>aria-live</code>'],
      ['A peak in a rare journey (request submitted)', '<code>SuccessState</code>', 'one success mark, then “what happens next”'],
    ])}<p>Every primitive in this table ships today. See them side by side, with a pretend server to drive them, in <a href="#examples-motion">Examples → State feedback</a>.</p>`)}
    ${section('feedback-events', 'Feedback events and haptics (experimental)', `${callout('Experimental', 'A prototype from the phone OS study (Tier 3, item 14). The names, the kinds and the patterns may change or go away without a major version. Haptics only reach Android: iPhone browsers have no <code>navigator.vibrate</code>, and TENSOR runs on desktops.', 'warning')}<p>Phones pair a commit moment with a named kind of feedback: a success, a warning, an error, a selection, a limit. UIx names those moments too. <code>feedback(kind)</code> sends a <code>uix-feedback</code> DOM event that bubbles to <code>document</code>, with <code>detail.kind</code>, so a product can log the moment or play its own sound or haptic. The kit sends it only where the moment is already seen or announced. A vibration is never the only signal.</p>${table(['Moment', 'Kind', 'What the person already sees or hears'], [
      ['A <code>Button result</code> shows', '<code>success</code> / <code>error</code>', 'The label crossfades to a check and “Done”, or to an alert mark and “Failed”, announced politely'],
      ['A toast is swiped away', '<code>selection</code>', 'The toast flies out the way it was thrown (under reduced motion it fades where it was let go)'],
      ['A rich-text field goes over <code>maxLength</code>', '<code>limit</code>', 'The counter turns red and the field becomes invalid. It fires once, when the person’s own typing crosses the limit: not on every key after that, and not when the product loads a long draft'],
    ])}${codeBlock(`import { feedback, hapticsSupported } from '@tensor_1/react';

// the product's own setting, shown only where it can work, off by default
if (hapticsSupported() && settings.haptics) document.documentElement.dataset.haptics = 'on';

// listen to every moment the kit reports
document.addEventListener('uix-feedback', (event) => log(event.detail.kind));

// report one of your own, where it is already seen or announced
feedback('warning', fieldRef.current);`, 'tsx')}<ul><li><strong>Off by default.</strong> A vibration plays only with <code>&lt;html data-haptics="on"&gt;</code>, which the product sets from a setting the person turned on. It plays on a touch screen with <code>navigator.vibrate</code>, once the page is visible and the person has tapped it. Desktop Chromium has the method too, with no motor behind it, so <code>hapticsSupported()</code> also asks for a coarse primary pointer.</li><li><strong>Short patterns.</strong> <code>selection</code> 10 ms, <code>success</code> 14 ms, <code>warning</code> 22 ms, <code>limit</code> 28 ms (one firmer bump, like reaching a stop), <code>error</code> two 14 ms pulses 70 ms apart. They are taps, never a buzz.</li><li><strong>A native wrapper can take over.</strong> A listener that calls <code>preventDefault()</code> stops the vibration fallback, so an Android shell can play the platform haptic instead.</li><li><strong>Reduced motion keeps them.</strong> Reduced motion is about movement on screen. Haptics have their own opt-in, and phones keep the two settings apart.</li><li><strong>Everywhere else it is a no-op.</strong> iPhone, desktop browsers and the server never vibrate. The event still goes out.</li></ul>`)}
    ${section('modal-origin', 'Experimental: a modal that grows from its trigger', `<p><strong>Experimental, opt-in, and not a decision.</strong> Modals stay centred and rise in calmly; that is the default and stays so. This prototype, from the phone OS motion study (iOS sheets zoom out of the button that summoned them; ColorOS starts from the tap point), is here so it can be compared against today’s rise. It may change or go away.</p><p><code>&lt;Modal origin="trigger"&gt;</code> grows the dialog out of the control a pointer pressed to open it: from <code>scale(.92)</code> plus opacity, about the trigger’s centre (<code>transform-origin</code>), toward the same centred place, on the rise’s own <code>--uix-dur-slow</code> and ease-out with no overshoot. On close it returns toward the trigger while that is still on screen; a trigger that has gone (a menu item whose menu closed) grows the dialog from the tap point and leaves with today’s exit. A keyboard open and <code>instant</code> stay instant, a dialog opened with no recent press (after a fetch, from a timer) opens centred, and reduced motion fades only. In plain HTML, set <code>data-uix-origin="trigger"</code> on the <code>dialog</code> with <code>--uix-dialog-from-x</code> and <code>--uix-dialog-from-y</code> as the trigger’s centre in viewport pixels. Compare the two in <a href="#try-motion" data-toc-link>Try it</a> above.</p>`)}
    ${section('touch-press', 'Experiment: a deeper press under a finger', `<p><strong>Not adopted; a draft for the operator to decide on.</strong> Apple keeps motion fuller under direct touch and quieter on a trackpad, and iOS stretches a switch’s knob while it is held. Under <code>@media (pointer: coarse)</code> only, UIx tries the same: a Button presses to <code>scale(.96)</code> instead of .97, going in over <code>--uix-dur-exit-fast</code> and springing back on <code>--uix-ease-pop</code> over <code>--uix-dur-pop</code>; a Switch’s thumb stretches 1.18× into the track while held (its outer edge stays put) and springs to rest on release. A mouse, a trackpad and a pen keep today’s .97 and a still thumb, so a desktop app such as TENSOR does not change. Under reduced motion (the OS setting or <code>data-motion="reduce"</code>) the experiment is off and the press is today’s; the colour change stays. It is transform only. On a phone or tablet, press and hold the controls below.</p>${demo(`<div class="uix-cluster"><button class="uix-btn uix-btn--primary" type="button">Save</button><button class="uix-btn uix-btn--secondary" type="button">Cancel</button><label class="uix-switch"><input type="checkbox" role="switch"><span class="uix-switch__track"></span>Notifications</label></div>`, `<button class="uix-btn uix-btn--primary" type="button">Save</button>
<label class="uix-switch"><input type="checkbox" role="switch"><span class="uix-switch__track"></span>Notifications</label>`)}`)}
    ${section('reduced-motion', 'Reduced motion removes movement, not feedback', `<p>Under <code>prefers-reduced-motion: reduce</code>, UIx’s motion layer drops transform, translate, scale and layout glide from every transition and keeps opacity and colour fades, so a popover still fades in but no longer travels. Looping “still working” indicators — Spinner, Button loading, skeleton, indeterminate progress, SaveStatus, a running flow node, Heartbeat — slow to a gentle opacity pulse instead of freezing, so the status survives. Focus rings appear instantly, and motion is never the only signal: a change also changes text or an icon.</p><p>Motion that JavaScript drives (a swipe that follows the pointer, a scripted scroll, a pan or zoom) reads the same preference with <code>useReducedMotion()</code> and lands on the end state.</p>${codeBlock(`import { useReducedMotion } from "@tensor_1/react";

const reduce = useReducedMotion();
graph.fitView({ animate: !reduce });`, 'tsx')}${compare('Fade the change in place, keep a loading indicator visibly alive, and land on the final state.', 'Freeze a spinner, hide a change behind movement, or keep sliding a panel when the user asked for less motion.')}`)}
    ${section('scroll-edges', 'Scroll edges', `<p>Content that scrolls under a fixed edge dissolves into it, and a pinned header firms up once rows pass beneath it: iOS 26/27's scroll-edge effect and One UI 8.5's soft list edges, rebuilt with no blur. Each edge runs on a scroll timeline (<code>animation-timeline: scroll()</code>), so it follows the scroll position, not a clock, and costs a GPU-less VDI desktop nothing it cannot afford.</p>${table(['Edge', 'Where', 'What you see'], [
      ['Soft', 'Drawer, Modal and Peek bodies; the Select, Combobox and command-palette lists; the sidebar; any <code>.uix-scroll-edge</code>', 'A 16 px fade (<code>--uix-scroll-edge-size</code>) on the side where content continues. At the top of the list there is no top fade; at the end there is no bottom fade; a list that fits has none.'],
      ['Hard', 'The table wrap; any sticky header with <code>.uix-scroll-edge-head</code> (its scroller gets <code>.uix-scroll-edge--hard</code>)', 'No top fade. Over the first 16 px of scroll the header’s hairline turns into the stronger border and a 4 px shade appears beneath it. The table keeps its hard bottom edge: dense rows stay crisp.'],
    ])}<ul><li><strong>No blur, no animated shadow.</strong> The fade is a <code>mask-image</code> gradient whose two stops are registered lengths; the divider is a pseudo-element whose opacity moves. The mask is a single gradient over the scroller’s box.</li><li><strong>Nothing hides.</strong> Headers, toolbars and footers stay where they are. The edge only says “more content this way”.</li><li><strong>Keyboard.</strong> Each scroller sets <code>scroll-padding-block</code> to its fade, and Select and Combobox honour it, so a row reached with the arrow keys stops beside the fade, not inside it. A table row stops below the 44 px header. A scroller with keyboard focus shows no fade.</li><li><strong>Static where it should be.</strong> Under reduced motion (the OS setting or <code>data-motion="reduce"</code>), in an engine without scroll timelines (Firefox before 159) and in forced colours, every edge stays a plain edge. More contrast keeps the hard divider and drops the soft fade.</li><li><strong>Only on a scroller with no border or shadow of its own.</strong> A mask fades everything in its box, a border or a shadow included. So the menu, the app shell’s sidebar column and the table wrap keep a plain edge (the table keeps its header divider). Put <code>.uix-scroll-edge</code> on an inner scroller inside the bordered box, as the docs specimen does.</li></ul>${demo(`<div class="uix-docs__scroll-edges">
  <div class="uix-table-wrap uix-table-wrap--scroll" style="--uix-table-max-height: 15rem" tabindex="0" aria-label="Open incidents">
    <table class="uix-table uix-table--compact"><thead><tr><th scope="col">ID</th><th scope="col">Title</th><th scope="col">State</th></tr></thead><tbody>${Array.from({ length: 14 }, (_, i) => `<tr><td>INC-${2040 + i}</td><td>${['Disk pressure on db-03', 'Login latency above SLO', 'Certificate renewal due', 'Queue backlog on billing'][i % 4]}</td><td>Open</td></tr>`).join('')}</tbody></table>
  </div>
  <div class="uix-docs__scroll-edge-frame"><div class="uix-scroll-edge uix-docs__scroll-edge-list" tabindex="0" aria-label="Recent notes">${Array.from({ length: 12 }, (_, i) => `<p>Note ${i + 1}: the on-call engineer checked the dashboards.</p>`).join('')}</div></div>
</div>`, `<!-- the kit's scrollers have it already: a table wrap, a drawer body, a select list -->
<div class="uix-table-wrap uix-table-wrap--scroll">…</div>

<!-- your own scroller: the edge goes on the inner scroller, the border on its frame -->
<div class="my-frame" style="border: 1px solid var(--uix-border)">
  <div class="uix-scroll-edge" style="overflow-y: auto; max-height: 15rem">…</div>
</div>

<!-- your own scroller with a sticky header: a hard top edge -->
<div class="uix-scroll-edge uix-scroll-edge--hard" style="overflow-y: auto">
  <div class="uix-scroll-edge-head" style="position: sticky; top: 0">Assigned to me</div>
  …
</div>`)}<p>Scroll either one: the shade under the table header and the fades arrive with the first pixels. <code>tests/a11y/scroll-edge.spec.mjs</code> checks the edges in Chromium, Firefox and WebKit, and that they are static under reduced motion.</p>`)}
    ${section('gate', 'How the contract is enforced', `<p><code>npm run test:contract</code> runs <code>check-motion.mjs</code> over every UIx stylesheet and the React source. It fails on a raw time value, <code>transition: all</code>, an ease-in curve, an animated layout property, an infinite or moving animation with no <code>prefers-reduced-motion</code> rule for its selector, a <code>:hover</code> that moves or reveals outside <code>@media (hover: hover) and (pointer: fine)</code>, any infinite animation that is not an indeterminate loading indicator (<code>loop-not-loading</code>; the loaders are its allowlist, see <a href="#rules-for-apps">Rules for apps</a>), a CSS-animated <code>filter</code> or <code>backdrop-filter</code> (<code>filter-motion</code>; a blur clears from script, <code>blurIn</code>), and an overshooting curve on anything but geometry (<code>overshoot-effect</code>). Only <code>transform</code>, <code>translate</code>, <code>scale</code>, <code>rotate</code> and <code>clip-path</code> may take <code>--uix-ease-pop</code>, <code>-tooltip</code>, <code>-bounce</code>, <code>-drawer</code> or <code>-spring</code>: opacity and colour clamp at their range, so an overshoot there sticks or flickers. Split the transition and give the fade <code>--uix-ease-out</code> or <code>--uix-ease-glide</code>. <code>tests/a11y/motion-policy.spec.mjs</code> checks the reduced-motion behaviour and the instant surfaces in a real browser.</p>`)}
    ${section('specimens', 'Specimens', `${demo(`<div class="uix-docs__motion-specimens">
  <div class="uix-stack uix-stack--compact"><strong>Enter, then a faster exit</strong><button class="uix-btn uix-btn--secondary uix-btn--sm" type="button" data-motion-toggle="motion-panel" aria-expanded="false" aria-controls="motion-panel">Show panel</button><div class="uix-docs__motion-panel" id="motion-panel" data-open="false"><span>Enters in 160 ms (<code>--uix-dur</code>), leaves in 110 ms (<code>--uix-dur-exit</code>).</span></div></div>
  <div class="uix-stack uix-stack--compact"><strong>Looping indicators</strong><div class="uix-cluster"><span class="uix-spinner" role="status" aria-label="Loading"></span><button class="uix-btn uix-btn--primary uix-btn--sm" type="button" data-loading aria-label="Saving" disabled>Saving</button></div><div class="uix-progress uix-progress--indeterminate" role="progressbar" aria-label="Importing"><div class="uix-progress__bar"></div></div><div class="uix-skeleton uix-skeleton--text"></div></div>
  <div class="uix-stack uix-stack--compact"><strong>A value that moves on transform</strong><div class="uix-meter" role="meter" aria-label="Capacity" aria-valuemin="0" aria-valuemax="100" aria-valuenow="35" data-motion-meter><div class="uix-meter__fill" style="--val:.35"></div></div><button class="uix-btn uix-btn--secondary uix-btn--sm" type="button" data-motion-meter-step>Change value</button></div>
  <div class="uix-stack uix-stack--compact"><strong>Hover lift (fine pointers only)</strong><a class="uix-card uix-card--interactive" href="#motion"><div class="uix-card__body">An interactive card</div></a></div>
</div>`, `<div class="uix-progress uix-progress--indeterminate"><div class="uix-progress__bar"></div></div>
<div class="uix-meter"><div class="uix-meter__fill" style="--val:.35"></div></div>`, { column: true })}<p>Turn on reduced motion in the operating system (or emulate it in DevTools): the panel fades without sliding, the loops breathe instead of turning, and the card no longer lifts. <a href="#examples-motion">Open the motion examples →</a></p>`)}`;
  },

  'icons-assets': () => `${pageHeader('Foundations', 'Icons & assets', 'UIx uses a restrained Lucide icon set plus explicit patterns for emoji, avatars, product imagery, attachments, and zoomable media.', ['Lucide SVG', '16 / 20 / 24 px', 'alternative text required'])}
    ${section('icons', 'Icons', `<p>Render Lucide glyphs as inline SVG using <code>currentColor</code>, a stroke width of 2, and round caps. Use the shared small, medium, and large icon sizes instead of drawing product-local glyphs.</p>${codeBlock(`<button class="uix-btn uix-btn--icon" type="button" aria-label="Search">
  <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor">…</svg>
</button>`, 'html')}<p><a href="#examples-icons">Browse and copy the icon inventory →</a></p>`)}
    ${section('animated-icons', 'Animated icons', `<p>An icon can answer its control (2.60): with <code>animate</code>, hovering the button, link, menu item or tab around it plays one short motion. The arrow and chevron nudge forward, plus and close turn a quarter, the gear turns one tooth, refresh turns half, the bell tips, send lifts off, download and upload move their arrow, the bin lifts its lid, copy shifts its front sheet, and the star pops. A check draws itself when it appears, for example after Copy. Every motion ends on the still icon.</p>${codeBlock(`import { DownloadIcon, CheckIcon } from "@tensor_1/react/icons";

<Button variant="secondary"><DownloadIcon animate />Export</Button>
{copied && <CheckIcon animate />}`, 'tsx')}<ul><li>Off by default. Use it on occasional actions, never on rows people pass a hundred times a day (navigation, table rows).</li><li>Hover only: keyboard focus and touch never move an icon. Reduced motion keeps every icon still and shows a check whole.</li><li>Icons without a motion of their own stay still with <code>animate</code>.</li></ul><p><a href="#motion">Hover them live on the Motion page (Try it) →</a></p>`)}
    ${section('emoji', 'Emoji and reactions', `<p>Use the curated work-appropriate set for warmth or acknowledgement, never as the only carrier of meaning and never as the status model for formal or destructive workflows.</p><p><a href="#examples-emoji">Open emoji and reaction examples →</a></p>`)}
    ${section('images', 'Images and media', `<ul><li>Write alternative text for the image’s purpose in context; use empty alt text when the image is decorative.</li><li>Keep avatar upload, empty, failure, and replacement states available without pointer-only interaction.</li><li>Open detail imagery with a real button and a focus-managed dialog; retain the source image’s description.</li><li>Use optimized product assets and reserve layout space to avoid content shift.</li></ul><p><a href="#examples-images">Open avatar, asset-card, and lightbox examples →</a></p>`)}`,

  accessibility: () => `${pageHeader('Foundations', 'Accessibility', 'UIx provides the visual and structural baseline; product code remains responsible for correct names, relationships, state, and workflow recovery.', ['WCAG 2.1 A/AA gate', 'keyboard first', 'reduced motion', 'reduced transparency', 'focus not obscured'])}
    ${section('baseline', 'The UIx baseline', `<ul><li>Visible <code>:focus-visible</code> treatment on interactive primitives.</li><li>Semantic foreground/background token pairs calibrated for contrast.</li><li>Reduced-motion overrides for non-essential transitions.</li><li>A reduced-transparency setting that removes every blur the kit draws.</li><li>Native elements and ARIA patterns for dialogs, tabs, menus, comboboxes, and trees.</li><li>Serious and critical axe findings gated in both light and dark mode.</li></ul>`)}
    ${section('product-responsibility', 'What the product must add', `<div class="uix-docs__principles"><div class="uix-docs__principle"><span class="uix-docs__principle-number">NAME</span><strong>Clear purpose</strong><p>Every icon-only control needs an accessible name; every field needs a visible label.</p></div><div class="uix-docs__principle"><span class="uix-docs__principle-number">STATE</span><strong>Announced change</strong><p>Expose selected, expanded, invalid, busy, and live-update state through semantics.</p></div><div class="uix-docs__principle"><span class="uix-docs__principle-number">PATH</span><strong>A way forward</strong><p>Empty, error, forbidden, and not-found states need a focusable next action.</p></div></div>`)}
    ${section('dragging-movements', 'Dragging without a drag (2.5.7)', renderDragAlternatives())}
    ${section('reduced-transparency', 'Reduced transparency', `<p>Blur behind a layer costs legibility: text seen through a blurred, dimmed layer has less contrast, and a moving blur is hard to read for people with low vision or vestibular and attention differences. The phone platforms each offer a way out (iOS "Reduce Transparency", One UI "Reduce transparency and blur"). UIx draws only a little blur (4 px behind a dialog or drawer, 2 px behind a progress overlay, a short blur on a select's swapping value), and it all goes under <code>&lt;html data-transparency="reduce"&gt;</code>: the <code>--uix-*-blur</code> tokens are <code>0px</code>, the progress overlay turns firmer instead, and the scrim goes from .5 to .6 black so the dialog still stands apart from a page that is now sharp behind it. Nothing else changes: rows still fade and move in, and reduced motion is a separate choice.</p><ul><li><code>data-contrast="more"</code> implies reduced transparency: a see-through layer is lower contrast by construction.</li><li>The <code>system</code> choice follows <code>prefers-reduced-transparency: reduce</code>. Only Chromium reports it (Firefox ships it off, WebKit declines), so offer the setting in the product: <code>&lt;DisplayPreferences&gt;</code> has it, and <code>displayPreferencesScript()</code> applies it before the first paint.</li><li>It is a switch, not a slider. Blur or glass of your own reads <code>useReducedTransparency()</code> or the <code>--uix-*-blur</code> tokens, which already resolve to <code>0px</code>.</li></ul><p><a href="#display-preferences">Display preferences</a> · <a href="#theming">Theming</a></p>`)}
    ${section('focus-ring', 'Always show focus ring', `<p>By default, UIx draws a 2 px <code>--uix-ring</code> outline on <code>:focus-visible</code> and hides it after a mouse click (<code>:focus:not(:focus-visible)</code>). People with low vision, cognitive load or mixed pointer/keyboard workflows often want the focus ring visible after every click too. Setting <code>&lt;html data-focus-ring="always"&gt;</code> turns on the kit's 2 px <code>--uix-ring</code> outline for every focused control in both light and dark themes, while leaving programmatic focus targets (<code>tabindex="-1"</code>, such as <code>&lt;main&gt;</code> after a route change) quiet.</p>${demo(`<div class="uix-stack"><div class="uix-cluster"><button class="uix-btn uix-btn--secondary" type="button" onclick="const r=document.documentElement;const on=r.getAttribute('data-focus-ring')==='always';if(on){r.removeAttribute('data-focus-ring');this.setAttribute('aria-pressed','false');}else{r.setAttribute('data-focus-ring','always');this.setAttribute('aria-pressed','true');}" aria-pressed="false">Toggle data-focus-ring="always"</button><button class="uix-btn uix-btn--primary" type="button">Click to test focus ring</button><input class="uix-input" type="text" placeholder="Click to focus input" aria-label="Sample input" style="max-width:14rem"></div></div>`, `<html data-focus-ring="always">\n<!-- Every focused control shows a 2px solid var(--uix-ring) outline, after a click too. -->`, { column: true })}`)}
    ${section('keyboard', 'Keyboard behavior', `<table class="uix-docs__token-table"><thead><tr><th>Pattern</th><th>Expected behavior</th></tr></thead><tbody><tr><td>Global</td><td>Tab and Shift+Tab follow visual order; focus is never trapped accidentally.</td></tr><tr><td>Dialog / drawer</td><td>Focus enters the overlay, remains contained, closes on Escape, then returns to the trigger.</td></tr><tr><td>Tabs</td><td>Arrow keys move between tabs; the selected tab owns the active panel.</td></tr><tr><td>Menu / listbox</td><td>Arrow keys move active choice; Enter or Space commits; Escape dismisses.</td></tr><tr><td>Dense table</td><td>High-frequency actions remain keyboard-reachable without turning every cell into a tab stop.</td></tr></tbody></table>`)}
    ${section('focus-not-obscured', 'Focus not hidden by sticky layers', `<p>WCAG 2.2 SC 2.4.11 (Focus Not Obscured, AA; in EN 301 549 V4.1.1) fails a focused control that a sticky header, a bulk bar, a toast or the task tray covers entirely (failure F110). UIx follows technique C43: each layer that stays over scrolling content keeps its height in a custom property, and the scrollers under it take that height as <code>scroll-padding</code>, so the browser stops a focused element clear of it. Nothing moves until focus does.</p><table class="uix-docs__token-table"><thead><tr><th>Layer</th><th>What keeps focus clear of it</th></tr></thead><tbody><tr><td>Table header</td><td><code>.uix-table-wrap</code> pads its top by the header (<code>--uix-table-head-h</code>, 44 px); React's <code>TableWrap</code> measures the real header into <code>--uix-sticky-head</code>.</td></tr><tr><td>Toaster, TaskTray</td><td>They register as fixed layers: <code>--uix-sticky-bottom</code> (or <code>--uix-sticky-top</code> for a toaster at the top) on <code>&lt;html&gt;</code>, kept current with a ResizeObserver, read by the page, the viewport shell's main and a maximized DataWorkspace. An empty stack is 0 px.</td></tr><tr><td>The end of a page</td><td><code>scroll-padding</code> adds no scroll range, so the last controls of a page could not scroll clear of a toast. While a bottom layer is up the registry sets <code>data-uix-sticky-bottom</code> on <code>&lt;html&gt;</code>, and the page, the viewport shell's main and a maximized DataWorkspace end with room as tall as its reach. Without a layer there is no extra room.</td></tr><tr><td>A scroller under a layer</td><td>CSS cannot help when the page cannot scroll any further (a 640 px table at the window's bottom, a toast over its last rows). A keyboard focus that lands under a layer is moved clear in code a frame later, by the nearest scroller that can move.</td></tr><tr><td>Windowed rows</td><td><code>useVirtualRows().scrollToIndex(index)</code> stops the row inside the scroller's padding and clear of the fixed layers over it; DataWorkspace uses it for ↑ / ↓ / Home / End, and while a layer shows its windowed body ends with room as tall as the layer's reach, so the last row can scroll clear too.</td></tr><tr><td>Top bar, bulk bar, toolbar</td><td>AppShell's top bar is a row of its own and the DataWorkspace toolbar and bulk bar are in flow: none covers scrolling content, so none registers.</td></tr></tbody></table><p>A product's own fixed header or floating bar registers the same way: <code>useStickyLayer(ref, { edge: 'top' })</code>, or <code>registerStickyLayer(element, 'bottom')</code> outside React. A scroller of the product's own takes the offsets with <code>scroll-padding-block: var(--uix-sticky-top, 0) var(--uix-sticky-bottom, 0)</code>, and room at its end under <code>:root[data-uix-sticky-bottom]</code> (a <code>::after</code> with <code>block-size: var(--uix-sticky-bottom)</code>). The kit checks it by tabbing through a long DataWorkspace with all four layers up, in Chromium, Firefox and WebKit (<code>tests/a11y/sticky-focus.spec.mjs</code>).</p>`)}
    ${section('at-status', 'Screen-reader status', renderAtStatus())}
    ${section('test-lanes', 'User settings the kit is tested under', `<p>The axe gate reads the page as built. People change the page: a Windows contrast theme repaints it, a reading setting spaces the text, a larger default font size grows it, and a voice command looks for the words on screen. Each has a lane of its own in the kit's Playwright suite (<code>playwright.config.mjs</code>, Chromium), run on every pull request.</p><table class="uix-docs__token-table"><thead><tr><th>Lane</th><th>What it sets</th><th>What fails it</th></tr></thead><tbody><tr><td><code>forced-colors</code></td><td>A contrast theme, dark (High Contrast Black, Night sky) and light (Desert): <code>forced-colors: active</code>.</td><td>A control on any explorer page that takes keyboard focus and draws no outline (a box-shadow ring is dropped in this mode). A chosen, current, pressed or checked state whose pixels change with colours on and not with forced colours. The TaskTray ring no longer showing progress; a scroll edge that fades content.</td></tr><tr><td><code>text-spacing</code></td><td>WCAG 1.4.12 on every element: line height 1.5, letter spacing .12em, word spacing .16em, 2em after a paragraph.</td><td>Text in a key component that the setting clips, pushes out of its box, or draws over other text. Text already cut at the defaults (a deliberate one-line truncation) does not count.</td></tr><tr><td><code>font-20</code>, <code>font-24</code></td><td>The browser’s default font size at 20 and 24 px (where Windows text scaling and a browser’s “font size” setting arrive).</td><td>The same three, plus a root that does not follow the setting or text that keeps its size: type is in <code>rem</code> and the kit never sets a root size in px.</td></tr><tr><td>Label in name</td><td>Every explorer page and React harness (light project).</td><td>A control named with <code>aria-label</code> or <code>aria-labelledby</code> whose name leaves out the words it shows (WCAG 2.5.3). Secondary text belongs in <code>aria-describedby</code>; decoration such as avatar initials is <code>aria-hidden</code>.</td></tr></tbody></table><p>A scheduling chip that shows “09:00 Backup check” is named “09:00 Backup check, Scheduled, …”: the shown words are the <code>{title}</code> in the name, so a translated label keeps its word order. A <code>renderEntry</code> or <code>renderItem</code> that returns a string is named by that string; one that returns markup keeps the title, and its words are then yours to put in <code>accessibleName</code>.</p>`)}
    ${section('review', 'Before shipping', `${compare('Test the real journey with a keyboard, zoom, both themes, and at least the required screen-reader matrix.', 'Assume that using a UIx class automatically makes the surrounding workflow accessible.')}`)}`,

  'writing-translation': () => `${pageHeader('Foundations', 'Writing and translation', 'Every word the kit draws itself (close buttons, counts, announcements, empty states) is translated once, for a whole subtree, with UixLabelsProvider. Words about your domain stay props.', ['UixLabelsProvider', 'CLDR plural forms', '6 language packs'])}
    ${section('override', 'Override kit words', `<p>Put one <code>UixLabelsProvider</code> near the root. Each namespace (<code>modal</code>, <code>dataWorkspace</code>, <code>select</code>, …) overrides that component's English defaults below it; nested providers merge per namespace, and a <code>labels</code> prop on one instance still wins.</p>${codeBlock("<UixLabelsProvider labels={{ locale: 'de', modal: { close: 'Dialog schließen' } }}>\n  <App />\n</UixLabelsProvider>", 'tsx')}<p><code>locale</code> is not a word: it is the BCP 47 tag the labels are written in. Plural forms are picked in it, and the date fields format in it unless <code>dateFormat.locale</code> says otherwise. Server-renderable components (<code>Pagination</code>, <code>BulkBar</code>) cannot read the provider: pass them <code>labels</code> from <code>useUixLabels()</code> in a client parent.</p><p>Placeholders such as <code>{count}</code>, <code>{label}</code> or <code>{date}</code> are filled by the kit. Keep them exactly as they are and move them wherever the sentence needs them.</p>`)}
    ${section('plurals', 'Counts and plural forms', `<p>A label that carries a count accepts three shapes. A string is one wording for every count. Plural forms <code>{ one, few, other }</code> are picked with <code>Intl.PluralRules(locale)</code>. A function <code>(n) =&gt; string</code> suits an app whose i18n library (react-intl, Lingui, i18next) already picks the form.</p>${codeBlock("dataWorkspace: {\n  groupCount: { one: '{count} red', few: '{count} reda', other: '{count} redova' },\n}", 'tsx')}<table class="uix-docs__token-table"><thead><tr><th>Locale</th><th>CLDR categories</th><th>Examples</th></tr></thead><tbody><tr><td><code>en</code>, <code>de</code></td><td><code>one</code>, <code>other</code></td><td>1 → one; 0, 2, 5, 21 → other</td></tr><tr><td><code>bs</code>, <code>hr</code>, <code>sr-Latn</code>, <code>sr-Cyrl</code></td><td><code>one</code>, <code>few</code>, <code>other</code></td><td>1, 21, 101 → one (1 red); 2–4, 22–24 → few (2 reda); 0, 5–20, 25 → other (5 redova)</td></tr></tbody></table><p>A one/many pair cannot say this: "21 redova" and "2 redova" are wrong. Older pairs (<code>resultsOne</code> / <code>resultsMany</code>, <code>groupCountOne</code> / <code>groupCount</code>, <code>reportsOne</code> / <code>reportsMany</code>, …) keep working exactly as before (1 takes the one-string). Put the forms on the <code>…Many</code> key and the <code>…One</code> key is no longer read. <code>countLabel(label, n, locale)</code> and <code>usePluralLabel()</code> give the same choice to product code. Never write <code>n === 1 ? 'item' : 'items'</code>.</p>`)}
    ${section('packs', 'Language packs', `<p>Each pack is a complete <code>UixLabelPack</code>: every namespace, every key and its <code>locale</code>. Each sits in its own entry, so an app bundles only the languages it imports.</p>${codeBlock("import { bs } from '@tensor_1/react/locales/bs';\n\n<UixLabelsProvider labels={bs}>…</UixLabelsProvider>\n// a product's own words on top of a pack\n<UixLabelsProvider labels={{ ...bs, auditLog: { ...bs.auditLog, forbiddenDetail: '…' } }}>", 'tsx')}<table class="uix-docs__token-table"><thead><tr><th>Entry</th><th>Language</th><th>Status</th></tr></thead><tbody><tr><td><code>locales/en</code></td><td>English, the kit's defaults (and English for the file kit, whose defaults are German)</td><td>Source</td></tr><tr><td><code>locales/de</code></td><td>German, impersonal; buttons in the infinitive</td><td>Machine-drafted, needs review</td></tr><tr><td><code>locales/bs</code></td><td>Bosnian, ijekavian</td><td>Machine-drafted, needs native review</td></tr><tr><td><code>locales/hr</code></td><td>Croatian, ijekavian</td><td>Machine-drafted, needs native review</td></tr><tr><td><code>locales/sr-Latn</code></td><td>Serbian, Latin script, ekavian</td><td>Machine-drafted, needs native review</td></tr><tr><td><code>locales/sr-Cyrl</code></td><td>Serbian, Cyrillic script: generated from sr-Latn</td><td>Machine-drafted, needs native review</td></tr></tbody></table>${callout('Machine-drafted, not yet reviewed', 'An AI model drafted every pack except English on 2026-11-20. Have a native speaker review a pack before you rely on it in production. In bs, hr and sr, buttons use the singular imperative (Sačuvaj, Spremi) and sentences addressed to the user use the formal plural (Unesite …). The address form is a product-voice decision: change it per product if your voice is different.', 'warning')}<p>Bosnian, Croatian and Serbian are separate catalogues, not one "BCS" pack: vocabulary differs (sedmica / tjedan, sačuvaj / spremi, historija / povijest / istorija). Name the script for Serbian. A bare <code>sr</code> means Cyrillic to <code>Intl</code>, which is the wrong default in Bosnia and Herzegovina. <code>sr-Cyrl</code> is generated by <code>packages/react/scripts/sr-cyrl.mjs</code>, which handles the dž/lj/nj exceptions (<em>nadživeti</em> → надживети, <em>injekcija</em> → инјекција). Edit sr-Latn and regenerate; a test fails when the two differ.</p>`)}
    ${section('testing', 'Test a translation', `<ul><li><strong>Counts:</strong> check every count label with 1, 2, 5, 11, 21, 22, 25 and 101. 11 is <code>other</code>, 21 is <code>one</code> and 22 is <code>few</code> in bs, hr and sr.</li><li><strong>Pseudo-locale:</strong> before real translations arrive, run the app with a pack that pads and accents every string (FormatJS <code>en-XA</code> / <code>xx-LS</code>, Lingui <code>pseudoLocale</code>). Clipped buttons, fixed widths and hard-coded English stand out at once. Build it from the <code>en</code> pack by mapping every string. The kit runs the same check on its own components: see <a href="#localisation-checks">Localisation checks</a>.</li><li><strong>German length:</strong> German compounds do not wrap. Check buttons, tabs and table headers with the <code>de</code> pack, never by eye.</li><li><strong>Diacritics:</strong> č ć đ š ž and Serbian Cyrillic must survive end to end: fonts, search, sort and exports.</li><li><strong>A new kit word</strong> goes into the component's labels interface, its English default, the <code>en</code> pack and every other pack. <code>locales.test.mjs</code> fails while any pack misses it.</li></ul>`)}`,
  'localisation-checks': () => {
    const table = (head, rows) => `<table class="uix-docs__token-table uix-docs__token-table--prose"><thead><tr>${head.map((h) => `<th>${h}</th>`).join('')}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
    return `${pageHeader('Foundations', 'Localisation checks', 'Translated words are longer, some languages read right to left, and Serbian Cyrillic italics need their own letter shapes. The kit checks all three before real translations arrive.', ['pseudo-locale lane', 'logical-properties gate', 'Serbian italic check'])}
    ${section('expansion', 'Words get longer', `<p>Text grows in translation, and short text grows most: IBM's figures, via the W3C, put strings of up to 10 characters at 200–300 % of the English length, falling to about 130 % above 70 characters. German runs about 30 % longer overall, and its compounds (<em>Eingabeverarbeitungsfunktionen</em>) do not wrap at all without a hyphenation dictionary.</p><ul><li>No fixed width on a button, tab, segmented option, badge, menu item or column header. Let it grow and let its row wrap.</li><li>A title wraps rather than overflows: <code>overflow-wrap: anywhere</code> on page header, card and step titles, which breaks only a word too long for its line. The page header title also takes <code>hyphens: auto</code>, so with a correct <code>lang</code> the browser hyphenates where it has a dictionary.</li><li>Text is cut only with an affordance: an ellipsis (<code>textWrap: 'truncate'</code>) or a line clamp, never a hard clip.</li><li>Never <code>word-break: break-all</code> on a label.</li></ul>`)}
    ${section('pseudo-locale', 'The pseudo-locale lane', `<p><code>tests/a11y/pseudo-locale.spec.mjs</code> runs in the a11y job. At test time it turns every kit default label (every <code>UixLabels</code> namespace) into a pseudo-locale and renders 14 key components through <code>UixLabelsProvider</code>, each at the width a product gives it: page header, buttons, tabs, segmented control, DataWorkspace with its bulk bar, pagination, search bar, alert, empty state, chips, steps, breadcrumbs, card and select. The product's own words in the harness go through the same transform, with a German compound wherever a product puts a title, a tab or a button.</p>${table(['Locale', 'What it does', 'In CI'], [
      ['<code>en-XA</code>', 'Every letter accented, about 35 % longer, bracketed: <em>Clear filters</em> → <em>[Çļéàŕ ƒíļţéŕš ·ŵàɱƀü]</em>. Placeholders such as <code>{count}</code> are kept; label functions are wrapped.', 'Fails on a box past its case, clipped text with no ellipsis or clamp, text spilling out of its block, a horizontal page scroll, or an English default left on screen (a component that ignores its labels).'],
      ['<code>en</code>', 'The English control.', 'Same geometry checks.'],
      ['<code>en-XB</code>', 'The English wrapped in a right-to-left override, in a <code>dir="rtl"</code> page.', 'Reports only (RTL is not a market yet). Screenshots and the geometry are in the a11y report.'],
    ])}<p>The lane's first run found two layouts that broke on a long word, in English too: a card title pushed its header action out of the card, and a horizontal step title painted over the next step. Both titles now wrap.</p><p>To look at it yourself, build the harness and open it with a locale:</p>${codeBlock('node tests/pseudo-locale/build.mjs\nnpx serve -l 4391 .\n# http://localhost:4391/tests/pseudo-locale/harness.html?locale=en-XA   (or en-XB, en)', 'bash')}<p>A new component goes in as one more <code>&lt;Case&gt;</code> in <code>tests/pseudo-locale/harness.tsx</code> and its name in the spec's <code>CASES</code>. A product can run the same check on its own screens: copy <code>tests/pseudo-locale/pseudo.mjs</code> (no dependencies) and pass <code>pseudoLabels(en, accent)</code> to its provider in a test build.</p>`)}
    ${section('logical-properties', 'Logical properties', `<p>A stylesheet that says <code>margin-left</code> keeps that margin on the left in a right-to-left page, so the page mirrors and that box does not. The logical twin follows the writing direction and is identical in a left-to-right page. <code>packages/tokens/scripts/check-logical.mjs</code> runs in <code>npm run test:contract</code> and fails on any new physical-direction declaration in <code>packages/tokens/styles</code>.</p>${table(['Physical', 'Logical twin'], [
      ['<code>left</code> / <code>right</code>', '<code>inset-inline-start</code> / <code>inset-inline-end</code>'],
      ['<code>margin-left</code>, <code>padding-right</code>, <code>scroll-margin-left</code> …', '<code>margin-inline-start</code>, <code>padding-inline-end</code>, <code>scroll-margin-inline-start</code> …'],
      ['<code>border-left</code> (and <code>-width</code>, <code>-style</code>, <code>-color</code>)', '<code>border-inline-start</code> …'],
      ['<code>border-top-left-radius</code> …', '<code>border-start-start-radius</code> …'],
      ['<code>text-align: left</code>, <code>float: right</code>, <code>clear: left</code>', '<code>text-align: start</code>, <code>float: inline-end</code>, <code>clear: inline-start</code>'],
    ])}<p>The physical declarations the kit already had are a baseline, <code>packages/tokens/tests/logical-properties.baseline.json</code>, counted per stylesheet and property. A count may never rise. When a change converts one, the gate fails until the baseline is lowered in the same change, so the count cannot creep back: run <code>node packages/tokens/scripts/check-logical.mjs --update</code>, which only ever lowers it. The gate arrived at 335 and the first sweep took it to 283.</p><p>A box that must not mirror (a <code>left: 50%</code> centred with <code>translateX(-50%)</code>, a time axis that runs left to right in every language) keeps its physical property with a comment right before it: <code>/* logical-allow: &lt;reason&gt; */</code>. The reason prints on every run.</p>`)}
    ${section('serbian-italic', 'Serbian Cyrillic italic', `<p>Serbian and Macedonian write italic <span lang="sr-Cyrl"><em>б г д п т</em></span> differently from Russian. A font holds those shapes as an OpenType <code>locl</code> substitution, and the browser applies it only to text tagged <code>lang="sr"</code> (the packs use <code>sr-Cyrl</code>). <code>tests/a11y/serbian-italic.spec.mjs</code> sets each letter in the kit fonts' italics twice, as Russian and as Serbian, and compares the pixels.</p>${table(['Face', 'б', 'г', 'д', 'п', 'т'], [['Inter italic 400 and 600', 'Russian', 'Russian', 'Russian', 'Russian', 'Russian'], ['IBM Plex Sans italic 400 and 600', 'Russian', 'Russian', 'Russian', 'Russian', 'Russian'], ['The system-ui italic of the CI runner (control)', 'Serbian', 'Russian', 'Russian', 'Russian', 'Russian'], ])}${callout('The kit fonts have no Serbian italic forms', 'Measured 2026-11-20 with the faces Google Fonts serves: in Inter and IBM Plex Sans italics, <span lang="sr-Cyrl">б г д п т</span> tagged <code>sr-Cyrl</code> render with the Russian shapes. The browser side works (the control face switches б), so the gap is in the fonts. The kit does not swap fonts for this.', 'warning')}<p>What to do instead:</p><ul><li>In Serbian Cyrillic interfaces, emphasise with weight or colour, not italic. The kit itself sets italic only on secondary text: the contact note, the matrix's unrated cell, the calendar's and timeline's scope and off-time labels, and the blockquote. There a reader sees the Russian shapes.</li><li>Docs and products that load only upright weights (as this site does) get the browser's slanted upright letters for italic, which are Russian-shaped too.</li><li>A product whose content needs real Serbian italics (articles, quotes) sets a font that has the forms for <code>:lang(sr-Cyrl)</code> text, and checks it with <code>tests/serbian-italic/page.html</code> before relying on it.</li><li>Always tag the language: <code>lang="sr-Cyrl"</code> (or <code>sr-Latn</code>), never a bare <code>sr</code>, and never Russian.</li></ul><p>The spec pins these results, so a font update that adds the forms turns it red and this section gets updated.</p>`)}
    ${section('review', 'Before shipping a translation', `${compare('Tag every subtree with its language (<code>lang="de"</code>, <code>lang="sr-Cyrl"</code>), let labels grow, and look at the screen in the longest language you ship.', 'Size a control to its English label, clip text without an ellipsis, or rely on a bare <code>sr</code> tag.')}`)}`;
  },

  'all-components': () => `${pageHeader('Components', 'Component catalogue', 'A production-oriented inventory spanning primitives, navigation, dense data, feedback, CRM and ITSM patterns, and advanced authoring workflows.', [`${COMPONENT_ITEMS.filter((item) => !item.composite).length} CSS modules`, `${COMPOSITE_PATTERNS.length} composite patterns`, `${REACT_COMPONENT_SLUGS.length} React mappings`])}${callout('Coverage is enforced', 'Every independently importable component stylesheet has a reference route and an integrated example. Composite patterns are labeled separately so availability is never ambiguous.')}${renderCatalog()}${section('examples', 'See components in context', `<p>Examples, state matrices, and advanced workflow specimens now live inside this documentation system.</p><p><a class="uix-btn uix-btn--primary" href="#examples">Browse example gallery</a> <a class="uix-btn uix-btn--outline" href="#component-status">Compare component status</a></p>`)}`,

  'component-status': renderComponentStatus,

  examples: renderExamplesOverview,

  button: () => `${pageHeader('Components', 'Button', 'Buttons communicate action hierarchy and preserve clear states across mouse, touch, and keyboard input.', ['CSS primitive', 'React component', '6 variants'])}
    ${section('example', 'Example', demo(`<button class="uix-btn uix-btn--primary" type="button" data-demo-action="Primary action completed">Primary</button><button class="uix-btn uix-btn--secondary" type="button" data-demo-action="Secondary action completed">Secondary</button><button class="uix-btn uix-btn--outline" type="button" data-demo-action="Outline action completed">Outline</button><button class="uix-btn uix-btn--ghost" type="button" data-demo-action="Ghost action completed">Ghost</button><button class="uix-btn uix-btn--danger" type="button" data-demo-action="Danger example selected">Danger</button>`, `<button class="uix-btn uix-btn--primary">Primary</button>
<button class="uix-btn uix-btn--secondary">Secondary</button>
<button class="uix-btn uix-btn--outline">Outline</button>
<button class="uix-btn uix-btn--ghost">Ghost</button>
<button class="uix-btn uix-btn--danger">Danger</button>`))}
    ${section('hierarchy', 'Action hierarchy', `<ul><li><strong>Primary:</strong> the single strongest action in a local decision area.</li><li><strong>Secondary:</strong> the default for supporting actions.</li><li><strong>Outline and ghost:</strong> lower-emphasis controls in toolbars and compact surfaces.</li><li><strong>Danger:</strong> destructive intent that has an explicit confirmation or compensation path.</li><li><strong>Link:</strong> navigation-like action inside prose; use an anchor when the destination has a URL.</li></ul>${compare('Use one primary action per clear decision area and label it with a specific verb.', 'Use several primary buttons together or use color as the only indication of destructive intent.')}`)}
    ${section('states', 'Sizes and states', demo(`<button class="uix-btn uix-btn--primary uix-btn--sm" type="button" data-demo-action="Small action completed">Small</button><button class="uix-btn uix-btn--primary" type="button" data-demo-action="Standard action completed">Standard</button><button class="uix-btn uix-btn--primary uix-btn--lg" type="button" data-demo-action="Large action completed">Large</button><button class="uix-btn uix-btn--secondary" type="button" disabled>Disabled</button><button class="uix-btn uix-btn--primary" type="button" data-loading aria-label="Saving" disabled>Saving</button>`))}
    ${section('react-api', 'React API', renderPropsTable(buttonProps, 'Button props'))}
    ${section('accessibility-notes', 'Accessibility notes', `<ul><li>Use a native <code>&lt;button&gt;</code> for actions and an anchor for navigation.</li><li>Icon-only buttons require an accessible name.</li><li>Loading controls expose a busy label and prevent duplicate submission.</li><li>Do not disable a control without explaining what makes it available: pass <code>disabledReason</code>. A disabled button is muted text with no fill, never a faded copy of the enabled one (<a href="#usage-roles">Usage roles</a>).</li></ul>`)}`,

  input: () => `${pageHeader('Components', 'Input & field', 'Fields pair a stable label, control, and message slot so guidance and validation remain understandable without layout shift. In a form, stack them in <code>.uix-form-stack</code>: each field reserves its message line, so a small gap between them gives one even rhythm; <code>.uix-form-stack__title</code> opens a group of fields.', ['CSS primitive', 'React Field + Input', 'validation states'])}
    ${section('example', 'Example', demo(`<div style="width:min(100%,380px)"><label class="uix-field"><span class="uix-field__label" data-required>Work email</span><input class="uix-input" type="email" placeholder="name@company.com" aria-describedby="email-hint"><span class="uix-field__msg"><span class="uix-field__hint" id="email-hint">We’ll only use this for account notifications.</span></span></label></div>`, `<label class="uix-field">
  <span class="uix-field__label" data-required>Work email</span>
  <input class="uix-input" type="email" aria-describedby="email-hint">
  <span class="uix-field__msg">
    <span class="uix-field__hint" id="email-hint">Account notifications only.</span>
  </span>
</label>`))}
    ${section('validation', 'Validation', demo(`<div class="uix-stack" style="width:min(100%,380px)"><label class="uix-field"><span class="uix-field__label">Workspace slug</span><input class="uix-input" value="operations-eu" data-valid aria-describedby="slug-ok"><span class="uix-field__msg"><span class="uix-field__success" id="slug-ok">Available</span></span></label><label class="uix-field"><span class="uix-field__label">Cost center</span><input class="uix-input" value="EU-" aria-invalid="true" aria-describedby="cost-error"><span class="uix-field__msg"><span class="uix-field__error" id="cost-error">Enter a six-character cost center.</span></span></label></div>`, `<input class="uix-input" data-valid aria-describedby="slug-ok">
<span class="uix-field__success" id="slug-ok">Available</span>

<input class="uix-input" aria-invalid="true" aria-describedby="cost-error">
<span class="uix-field__error" id="cost-error">Enter a valid cost center.</span>`, { column: true }))}
    ${section('sizes', 'Sizes', `<p>Input, Select and Textarea take the same sizes as Button: <code>sm</code> 28 px for dense tool rows, <code>md</code> 36 px by default, and <code>lg</code> 44 px, the touch-target floor of a public page (WCAG 2.5.5). Use one size for a whole form, so every control and its button share a height. Textarea <code>lg</code> takes the larger type and padding and still grows.</p>${demo(`<div class="uix-stack" style="width:min(100%,420px)" data-size-lg-example><div class="uix-field"><label class="uix-field__label" for="lg-name" data-required>Full name</label><input id="lg-name" class="uix-input uix-input--lg" autocomplete="name" required></div><div class="uix-field"><label class="uix-field__label" for="lg-topic">Topic</label>${selectMarkup({ id: 'lg-topic', name: 'topic', size: 'lg', value: ['loan'], items: [{ value: 'loan', label: 'Borrowing a book' }, { value: 'room', label: 'Booking a reading room' }, { value: 'other', label: 'Something else' }] })}</div><div class="uix-field"><label class="uix-field__label" for="lg-msg">Message</label><textarea id="lg-msg" class="uix-textarea uix-textarea--lg" rows="3"></textarea></div><button class="uix-btn uix-btn--primary uix-btn--lg" type="button">Send</button></div>`, `<Field label="Full name" required><Input size="lg" autoComplete="name" /></Field>
<Field label="Topic"><Select size="lg" options={topics} defaultValue="loan" /></Field>
<Field label="Message"><Textarea size="lg" rows={3} /></Field>
<Button size="lg" variant="primary" type="submit">Send</Button>`, { language: 'tsx' })}${demo(`<div class="uix-stack" style="width:min(100%,420px)" data-size-scale-example><input class="uix-input uix-input--sm" aria-label="Small" placeholder="sm · 28 px"><input class="uix-input" aria-label="Medium" placeholder="md · 36 px"><input class="uix-input uix-input--lg" aria-label="Large" placeholder="lg · 44 px"><div class="uix-input-group uix-input-group--has-leading"><span class="uix-input-group__icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="7"></circle><path d="m20 20-3.5-3.5"></path></svg></span><input class="uix-input uix-input--lg" aria-label="Search the catalogue" placeholder="InputGroup at lg"></div></div>`)}`)}
    ${section('guidance', 'Usage guidance', `${compare('Keep the label visible, reserve the message slot, and explain how to recover from invalid input.', 'Use placeholder text as the only label or show validation only in a page-level banner.')}<p>Prefer native input types and autocomplete tokens. For prefix, suffix, and icons, use the input-group pattern without removing the programmatic label.</p>`)}
    ${section('accessibility-notes', 'Accessibility notes', `<ul><li>Associate every message with the control through <code>aria-describedby</code>.</li><li>Set <code>aria-invalid="true"</code> only after validation has run.</li><li>Move focus to the first invalid field after a failed submit; keep typed values intact.</li><li>A required marker supplements—not replaces—the required programmatic state.</li></ul>`)}`,

  'status-pill': () => `${pageHeader('Components', 'Status pill', 'Compact labels communicate workflow, severity, priority, and time pressure with text, shape, and color together.', ['semantic tones', 'priority P1–P5', 'SLA states'])}
    ${section('status', 'Workflow status', demo(`<span class="uix-pill uix-pill--neutral"><span class="uix-pill__dot"></span>Draft</span><span class="uix-pill uix-pill--info"><span class="uix-pill__dot"></span>In progress</span><span class="uix-pill uix-pill--success"><span class="uix-pill__dot"></span>Resolved</span><span class="uix-pill uix-pill--warning"><span class="uix-pill__dot"></span>Waiting</span><span class="uix-pill uix-pill--danger"><span class="uix-pill__dot"></span>Blocked</span>`))}
    ${section('priority', 'Priority and SLA', demo(`<span class="uix-pill uix-pill--p1"><span class="uix-pill__dot"></span>P1 Critical</span><span class="uix-pill uix-pill--p3"><span class="uix-pill__dot"></span>P3 Medium</span><span class="uix-pill uix-pill--sla-ok"><span class="uix-pill__dot"></span>SLA healthy</span><span class="uix-pill uix-pill--sla-at-risk"><span class="uix-pill__dot"></span>32m remaining</span><span class="uix-pill uix-pill--sla-breached"><span class="uix-pill__dot"></span>Breached 14m</span>`))}
    ${section('treatments', 'Treatments: dot, soft and outline', `<p>One tone, three volumes. Pick by surface, not by state: a status in a table row is a <strong>dot</strong> beside a neutral label, the status of the record a page is about is <strong>soft</strong> (the tinted wash, the default), and a flag that sits among other chrome is an <strong>outline</strong>: a neutral hairline with a hushed label. Only <code>critical</code> keeps a toned border in the outline; no treatment is a solid fill (critical is the danger tint). React: <code>&lt;StatusPill treatment="dot" | "soft" | "outline"&gt;</code>; <code>filled</code> is the old name of <code>soft</code>. <code>dot</code> and <code>outline</code> always draw the dot. The <a href="#status-colour">status colour policy</a> says which tone a state gets.</p>${demo(`<div class="uix-stack" data-pill-treatments style="--gap:16px"><div class="uix-stack" style="--gap:8px"><span class="uix-text-eyebrow">Dot (tables)</span><div class="uix-cluster" data-pill-treatment="dot"><span class="uix-pill uix-pill--neutral uix-pill--dot"><span class="uix-pill__dot"></span>Scheduled</span><span class="uix-pill uix-pill--progress uix-pill--dot"><span class="uix-pill__dot"></span>In progress</span><span class="uix-pill uix-pill--success uix-pill--dot"><span class="uix-pill__dot"></span>Restored</span><span class="uix-pill uix-pill--warning uix-pill--dot"><span class="uix-pill__dot"></span>Due in 2h</span><span class="uix-pill uix-pill--danger uix-pill--dot"><span class="uix-pill__dot"></span>Breached</span><span class="uix-pill uix-pill--critical uix-pill--dot"><span class="uix-pill__dot"></span>SEV-1</span></div></div><div class="uix-stack" style="--gap:8px"><span class="uix-text-eyebrow">Soft (headers)</span><div class="uix-cluster" data-pill-treatment="soft"><span class="uix-pill uix-pill--neutral"><span class="uix-pill__dot"></span>Scheduled</span><span class="uix-pill uix-pill--progress"><span class="uix-pill__dot"></span>In progress</span><span class="uix-pill uix-pill--success"><span class="uix-pill__dot"></span>Restored</span><span class="uix-pill uix-pill--warning"><span class="uix-pill__dot"></span>Due in 2h</span><span class="uix-pill uix-pill--danger"><span class="uix-pill__dot"></span>Breached</span><span class="uix-pill uix-pill--critical"><span class="uix-pill__dot"></span>SEV-1</span></div></div><div class="uix-stack" style="--gap:8px"><span class="uix-text-eyebrow">Outline (flags)</span><div class="uix-cluster" data-pill-treatment="outline"><span class="uix-pill uix-pill--neutral uix-pill--outline"><span class="uix-pill__dot"></span>Scheduled</span><span class="uix-pill uix-pill--progress uix-pill--outline"><span class="uix-pill__dot"></span>In progress</span><span class="uix-pill uix-pill--success uix-pill--outline"><span class="uix-pill__dot"></span>Restored</span><span class="uix-pill uix-pill--warning uix-pill--outline"><span class="uix-pill__dot"></span>Due in 2h</span><span class="uix-pill uix-pill--danger uix-pill--outline"><span class="uix-pill__dot"></span>Breached</span><span class="uix-pill uix-pill--critical uix-pill--outline"><span class="uix-pill__dot"></span>SEV-1</span></div></div></div>`, `<!-- a table cell -->
<span class="uix-pill uix-pill--danger uix-pill--dot"><span class="uix-pill__dot"></span>Breached</span>
<!-- the record's own header -->
<span class="uix-pill uix-pill--progress"><span class="uix-pill__dot"></span>In progress</span>
<!-- a flag among other chrome -->
<span class="uix-pill uix-pill--warning uix-pill--outline"><span class="uix-pill__dot"></span>Due in 2h</span>`, { column: true })}`)}
    ${statusColourSection()}
    ${section('semantics', 'Choose one semantic axis', `<p>A pill instance should describe one thing: workflow status, priority, severity, or time pressure. Do not overload a single tone so “warning” means both medium priority and approaching SLA.</p>${compare('Pair a recognizable label with the right semantic family and keep terminology consistent across views.', 'Render an unlabeled colored dot or invent a one-off tone inside a product.')}`)}
    ${section('accessibility-notes', 'Accessibility notes', `<p>Color is redundant: every pill includes text and may include a dot. The dot is decorative (<code>aria-hidden</code>) and the label carries the state; every tone's dot still clears 3:1 against the surface in both themes (the pale hues mix in their text colour). In forced-colors mode the dot is redrawn in the system text colour. When status changes asynchronously, announce the surrounding workflow update—not every decorative pill repaint.</p>`)}`,

  alert: () => `${pageHeader('Components', 'Alert', 'Alerts place concise, contextual feedback inside the surface where a user can act on it.', ['4 semantic tones', 'inline feedback', 'non-modal'])}
    ${section('example', 'Example', demo(`<div class="uix-stack" style="width:min(100%,560px)"><div class="uix-alert uix-alert--info"><span class="uix-alert__icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="M12 16v-4M12 8h.01"/></svg></span><div><div class="uix-alert__title">Policy update available</div><div class="uix-alert__body">Review two changed rules before publishing this policy.</div></div></div><div class="uix-alert uix-alert--success"><span class="uix-alert__icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="m9 12 2 2 4-4"/></svg></span><div><div class="uix-alert__title">Import complete</div><div class="uix-alert__body">248 records were validated and added.</div></div></div><div class="uix-alert uix-alert--warning"><span class="uix-alert__icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><path d="M12 9v4M12 17h.01"/></svg></span><div><div class="uix-alert__title">Approval required</div><div class="uix-alert__body">This change affects all European workspaces.</div></div></div><div class="uix-alert uix-alert--danger"><span class="uix-alert__icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="M12 8v4M12 16h.01"/></svg></span><div><div class="uix-alert__title">Connection failed</div><div class="uix-alert__body">Check the endpoint and try again.</div></div></div></div>`, undefined, { column: true }))}
    ${section('narrow-action', 'Narrow alert with an action', `<p>Put the text and the actions in <code>.uix-alert__main</code> (React's <code>Alert actions</code> does): the text asks for 14rem before an action sits beside it, so with less room the action moves under the text, lined up with it, and the × keeps the top end.</p>` + demo(`<div style="width:min(100%,236px)"><div class="uix-alert uix-alert--info"><span class="uix-alert__icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="M12 16v-4M12 8h.01"/></svg></span><div class="uix-alert__main"><div class="uix-alert__content"><div class="uix-alert__title">Single sign-on</div><div class="uix-alert__body">Connect your identity provider to your workspace.</div></div><div class="uix-alert__actions"><a class="uix-btn uix-btn--link" href="#when-to-use">How to set up single sign-on</a></div></div></div></div>`, undefined, { column: true }))}
    ${statusColourSection()}
    ${section('when-to-use', 'When to use an alert', `<ul><li>Place validation summaries before the relevant form and link them to invalid fields.</li><li>Use an alert for persistent page or section context; use a toast for transient confirmation.</li><li>Keep titles specific and make recovery instructions concrete.</li><li>The box is neutral in every tone and the icon carries it, so give each toned alert its icon (React draws the tone's own when you pass none).</li><li>Use warning only when something needs doing or will go wrong. A greeting, a tip, a limit or a summary is info or neutral.</li><li>Reserve danger for blocked progress, destructive consequences, or serious failure.</li></ul>`)}
    ${section('accessibility-notes', 'Accessibility notes', `<p>Static informational alerts need no live-region role. For a message inserted after an action, choose <code>role="status"</code> for routine updates or <code>role="alert"</code> only when immediate interruption is necessary.</p>`)}`,

  tabs: () => `${pageHeader('Components', 'Tabs', 'Tabs switch between peer views while preserving context. UIx provides line, enclosed, and pill presentations over the same semantic pattern.', ['3 variants', 'arrow-key navigation', 'tabpanel relationship'])}
    ${section('line-tabs', 'Line tabs', demo(`<div style="width:min(100%,520px)" data-docs-tabs><div class="uix-tabs uix-tabs--line" role="tablist"><button class="uix-tab" role="tab" aria-selected="true" aria-controls="tab-overview">Overview</button><button class="uix-tab" role="tab" aria-selected="false" aria-controls="tab-activity">Activity</button><button class="uix-tab" role="tab" aria-selected="false" aria-controls="tab-automation">Automation</button></div><div id="tab-overview" role="tabpanel" style="padding:20px 12px">Service health and ownership at a glance.</div><div id="tab-activity" role="tabpanel" style="padding:20px 12px" hidden>Recent changes across this service.</div><div id="tab-automation" role="tabpanel" style="padding:20px 12px" hidden>Rules and scheduled actions.</div></div>`, `<div class="uix-tabs uix-tabs--line" role="tablist">
  <button class="uix-tab" role="tab" aria-selected="true" aria-controls="overview">Overview</button>
  <button class="uix-tab" role="tab" aria-selected="false" aria-controls="activity">Activity</button>
</div>
<div id="overview" role="tabpanel">…</div>`))}
    ${section('variants', 'Variants', demo(`<div class="uix-stack"><div class="uix-tabs uix-tabs--enclosed" role="tablist" aria-label="Enclosed example"><button class="uix-tab" role="tab" aria-selected="true">Details</button><button class="uix-tab" role="tab" aria-selected="false">History</button></div><div class="uix-tabs uix-tabs--pill" role="tablist" aria-label="Pill example"><button class="uix-tab" role="tab" aria-selected="true">Week</button><button class="uix-tab" role="tab" aria-selected="false">Month</button><button class="uix-tab" role="tab" aria-selected="false">Quarter</button></div></div>`, undefined, { column: true }))}
    ${section('guidance', 'Usage guidance', `${compare('Use tabs for a small set of peer views whose content can change without changing the task context.', 'Use tabs as a substitute for primary navigation or for steps that must be completed in order.')}<p>Keep labels short and use sentence case. Long or translated labels wrap to two lines at a 16rem cap instead of truncating, and no tab is wider than its row. By default (<code>overflow="wrap"</code>) tabs that do not fit wrap onto another row, so every tab stays visible and nothing scrolls sideways. When a record has more tabs than fit at the narrowest supported width and the row must stay one line, set <code>overflow="scroll"</code>: the tabs stay on one row that scrolls sideways, the selected tab is always scrolled into view, and edge buttons appear only on the side that has hidden tabs.</p>`)}
    ${section('wrap', 'Overflow: rows that wrap (default)', demo(`<div style="width:min(100%,320px)" data-docs-tabs-wrap lang="de" class="uix-stack"><div class="uix-tabs uix-tabs--line" role="tablist" aria-label="Vorfall"><button class="uix-tab" role="tab" aria-selected="false" tabindex="-1">Übersicht</button><button class="uix-tab" role="tab" aria-selected="true">Arbeitsprotokoll</button><button class="uix-tab" role="tab" aria-selected="false" tabindex="-1">Verknüpfte Konfigurationselemente</button><button class="uix-tab" role="tab" aria-selected="false" tabindex="-1">Regulatorische Meldungen</button><button class="uix-tab" role="tab" aria-selected="false" tabindex="-1">Prüfpfad</button></div><div class="uix-tabs uix-tabs--enclosed" role="tablist" aria-label="Vorfall (umrandet)"><button class="uix-tab" role="tab" aria-selected="true">Übersicht</button><button class="uix-tab" role="tab" aria-selected="false" tabindex="-1">Arbeitsprotokoll</button><button class="uix-tab" role="tab" aria-selected="false" tabindex="-1">Verknüpfte Konfigurationselemente</button><button class="uix-tab" role="tab" aria-selected="false" tabindex="-1">Prüfpfad</button></div></div>`, `<Tabs value={tab} onChange={setTab}>  {/* overflow="wrap" is the default */}
  <Tab value="overview">Übersicht</Tab>
  <Tab value="worklog">Arbeitsprotokoll</Tab>
  …
</Tabs>`))}
    ${section('overflow', 'Overflow: one scrolling row', demo(`<div style="width:min(100%,320px)"><div class="uix-tabs-scroller"><button type="button" class="uix-tabs-scroller__prev" aria-hidden="true" tabindex="-1" hidden></button><div class="uix-tabs uix-tabs--line uix-tabs--scroll" role="tablist" aria-label="Record sections"><button class="uix-tab" role="tab" aria-selected="true">Overview</button><button class="uix-tab" role="tab" aria-selected="false" tabindex="-1">Worklog</button><button class="uix-tab" role="tab" aria-selected="false" tabindex="-1">Linked configuration items</button><button class="uix-tab" role="tab" aria-selected="false" tabindex="-1">Regulatory reporting</button><button class="uix-tab" role="tab" aria-selected="false" tabindex="-1">Audit trail</button></div><button type="button" class="uix-tabs-scroller__next" aria-hidden="true" tabindex="-1"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg></button></div></div>`, `<Tabs value={tab} onChange={setTab} overflow="scroll">
  <Tab value="overview">Overview</Tab>
  <Tab value="worklog">Worklog</Tab>
  …
</Tabs>`))}
    ${section('accessibility-notes', 'Accessibility notes', `<p>Each tab owns one panel through <code>aria-controls</code>; each panel points back with <code>aria-labelledby</code>. Arrow keys move focus inside the tab list, Home and End jump to boundaries, and only the active tab is in the page tab order. With <code>overflow="scroll"</code> the edge buttons are pointer-only (<code>aria-hidden</code>, <code>tabindex="-1"</code>): keyboard users already reach every tab with the arrow keys.</p>`)}`,

  table: () => `${pageHeader('Components', 'Table', 'Tables support dense operational decisions with explicit sorting, selection, status, ownership, and view controls.', ['sticky headers', '3 density tiers', 'pin + peek patterns'])}
    ${section('example', 'Example', demo(`<div style="width:100%;overflow:auto"><table class="uix-table"><thead><tr><th scope="col">Incident</th><th scope="col">Status</th><th scope="col">Owner</th><th scope="col">SLA</th></tr></thead><tbody><tr><td><strong>VPN disconnects randomly</strong><br><span class="uix-text-muted">INC-2048</span></td><td><span class="uix-pill uix-pill--info"><span class="uix-pill__dot"></span>In progress</span></td><td>Maya Chen</td><td><span class="uix-pill uix-pill--sla-at-risk">32m</span></td></tr><tr><td><strong>Payroll export timing out</strong><br><span class="uix-text-muted">INC-2047</span></td><td><span class="uix-pill uix-pill--warning"><span class="uix-pill__dot"></span>Waiting</span></td><td>Omar Diallo</td><td><span class="uix-pill uix-pill--sla-ok">2h 14m</span></td></tr><tr><td><strong>New starter access</strong><br><span class="uix-text-muted">REQ-8831</span></td><td><span class="uix-pill uix-pill--success"><span class="uix-pill__dot"></span>Resolved</span></td><td>Priya Shah</td><td>—</td></tr></tbody></table></div>`, `<table class="uix-table">
  <thead><tr><th scope="col">Incident</th><th scope="col">Status</th>…</tr></thead>
  <tbody>
    <tr><td>VPN disconnects randomly</td><td><span class="uix-pill uix-pill--info">In progress</span></td>…</tr>
  </tbody>
</table>`))}
    ${section('frozen-columns', 'Frozen columns', `<p>When a table is wider than its frame (a narrow screen, or extra columns turned on), the wrap scrolls sideways. Freeze the identifier with <code>.uix-table--pinned-col</code> (<code>&lt;Table pinnedCol&gt;</code>) and the trailing row-actions column with <code>.uix-table--pinned-actions</code> (<code>&lt;Table pinnedActions&gt;</code>), so the record and its one-click peek stay on screen at any scroll. Each frozen cell keeps the sticky header, draws a hairline on its inner edge and repaints the row's zebra, hover, pinned and selected state opaquely. Mark row state with <code>&lt;Tr selected&gt;</code> / <code>&lt;Tr pinned&gt;</code> (<code>data-selected</code> / <code>data-pinned</code>): a frozen cell follows those, not a row class of your own. Scroll the example sideways.</p>${demo(`<div class="uix-table-wrap" style="width:100%;max-width:420px" tabindex="0" role="region" aria-label="Frozen columns example (scrolls)"><table class="uix-table uix-table--pinned-col uix-table--pinned-actions" style="min-width:760px" aria-label="Frozen columns example"><thead><tr><th scope="col">ID</th><th scope="col">Subject</th><th scope="col">Assignee</th><th scope="col">Status</th><th scope="col">Updated</th><th scope="col" class="uix-table__actions"><span class="uix-visually-hidden">Actions</span></th></tr></thead><tbody><tr><td class="uix-mono">INC-4821</td><td>Disk pressure on db-03</td><td>M. Okafor</td><td>Open</td><td>12.10.2026 09:14</td><td class="uix-table__actions"><button type="button" class="uix-btn uix-btn--ghost uix-btn--sm" aria-label="Peek INC-4821">Peek</button></td></tr><tr data-selected><td class="uix-mono">INC-4822</td><td>DNS flap in eu-west</td><td>R. Lindqvist</td><td>In progress</td><td>12.10.2026 10:02</td><td class="uix-table__actions"><button type="button" class="uix-btn uix-btn--ghost uix-btn--sm" aria-label="Peek INC-4822">Peek</button></td></tr><tr><td class="uix-mono">INC-4823</td><td>Certificate expiry on api-gw</td><td>S. Haddad</td><td>Waiting</td><td>12.10.2026 11:47</td><td class="uix-table__actions"><button type="button" class="uix-btn uix-btn--ghost uix-btn--sm" aria-label="Peek INC-4823">Peek</button></td></tr></tbody></table></div>`, `<TableWrap>
  <Table pinnedCol pinnedActions style={{ minWidth: 760 }}>
    <thead><tr>…<Th scope="col" className="uix-table__actions"><span className="uix-visually-hidden">Actions</span></Th></tr></thead>
    <tbody>
      <Tr selected={isSelected}>…<RowActions><RowAction aria-label="Peek INC-4821">…</RowAction></RowActions></Tr>
    </tbody>
  </Table>
</TableWrap>`, { language: 'tsx' })}`)}
    ${section('view-model', 'Separate data from the view', `<p>Filters change which records belong in the result. View controls change how those records are presented. UIx keeps density, zebra striping, frozen columns, and column visibility in one View menu so content filters remain easy to scan.</p><ul><li>Use a bounded query with total count and truncation feedback.</li><li>Apply filters in the query, not after a limited fetch.</li><li>Persist saved-view preferences per table and workspace.</li><li>Keep pinned rows visible by design and label that exception to active filters.</li></ul>`)}
    ${section('row-actions', 'Rows, selection, and actions', `<p>The record title opens the full record. Peek previews it without navigation. Selection enables bulk action and must report partial failure per item. Avoid making an entire complex row a button when the row already contains links, checkboxes, or menus.</p>${compare('Give every column a clear purpose and keep the primary record link visually dominant.', 'Place unrelated actions in every cell or hide critical state behind hover-only controls.')}`)}
    ${section('accessibility-notes', 'Accessibility notes', `<ul><li>Use native table semantics for tabular data; do not add grid roles unless spreadsheet-style keyboard editing is implemented.</li><li>Provide accessible sort names and expose the active direction with <code>aria-sort</code>.</li><li>Associate select-all and row-selection controls with their scope.</li><li>At narrow widths, preserve meaning through horizontal scrolling or a deliberate alternate layout—not arbitrary column loss.</li></ul>`)}`,

  chart: () => `${pageHeader('Components', 'Chart', 'Chart provides reusable analytical card chrome around a consumer-owned renderer, with first-class metrics, legends, annotations, freshness, loading, empty, and accessible table states.', ['@tensor_1/react/chart', 'renderer optional', 'Mission Control ready'])}
    ${section('anatomy', 'Anatomy', `<table class="uix-docs__token-table"><thead><tr><th>Part</th><th>Purpose</th></tr></thead><tbody><tr><td>Header</td><td>Eyebrow, title, subtitle, primary metric, delta, and optional action.</td></tr><tr><td>Plot</td><td>A stable renderer slot for ECharts or another chart engine.</td></tr><tr><td>Legend</td><td>Named color, line, dashed-line, or threshold keys outside the plot.</td></tr><tr><td>Annotation</td><td>A concise explanation of an operationally meaningful change.</td></tr><tr><td>Footer</td><td>Source, freshness, time range, or other provenance.</td></tr><tr><td>Data table</td><td>The equivalent values for screen readers and non-visual inspection.</td></tr></tbody></table>`)}
    ${section('css-example', 'CSS and HTML', `${demo(`<article class="uix-chart" data-testid="chart-css-demo"><header class="uix-chart__header"><div class="uix-chart__heading"><div class="uix-chart__eyebrow">Delivery health</div><h3 class="uix-chart__title">Checkpoint residence</h3><p class="uix-chart__subtitle">Median hours in Review · last 8 days</p></div><div class="uix-chart__metric"><div class="uix-chart__metric-value">18.4h</div><div class="uix-chart__metric-label">today</div><div class="uix-chart__delta" data-tone="negative">↑ 3.4h over budget</div></div></header><div class="uix-chart__plot"><div class="uix-chart-ticks" style="--tick-count:8" role="img" aria-label="Residence in Review rose on each of the last eight days, from 8.2 to 18.4 hours"><span class="uix-chart-tick" style="--tick-value:.42"></span><span class="uix-chart-tick" style="--tick-value:.48"></span><span class="uix-chart-tick" style="--tick-value:.5"></span><span class="uix-chart-tick" style="--tick-value:.58"></span><span class="uix-chart-tick" style="--tick-value:.64"></span><span class="uix-chart-tick" data-state="warning" style="--tick-value:.79"></span><span class="uix-chart-tick" data-state="warning" style="--tick-value:.86"></span><span class="uix-chart-tick" data-state="warning" data-current style="--tick-value:.92"></span></div></div><footer class="uix-chart__footer"><ul class="uix-legend"><li class="uix-legend__item"><span class="uix-legend__swatch" aria-hidden="true"></span>Within budget</li><li class="uix-legend__item" style="--legend-color:var(--uix-warning)"><span class="uix-legend__swatch" aria-hidden="true"></span>Over the 15h budget</li></ul><span class="uix-chart__source">Pipeline events · updated 2m ago</span></footer></article>`, `<article class="uix-chart">
  <header class="uix-chart__header">
    <div class="uix-chart__heading">…eyebrow, title, subtitle…</div>
    <div class="uix-chart__metric">
      <div class="uix-chart__metric-value">18.4h</div>
      <div class="uix-chart__delta" data-tone="negative">↑ 3.4h over budget</div>
    </div>
  </header>
  <div class="uix-chart__plot" data-uix-chart="residence"></div>
  <footer class="uix-chart__footer">
    <ul class="uix-legend">…</ul>
    <span class="uix-chart__source">…source and freshness…</span>
  </footer>
  <div class="uix-visually-hidden"><table>…equivalent values…</table></div>
</article>`)}<p>Decision-grade overlays (limits, events, projections, the previous period, a partial period), aligned panels, a correlation scatter and the <code>InsightCard</code> are on <a href="#examples-insight-charts">Decision-grade charts</a>, from <code>@tensor_1/react/chart/analytic</code>.</p>`)}
    ${section('react-api', 'React composition', `${codeBlock(`import { Chart, ChartLegend, ChartLegendItem, ChartMetric } from "@tensor_1/react/chart";

<Chart
  option={option}
  title="Checkpoint residence"
  subtitle="Median hours by checkpoint · last 14 days"
  headerAction={<ChartMetric value="18.4h" delta="↑ 3.4h over budget" deltaTone="warning" />}
  footer={<ChartLegend><ChartLegendItem label="Residence" color="var(--uix-chart-1)" /></ChartLegend>}
  tableHeaders={["Date", "Hours"]}
  tableData={rows}
/>`, 'tsx')}<p>Use the lean <code>@tensor_1/react/chart-preset</code> entry when a consumer needs the bundled ECharts adapter. The main entry remains runtime-free.</p>`)}
    ${section('states', 'Loading, empty, and failure', `<p>Use <code>loading</code> while the first meaningful dataset is unresolved and <code>empty</code> when the resolved query has no plottable values. Keep retry and failure handling in the consumer so it can explain the real data source and recovery path.</p>${callout('Freshness is part of the data', 'Operational charts should identify their source and last successful refresh. Never let an old chart look current after ingestion stalls.', 'warning')}`)}
    ${section('accessibility-notes', 'Accessibility notes', `<ul><li>Pass a captioned data table with the same values shown by the renderer.</li><li>Do not rely on color alone; legend labels and annotation text carry the meaning.</li><li>Use discrete ticks for low-volume throughput instead of implying continuous activity.</li><li>Keep tooltips supplemental—the underlying values must remain available without hover.</li></ul><p><a class="uix-btn uix-btn--primary" href="#examples-data-display">Open the complete chart set</a></p>`)}`,

  'session-timeout': () => {
    const table = (head, rows) => `<table class="uix-docs__token-table uix-docs__token-table--prose"><thead><tr>${head.map((h) => `<th>${h}</th>`).join('')}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
    return `${pageHeader('Patterns', 'Session timeout', 'A session that ends on its own warns first, lets the person stay with one press, and keeps what they were writing when it does end (WCAG 2.2.1 Timing Adjustable, 2.2.6 Timeouts). A one-time code accepts the whole code pasted in one go (WCAG 3.3.8).', ['warn 2 minutes before', 'one press to stay', 'drafts kept'])}
    ${section('try', 'Try it: the real SessionTimeout', `<p>This demo mounts the real <code>@tensor_1/react</code> <code>SessionTimeout</code> on a short clock: the session ends 40 seconds after you start it and warns 30 seconds before. Type a note, start a session and wait. Stay signed in, let a renewal fail, or let it run out and close the notice: the note is still there.</p><div class="uix-docs__live" data-live-demo="session-timeout-demo"><p class="uix-docs__live-status" data-live-demo-status role="status">Loading the live demo…</p></div>`)}
    ${section('use', 'Use it', `<p>Render it once, near the root of the app, with the session’s expiry from the server. Pass the new expiry after a renewal, or return it from <code>onExtend</code>.</p>${codeBlock(`<SessionTimeout
  expiresAt={session.expiresAt}            // Date or epoch ms, from the server
  warnBefore={2 * 60_000}                  // the default
  onExtend={() => api.renewSession().then((s) => s.expiresAt)}
  onSignOut={() => auth.signOut()}
  onSignIn={() => auth.signIn({ returnTo: location.href })}
  onPersistDrafts={(reason) => drafts.saveAll(reason === 'warning' ? 'server' : 'local')}
  onExpire={() => auth.forget()}
/>

// Or an idle timeout of the product's own (a till, a kiosk):
<SessionTimeout idle={{ timeout: 15 * 60_000 }} pauseWhenHidden onExtend={() => {}} onSignOut={lock} />`, 'tsx')}<p><code>useSessionTimeout(options)</code> is the clock alone, for a product that draws its own warning: it returns <code>phase</code> (<code>active</code>, <code>warning</code>, <code>expired</code>), <code>remaining</code>, <code>extend()</code> and <code>touch()</code> (count activity the window does not see, such as an API call).</p>`)}
    ${section('behaviour', 'What happens when', table(['Moment', 'What the person sees', 'What a screen reader hears'], [
      ['<code>warnBefore</code> before the end', 'An alert dialog: the title, what happens, the time left counting down once a second, “Sign out” and “Stay signed in” (focused).', 'Once, as the dialog opens: its title, the description and the time left in words (“2 minutes”).'],
      ['Every second of the warning', 'The digits change in place. No pulse, no colour change.', 'Nothing. The countdown is a <code>timer</code>, which is not live; it holds the time left in words for anyone who reads it.'],
      ['“Stay signed in”, Enter or Escape', 'The button shows it is working; the dialog closes once <code>onExtend</code> settles. Focus goes back where it was.', 'The field they were in.'],
      ['The renewal fails', 'The dialog stays open with “Your session could not be extended. Try again.”', 'The message, as an alert.'],
      ['The time runs out', '<code>onPersistDrafts(\'expire\')</code>, then <code>onExpire</code>. The dialog becomes “You have been signed out”, with whether the drafts were kept, “Sign in again” and “Close”.', 'The new dialog, once; then “kept” or “could not be kept” when an async save settles.'],
      ['The tab was hidden or the laptop asleep', 'The clock reads the wall clock when the tab is shown again, so the warning or the notice is right at once.', 'As above.'],
    ]))}
    ${section('rules', 'Rules', `<ul><li><strong>Warn early enough to act.</strong> WCAG 2.2.1 asks for at least 20 seconds and a simple action; the default 2 minutes leaves time to finish a sentence and find the button.</li><li><strong>Activity during the warning does not renew.</strong> Only “Stay signed in” (or Escape) does, so a stray scroll never hides a warning the person did not read. Before the warning, <code>idle</code> activity (pointer, keys, wheel, touch, scroll) restarts the idle time.</li><li><strong>Keep the work.</strong> <code>onPersistDrafts</code> runs when the warning opens, while the session can still save to the server, and again at the end (save locally then). The notice says whether it worked; when it did not, it tells the person to copy what they need, and Close leaves the page to copy from.</li><li><strong>Pause only a clock that is yours.</strong> <code>pauseWhenHidden</code> stops the countdown while the tab is hidden, for an idle timeout on a shared till or kiosk. A server expiry runs on whether the tab is visible or not, so it is off by default.</li><li><strong>One per app.</strong> Several tabs each run their own; a product that shares one session across tabs renews it on the server and passes the new <code>expiresAt</code> to each.</li></ul>`)}
    ${section('otp', 'One-time codes and PINs (WCAG 3.3.8)', `<p><code>OtpInput</code> is one native input drawn as cells, so pasting the code into it, whatever cell looks active, fills every cell. Spaces and dashes are dropped (“123 456”, “123-456”), a whole code replaces a half-typed one, and a longer paste keeps the first <code>length</code> characters. <code>autocomplete="one-time-code"</code> lets the phone offer the SMS code, and nothing turns a password manager away: no <code>maxlength</code> to cut “123-456”, no ignore markers. Focus stays in the field with the caret at the end, and <code>onComplete</code> runs once. A product that must not offer autofill (a till PIN) passes <code>autoComplete="off"</code>.</p>`)}
    ${section('labels', 'Words', `<p>Every word comes from <code>UixLabelsProvider</code> <code>sessionTimeout</code>, with English defaults (<code>DEFAULT_SESSION_TIMEOUT_LABELS</code>): <code>title</code>, <code>description</code> (<code>{stay}</code> is the Stay label), <code>timeLeft</code>, <code>stay</code>, <code>signOut</code>, <code>extendFailed</code>, <code>expiredTitle</code>, <code>expiredDescription</code>, <code>draftsSaving</code>, <code>draftsKept</code>, <code>draftsFailed</code>, <code>signIn</code>, <code>close</code>. The spoken time uses the browser’s plural rules for the locale (<code>locale</code>, else <code>dateFormat.locale</code>): “1 Minute, 30 Sekunden”, “2 minute i 5 sekundi”.</p>`)}`;
  },
  pipeline: () => `${pageHeader('Patterns', 'Pipeline', 'Pipeline turns a simple progress bar into an operational stage rail with current state, ownership, duration, blockers, and the next decision kept visible.', ['compact + detailed', 'ordered semantics', 'explicit state'])}
    ${section('choose-a-density', 'Choose a density', `<table class="uix-docs__token-table"><thead><tr><th>Variant</th><th>Use when</th></tr></thead><tbody><tr><td>Compact</td><td>Only stage names and progress are needed in a table row, card, or summary.</td></tr><tr><td>Detailed</td><td>Operators need owner, timing, explanation, exception state, or a decision point.</td></tr></tbody></table>`)}
    ${section('example', 'Detailed operational rail', `${demo(`<ol class="uix-pipeline uix-pipeline--detailed" aria-label="Release 1842 progress"><li class="uix-pipeline__stage" data-state="done"><span class="uix-pipeline__marker">1</span><div class="uix-pipeline__content"><span class="uix-pipeline__eyebrow">Build</span><span class="uix-pipeline__state">Complete</span><div class="uix-pipeline__title">Package artifacts</div><div class="uix-pipeline__description">Checksums and provenance attached.</div><span class="uix-pipeline__meta">Automation · 4m 12s</span></div></li><li class="uix-pipeline__stage" data-state="blocked" aria-current="step"><span class="uix-pipeline__marker">2</span><div class="uix-pipeline__content"><span class="uix-pipeline__eyebrow">Review</span><span class="uix-pipeline__state">Blocked</span><div class="uix-pipeline__title">Production approval</div><div class="uix-pipeline__description">Waiting for the release manager.</div><span class="uix-pipeline__meta">Maya Chen · 18m</span></div></li><li class="uix-pipeline__stage" data-state="pending"><span class="uix-pipeline__marker">3</span><div class="uix-pipeline__content"><span class="uix-pipeline__eyebrow">Deploy</span><span class="uix-pipeline__state">Pending</span><div class="uix-pipeline__title">Production rollout</div><div class="uix-pipeline__description">Progressive deployment across regions.</div><span class="uix-pipeline__meta">Automation · est. 12m</span></div></li></ol>`, `<Pipeline aria-label="Release 1842 progress" detailed>
  <PipelineStage state="done" stateLabel="Complete" label="Package artifacts" description="Checksums attached." meta="Automation · 4m 12s" marker="1" />
  <PipelineStage state="blocked" current label="Production approval" description="Waiting for release manager." meta="Maya Chen · 18m" marker="2" />
  <PipelineStage state="pending" label="Production rollout" description="Progressive regional deploy." meta="Automation · est. 12m" marker="3" />
</Pipeline>`, { language: 'tsx' })}`)}
    ${section('state-model', 'State model', `<p>Use <code>pending</code>, <code>active</code>, <code>done</code>, <code>blocked</code>, or <code>failed</code> as the shared visual vocabulary. Products own the domain transition, permissions, audit trail, and approval action; UIx owns only the presentation.</p>${compare('Show a visible state word and use aria-current="step" for the current stage.', 'Encode progress only with connector color, animation, or icon shape.')}`)}
    ${section('responsive', 'Responsive behavior', `<p>The detailed rail preserves its readable stage width and scrolls horizontally on narrow surfaces. Plain HTML must put <code>tabindex="0"</code> on that scroll container; the React <code>Pipeline</code> adapter does this by default when <code>detailed</code> is true. Keep the active stage in view when application logic advances the workflow; do not compress titles and metadata into illegible columns.</p><p><a class="uix-btn uix-btn--primary" href="#examples-workflows-pipelines">Open workflow specimens</a></p>`)}`,

  flow: () => `${pageHeader('Patterns', 'Flow', 'Flow is a presentational process-graph shell for readable nodes and connectors. Consumers retain layout, graph traversal, selection, and domain behavior.', ['renderer free', 'explicit node state', 'consumer-owned geometry'])}
    ${section('boundary', 'What UIx owns', `<table class="uix-docs__token-table"><thead><tr><th>UIx owns</th><th>The consumer owns</th></tr></thead><tbody><tr><td>Node surface, typography, ports, connector states, focus, and visible status.</td><td>Graph data, positioning, routing, zoom, persistence, permissions, and execution.</td></tr></tbody></table>`)}
    ${section('react-api', 'React composition', `${codeBlock(`import { Flow, FlowNode } from "@tensor_1/react";

<Flow aria-label="Release automation">
  <FlowNode eyebrow="Trigger" title="Commit received" state="done" />
  <span className="uix-flow__connector" data-running aria-hidden="true" />
  <FlowNode eyebrow="Decision" title="Policy check" state="active" />
</Flow>`, 'tsx')}<p>Use <code>aria-label</code> on the graph and retain a meaningful DOM order. A visual edge must not be the only place a relationship is described.</p>`)}
    ${section('usage-guidance', 'Usage guidance', `${compare('Use Flow for branching or connected process structure where node relationships matter.', 'Use a graph when an ordered Pipeline would communicate the same process more simply.')}<p>Keep node titles concise, label exceptional states in text, and reserve motion for genuinely running connectors.</p>`)}
    ${section('accessibility-notes', 'Accessibility notes', `<p>DOM order should provide a coherent linear reading of the graph. Interactive nodes must be keyboard reachable, show focus, and expose their action. For complex branching, pair the visual canvas with an outline, table, or other structured representation.</p><p><a class="uix-btn uix-btn--primary" href="#examples-workflows-pipelines">Open workflow specimens</a></p>`)}`,

  'calendar-model': () => {
    const fn = (name, signature, result) => `<tr><td><code>${esc(name)}</code></td><td><code>${esc(signature)}</code></td><td>${result}</td></tr>`;
    const slot = (label, offset, utc) => `<tr><td>${label}</td><td>${offset}</td><td><code>${utc}</code></td></tr>`;
    return `${pageHeader('Patterns', 'Calendar model', 'Pure functions in @tensor_1/react for calendar geometry in one explicit IANA display zone. Days, hour slots and "+1 day" come from real instants, so daylight-saving days have 23 or 25 hours.', ['@tensor_1/react', 'Intl only', 'half-open intervals'])}
    ${section('functions', 'Functions', `<table class="uix-docs__token-table"><thead><tr><th>Function</th><th>Signature</th><th>Returns</th></tr></thead><tbody>
      ${fn('zonedDayBounds', '(dateKey, timeZone)', 'The day as <code>{ start, end }</code> instants; <code>end</code> of a day is <code>start</code> of the next. A day whose midnight is skipped starts at its first existing instant.')}
      ${fn('zonedHourSlots', '(dateKey, timeZone)', 'One <code>{ instant, label, offsetLabel }</code> per real hour start: 23, 24 or 25 entries. <code>offsetLabel</code> is set on both occurrences of a repeated hour.')}
      ${fn('addZonedDays', '(instant, days, timeZone)', 'The same wall-clock time <code>days</code> later, as <code>{ instant, adjusted }</code>. A skipped time moves forward once, with <code>adjusted: &#39;gap_forward&#39;</code>.')}
      ${fn('zonedDaySpan', '(start, end, timeZone)', 'The days an entry touches, as <code>[start, end)</code> date keys. An entry ending at local 00:00 stays on its last day. Throws a <code>RangeError</code> when <code>end</code> is not after <code>start</code>.')}
      ${fn('enumerateDateKeys', '(span, { limit })', '<code>{ dates, truncated }</code>; a span longer than <code>limit</code> (370) reports <code>truncated: true</code>.')}
      ${fn('packLanes', '(intervals, maxLanes, { order })', 'A lane (or <code>null</code>) per id and, per overlap cluster, <code>laneCount</code> and <code>overflow</code>. <code>order</code> is <code>&#39;start&#39;</code> or <code>&#39;given&#39;</code>.')}
      ${fn('rankOverflow', '(items, compare, n)', 'A stable sort and cut: <code>{ visible, hidden }</code>.')}
      ${fn('cachedDateTimeFormat', '(locale, options)', 'One shared <code>Intl.DateTimeFormat</code> per locale and options shape.')}
      ${fn('zonedDateKey', '(instant, timeZone)', 'The <code>YYYY-MM-DD</code> date of an instant in the zone.')}
    </tbody></table>${callout('Deprecated in 2.x', '<code>zonedDateSpan</code> (end-inclusive, swaps inverted ends) and <code>enumerateDateSpan</code> (stops silently at 370 days) keep their behaviour. Use <code>zonedDaySpan</code> and <code>enumerateDateKeys</code>.', 'warning')}`)}
    ${section('dst-example', 'Example: 25 October 2026 in Europe/Berlin', `<p>Clocks go back from 03:00 to 02:00, so the day has 25 hours and the hour labelled 02 occurs twice. <code>zonedHourSlots('2026-10-25', 'Europe/Berlin')</code> returns 25 slots; the first six are:</p><table class="uix-docs__token-table"><thead><tr><th>label</th><th>offsetLabel</th><th>instant (UTC)</th></tr></thead><tbody>
      ${slot('00', 'null', '2026-10-24T22:00:00Z')}${slot('01', 'null', '2026-10-24T23:00:00Z')}${slot('02', '+02:00', '2026-10-25T00:00:00Z')}${slot('02', '+01:00', '2026-10-25T01:00:00Z')}${slot('03', 'null', '2026-10-25T02:00:00Z')}${slot('04', 'null', '2026-10-25T03:00:00Z')}
    </tbody></table><p>On 29 March 2026 clocks go forward from 02:00 to 03:00: the day has 23 slots and none is labelled 02. Moving 28 March 02:30 by one day with <code>addZonedDays</code> gives 29 March 03:30 and <code>adjusted: 'gap_forward'</code>, so the interface can say why the time changed.</p>${codeBlock(`import { addZonedDays, packLanes, zonedDayBounds, zonedHourSlots } from "@tensor_1/react";

const tz = "Europe/Berlin";
const { start, end } = zonedDayBounds("2026-10-25", tz); // 25 hours apart
const rows = zonedHourSlots("2026-10-25", tz);             // 25 rows; "02" twice
const top = (t: Date) => ((t.getTime() - start.getTime()) / 3_600_000) * hourHeight;

const next = addZonedDays(entry.start, 1, tz);
if (next.adjusted === "gap_forward") announce(labels.movedPastGap);

const { lanes, clusters } = packLanes(dayEntries, 3);       // lane: number | null`, 'ts')}`)}
    ${section('rules', 'Rules for calendar views', `<ul><li>Compute days, slots and moves only with these functions: no <code>setHours</code>, <code>setDate</code> or fixed 24-hour arithmetic.</li><li>Every interval is half-open, <code>[start, end)</code>. An inverted interval is an error, never swapped.</li><li>A view renders the entries and the overflow count it is given. <code>packLanes</code> places entries; it does not decide which entries matter.</li></ul>`)}`;
  },

  'app-shell': () => `${pageHeader('Patterns', 'App shell', 'The shell establishes persistent wayfinding, global action, and a predictable working area for dense products.', ['sidebar + top bar', 'responsive rail', 'persistent navigation'])}
    ${section('anatomy', 'Anatomy', `<ol class="uix-docs__steps"><li><h3>Global sidebar</h3><p>One canonical home, grouped primary destinations, favorites, and visible active state.</p></li><li><h3>Top bar</h3><p>Page context, global search, cross-product actions, theme, and account access.</p></li><li><h3>Working canvas</h3><p>Page header, task controls, feedback, and content sized for the job rather than the browser.</p></li></ol>`)}
    ${section('preview', 'In context', `<div class="uix-docs__demo"><div class="uix-docs__demo-stage" style="padding:16px;display:block"><div class="uix-card" style="overflow:hidden"><div style="display:grid;grid-template-columns:150px 1fr;min-height:280px"><nav style="padding:16px;background:var(--uix-bg-subtle);border-right:1px solid var(--uix-border)" aria-label="Example navigation"><strong style="display:block;margin-bottom:18px">Operations</strong><a class="uix-navitem" href="#app-shell" aria-current="page">Overview</a><a class="uix-navitem" href="#table">Incidents</a><a class="uix-navitem" href="#data-workflows">Changes</a></nav><div><div style="height:52px;padding:0 18px;display:flex;align-items:center;border-bottom:1px solid var(--uix-border)"><strong>Service workspace</strong></div><div style="padding:24px"><p class="uix-docs__eyebrow">Today</p><h3 style="margin-top:0">Good morning, Maya</h3><p class="uix-text-muted">Three incidents need attention before the handover.</p><button class="uix-btn uix-btn--primary" type="button" data-demo-action="Queue opened">Open my queue</button></div></div></div></div></div></div>`)}
    ${section('wayfinding', 'Wayfinding rules', `<ul><li>Every primary surface gets a persistent visible entry; a command palette is a shortcut, not the only route.</li><li>Personal actions live under the person or account, not tenant administration.</li><li>Use one canonical start surface per persona.</li><li>Collapse to an icon rail only when icons have clear accessible names and a discoverable expansion path.</li></ul>`)}
    ${section('responsive', 'Responsive behavior', `<p>On narrow screens the sidebar becomes a modal navigation drawer, the top bar preserves the current context, and the working canvas owns the viewport. Do not shrink a desktop rail until labels become unreadable.</p>`)}`,

  'form-errors': () => {
    const live = (part, label) => `<div class="uix-docs__live" data-live-demo="form-errors-demo" data-demo="${part}"><p class="uix-docs__live-status" data-live-demo-status role="status">Loading the live demo: ${label}…</p></div>`;
    const table = (head, rows) => `<table class="uix-docs__token-table uix-docs__token-table--prose"><thead><tr>${head.map((h) => `<th>${h}</th>`).join('')}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
    return `${pageHeader('Patterns', 'Form errors', 'When a form cannot be saved, the person learns what to fix, where, in the same words everywhere, and never loses what they typed: an error summary on submit, field errors on blur that clear on the fixing keystroke, a guard before unsaved work is left, and a banner when someone else saved first.', ['GOV.UK error summary', 'reward early, punish late', 'nothing typed is lost'])}
    <p><a href="form-recovery.html">Open the interactive form recovery demo</a> — three guided scenarios, theme switching and a resettable form for presentations.</p>
    ${section('timing', 'When an error shows', `<p>The default follows GOV.UK’s error summary and the one controlled study of validation timing (Etre for Luke Wroblewski, n=22, where checking a field after the person leaves it beat checking only on submit): <strong>validate late, clear early</strong>. <code>useFormErrors</code> does this for you over <code>Field</code>; it holds no values and is not a form library.</p>${table(['Moment', 'What happens', 'What a screen reader hears'], [
      ['Typing in a field that shows no error', 'Nothing. Nobody is told off mid-word.', 'Nothing'],
      ['Leaving a filled-in field', 'Its error shows under it.', 'The error, politely, after what it is reading'],
      ['Leaving an empty field', 'Nothing yet: the person may be skipping ahead. Empty required fields are checked on submit.', 'Nothing'],
      ['Typing in a field that shows an error', 'It is checked on every change; the error goes on the keystroke that fixes it.', 'Nothing'],
      ['Submitting with errors', 'Every error shows, the summary appears at the top and takes focus, the page title starts with “Error: ”.', 'The summary, once: “There is a problem” and each error'],
      ['The server refuses a field (400 / 422)', '<code>form.setServerErrors()</code>: the same field and summary channels; it goes once that field changes.', 'The summary'],
    ])}${callout('Never disable Save to signal errors', 'A disabled button explains nothing and cannot be focused. Keep Save enabled; a press with errors shows the summary.', 'warning')}`)}
    ${section('error-summary', 'The error summary', `<p>Submit the empty three-field form, then follow each summary link, including Team’s Combobox. Correct the fields, select a team, and save: the entered values stay in place. Fixing every error removes the summary and the title prefix.</p>${live('summary', 'error summary')}<ul><li>Always shown on a failed submit, even for a single error, at the top of the form.</li><li>The default heading is “There is a problem” (<code>errorSummary.title</code>). This example supplies a localized singular/plural count through <code>title</code>.</li><li>One entry per error, in the order of the form, in the <strong>same words</strong> as the field. The entry links to the control (the first one of a group); following it focuses the control and scrolls its whole field into view, inside a Drawer or a pane too.</li><li>If a control is missing, hidden, disabled or cannot take focus, its link returns focus to the summary without changing the URL. Reveal conditional controls before expecting their links to work.</li><li>An error of the whole form (“The change window overlaps a freeze”) is an entry without a link.</li><li>Focus moves to the summary when it appears and on every later failed submit (<code>focusKey</code>), never merely because a message changes. For passive summaries use <code>autoFocus={false}</code>; an explicit <code>focusKey</code> change or the forwarded ref can request focus. <code>role="alert"</code> sits on an element inside it, as GOV.UK moved it there for JAWS.</li><li>While it shows, the page title starts with “Error: ” (<code>useErrorTitle</code>; a router that sets titles itself uses <code>errorTitle(title)</code>).</li></ul>${codeBlock(`const [values, setValues] = useState({ title: '', email: '' });
const form = useFormErrors({
  values,
  validate: (v) => ({
    title: !v.title.trim() ? 'Enter a title' : undefined,
    email: !v.email.trim() ? 'Enter the requester’s email address' : undefined,
  }),
});

<form noValidate onSubmit={form.handleSubmit(save)}>
  <ErrorSummary {...form.summary} />
  <Field label="Title" {...form.field('title')}>
    <Input {...form.control('title')} value={values.title}
      onChange={(e) => setValues({ ...values, title: e.currentTarget.value })} />
  </Field>
  …
</form>`, 'tsx')}<p><code>form.field(name)</code> gives <code>Field</code> its error, how to announce it and the hidden “Error:” prefix; <code>form.control(name)</code> gives the control its id (the summary links there), <code>name</code> and the blur that checks it. For a <code>Combobox</code>, destructure <code>const { id: inputId, ...control } = form.control('team')</code> and pass <code>&lt;Combobox {...control} inputId={inputId} /&gt;</code>: its wrapper id is not the focus target. Keep existing <code>aria-describedby</code> on the control; <code>Field</code> merges its message id with it. Use <code>noValidate</code> so the browser’s own bubbles do not compete.</p><p>The live demo and <code>tests/error-summary-form</code> share <code>docs/live/shared/error-summary-form.tsx</code>. The fixture covers zero, single and multiple errors, keyboard recovery, retained values and long German messages at 320 px with 200% text in light and dark. The packed consumer smoke compiles the same form against the public package. Axe and focus assertions supply automated evidence, not a manual screen-reader speech result.</p>`)}
    ${section('writing', 'Writing the messages', `<p>GOV.UK’s rules: say what happened and how to fix it, in plain words. Missing input is an instruction, a wrong format names the format, a limit says the limit.</p>${table(['Write', 'Not'], [
      ['Enter a title', 'This field is required'],
      ['Enter an email address in the correct format, like name@example.com', 'Invalid email'],
      ['Title must be 60 characters or fewer', 'Oops! Title is too long'],
      ['Select the team that owns this incident', 'Please select an option'],
    ])}<p>Avoid “please”, “sorry”, “invalid”, “oops”, “forbidden”, “you forgot” and error codes. The summary repeats the field message word for word, so write it once, in <code>validate</code>.</p>`)}
    ${section('leaving', 'Leaving with unsaved work', `<p><code>useLeaveGuard</code> asks before work is lost, and only then: it is on while there are unsaved changes (<code>dirty</code>) or a save is running or failed (<code>saveState</code>, as <code>SaveStatus</code> shows it), and off once saved, so an autosaved form does not cry wolf. Type a note, then follow the link; step the save state to see the words change.</p>${live('leave', 'leave guard')}<ul><li>Reload, closing the tab and links out of the app get the browser’s own prompt (<code>beforeunload</code>; browsers show their own words).</li><li>In-app navigation calls <code>leave.confirm(proceed, stay)</code>: the same “Discard changes?” step a dirty Drawer or Modal asks (<code>discardPrompt</code> words), with focus on Keep editing. With <code>fields</code> it names what is at risk.</li></ul>${codeBlock(`const leave = useLeaveGuard({ dirty, saveState, fields: ['Impact', 'Description'] });

// React Router
const blocker = useBlocker(leave.active);
useEffect(() => {
  if (blocker.state === 'blocked') leave.confirm(blocker.proceed, blocker.reset);
}, [blocker.state]);

// Any router: a link's click
<a href="/incidents" onClick={(e) => { e.preventDefault(); leave.confirm(() => router.push('/incidents')); }}>…</a>

return <>{form}{leave.dialog}</>;`, 'tsx')}`)}
    ${section('conflict', 'Someone else saved first', `<p>When a save comes back 409 or 412 (the record’s version moved on), show <code>ConflictNotice</code> above the form: a banner, not a toast. It says who and when, keeps everything the person typed, and lists the fields the other person changed. <strong>Reload latest</strong> continues from their record with the person’s changes kept; where both changed a field it takes theirs and says so. <strong>Review changes</strong> opens <code>DiffViewer</code>, field by field, and only the fields both changed need a choice before Apply.</p>${live('conflict', 'conflict notice')}${codeBlock(`<ConflictNotice
  base={openedVersion} yours={formValues} theirs={error.latest}
  changedBy={error.latest.updatedBy} changedAt={formatTime(error.latest.updatedAt)}
  labelFor={(path) => FIELD_NAMES[path]}
  onReload={(merged) => loadIntoForm(merged, error.latest.version)}
  onApply={(merged) => loadIntoForm(merged, error.latest.version)}
/>`, 'tsx')}<p><code>mergeRecordConflict(base, yours, theirs, resolutions)</code> is the merge both buttons use, for a product that resolves without the banner. Presence (“Alex is editing”) is a hint and never replaces the server’s version check. <code>InlineEdit</code> keeps its own per-field “Reload latest” through <code>renderError</code>.</p>`)}
    ${section('labels', 'Words', `<p>Every word comes from <code>UixLabelsProvider</code> with English defaults: <code>errorSummary</code> (<code>title</code>, <code>errorPrefix</code>), <code>leaveGuard</code> (<code>fieldsAtRisk</code>, <code>saving</code>, <code>failed</code>; the title and buttons are <code>discardPrompt</code>’s) and <code>conflictNotice</code>. <code>Field</code> itself stays server-renderable, so it takes <code>errorPrefix</code> and <code>errorAnnounce</code> as props; <code>useFormErrors</code> passes them.</p>`)}`;
  },
  'data-workflows': () => `${pageHeader('Patterns', 'Data workflows', 'UIx connects filtering, saved views, row pinning, record peek, operational pipelines, and analytical feedback into one predictable loop for high-volume operators.', ['filter → inspect → act', 'pipeline visibility', 'recoverable states'])}
    ${section('model', 'The working loop', `<ol class="uix-docs__steps"><li><h3>Shape the queue</h3><p>Search and filters change the real query; active criteria remain visible and removable.</p></li><li><h3>Preserve a useful view</h3><p>Saved views capture query and presentation preferences with a clear scope.</p></li><li><h3>Inspect without losing place</h3><p>Peek opens a record preview while keeping the queue, scroll position, and selection intact. It opens and closes at once; closing lands focus on the row of the record it showed last, which plays the arrival cue once (<code>DataWorkspace peekRowId</code>, an experiment).</p></li><li><h3>Act with feedback</h3><p>Mutations confirm the outcome, update the row, and expose partial failures.</p></li></ol>`)}
    ${section('pin-peek-favorite', 'Pin, peek, and favorite are different', `<table class="uix-docs__token-table"><thead><tr><th>Pattern</th><th>Meaning</th><th>Scope</th></tr></thead><tbody><tr><td>Pin</td><td>Keep a record visible above sort or filter results.</td><td>Table + saved view</td></tr><tr><td>Peek</td><td>Inspect a record without navigating away.</td><td>Current list context</td></tr><tr><td>Favorite</td><td>Promote a destination into persistent navigation.</td><td>User navigation</td></tr></tbody></table>`)}
    ${section('states', 'Every branch has a next action', `<p>Loading, empty, filtered-empty, error, forbidden, and end-of-results are different states. Each one should explain what happened and provide the most likely recovery action.</p>${callout('Empty is not one state', '“No records exist” may lead to Create. “No matches” should lead to Clear filters. “No access” should lead to Request access or Return. The control must match the actual branch.')}`)}
    ${section('search-sort-language', 'Search and sort in the reader’s language', `<p>Every kit search folds case and diacritics, and every kit sort collates in the locale of the <code>UixLabelsProvider</code>: its <code>locale</code> (a label pack sets it), then <code>dateFormat.locale</code>. People in Bosnia and Herzegovina, Croatia and Serbia often type without diacritics, so “cevapi” finds “Ćevapi”. Unicode cannot split đ, so it answers to “dj” and to “d”: “djordje” and “dorde” both find “Đorđe”. In German, ß answers to “ss” and ü to “u” and “ue”. In a Bosnian, Croatian or Serbian locale, Serbian Cyrillic answers to Latin and back (“djordje” finds “Ђорђе”), with љ, њ and џ as lj, nj and dz. Sorts put numbers in value order (INC-2 before INC-10) and follow the locale’s alphabet: Croatian puts č and ć after c. Plain ASCII matches and sorts as it always did.</p><p>CommandPalette, Combobox, Select, SearchSuggest (and so EntityPicker), TagInput, FilterEditor, the Menu and Tree typeahead and <code>useTable</code> do this themselves. A DataWorkspace leaves search and sort to you: use the same helpers so its rows agree with the rest of the kit. <code>Highlighted</code> is server-safe and takes <code>locale</code> as a prop.</p>${codeBlock(`import { compareFor, multiSort, searchMatcher } from "@tensor_1/react";

const matches = searchMatcher(query, "sr-Latn"); // "djordje" finds "Đorđe" and "Ђорђе"
const shown = rows.filter((row) => matches(row.title) || matches(row.id));
const sorted = multiSort(shown, [{ field: "id", dir: "ascending" }], "hr"); // INC-2 before INC-10
owners.sort(compareFor("hr")); // Cvitan, Čolić, Ćosić`, 'tsx')}<p>For a server-side search, store <code>foldForSearch(title, locale).text</code> next to the record and fold the query the same way, so the server finds what the kit marks.</p>`)}
    ${section('operational-feedback', 'Make progress and evidence reusable', `<p>Use <a href="#pipeline">Pipeline</a> for ordered stage progress, <a href="#flow">Flow</a> for branching process structure, and <a href="#chart">Chart</a> for outcome, throughput, residence-time, and health evidence. These primitives keep presentation consistent while Mission Control owns telemetry, workflow rules, permissions, and actions.</p>`)}
    ${section('journey-budget', 'Set a journey budget', `<p>For a frequent queue workflow, define an observable budget: for example, reach the assigned queue in one navigation action, inspect a record in one more, and complete the common transition without leaving the keyboard. Measure the real journey—not only component render speed.</p>`)}`,
};

export const getPage = (slug) => (
  PAGES[slug]
  || COMPONENT_ITEMS.some((item) => item.slug === slug)
  || SHOWCASE_PAGES.some((page) => page.slug === slug)
) ? slug : 'introduction';

const renderNav = (activeSlug) => {
  const host = document.querySelector('[data-uix-docs-nav]');
  if (!host) return;
  if (!host.childElementCount) {
    const groups = [];
    for (const item of [...NAV_ITEMS, ...CATALOG_SEARCH_ITEMS]) {
      let group = groups.find((entry) => entry.name === item.group);
      if (!group) { group = { name: item.group, items: [] }; groups.push(group); }
      group.items.push(item);
    }
    host.innerHTML = groups.map((group) => `<div class="uix-docs__navgroup"><p class="uix-docs__navgroup-title">${esc(group.name)}</p>${group.items.map((item) => `<a class="uix-docs__navlink" href="#${item.slug}">${esc(item.name)}${item.badge ? `<span class="uix-docs__navlink-badge">${esc(item.badge)}</span>` : ''}</a>`).join('')}</div>`).join('');
  }
  host.querySelectorAll('a.uix-docs__navlink').forEach((link) => {
    if (link.getAttribute('href') === `#${activeSlug}`) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  });
};

const renderToc = () => {
  const host = document.querySelector('[data-docs-toc]');
  const headings = [...document.querySelectorAll('[data-docs-page] .uix-docs__page-section > h2')];
  if (!host) return;
  host.innerHTML = headings.map((heading) => `<a href="#${esc(heading.parentElement.id)}" data-toc-link>${esc(heading.textContent)}</a>`).join('');
};

const renderPager = (slug) => {
  const index = NAV_ITEMS.findIndex((item) => item.slug === slug);
  if (index < 0) {
    const isExample = SHOWCASE_PAGES.some((page) => page.slug === slug);
    const target = isExample ? ['examples', 'Example gallery'] : ['all-components', 'All components'];
    return `<nav class="uix-docs__pager" aria-label="Documentation pages"><a href="#${target[0]}"><span>Back to index</span><strong><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" focusable="false" class="uix-icon uix-icon--sm" aria-hidden="true"><path d="m12 19-7-7 7-7"></path><path d="M19 12H5"></path></svg> ${target[1]}</strong></a><span></span></nav>`;
  }
  const previous = index > 0 ? NAV_ITEMS[index - 1] : null;
  const next = index < NAV_ITEMS.length - 1 ? NAV_ITEMS[index + 1] : null;
  return `<nav class="uix-docs__pager" aria-label="Documentation pages">${previous ? `<a href="#${previous.slug}"><span>Previous</span><strong><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" focusable="false" class="uix-icon uix-icon--sm" aria-hidden="true"><path d="m12 19-7-7 7-7"></path><path d="M19 12H5"></path></svg> ${esc(previous.name)}</strong></a>` : '<span></span>'}${next ? `<a href="#${next.slug}"><span>Next</span><strong>${esc(next.name)} <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" focusable="false" class="uix-icon uix-icon--sm" aria-hidden="true"><path d="M5 12h14"></path><path d="m12 5 7 7-7 7"></path></svg></strong></a>` : ''}</nav>`;
};

/** The markup of a guide or component reference page, without the DOM (docs.test.js reads it). */
export const pageContent = (slug) => {
  const component = COMPONENT_ITEMS.find((item) => item.slug === slug);
  return PAGES[slug] ? PAGES[slug]() : component ? renderComponentReference(component) : null;
};

/* The live 2.60 motion (Motion page, "Try it"): the real React components, bundled by
   docs/live/build.mjs into docs/live/dist/ and imported only when the page opens. The docs site
   workflow builds it; a repository preview without a build says how to make one. */
let unmountPlayground = null;
const mountMotionPlayground = (host) => {
  const el = host.querySelector('[data-motion-playground]');
  if (!el) return;
  import('./live/dist/motion-playground.js')
    .then(({ mount }) => {
      if (!el.isConnected) return;
      el.textContent = '';
      unmountPlayground = mount(el);
    })
    .catch(() => {
      const status = el.querySelector('[data-motion-playground-status]');
      if (status) status.innerHTML = 'The live demos are not built in this preview. Run <code>node packages/tokens/docs/live/build.mjs</code>, then reload.';
    });
};

/* Live demos on component pages ([data-live-demo="<bundle>"]): same build and lifecycle as the
   playground above, one bundle per demo in docs/live/dist/. */
let unmountLiveDemos = [];
const mountLiveDemos = (host) => {
  host.querySelectorAll('[data-live-demo]').forEach((el) => {
    import(`./live/dist/${el.dataset.liveDemo}.js`)
      .then(({ mount }) => {
        if (!el.isConnected) return;
        el.textContent = '';
        unmountLiveDemos.push(mount(el));
      })
      .catch(() => {
        const status = el.querySelector('[data-live-demo-status]');
        if (status) status.innerHTML = 'The live demo is not built in this preview. Run <code>node packages/tokens/docs/live/build.mjs</code>, then reload.';
      });
  });
};

let hasRenderedOnce = false;

const announcePage = (title) => {
  const announcer = document.querySelector('[data-docs-announcer]');
  if (!announcer) return;
  announcer.textContent = '';
  requestAnimationFrame(() => { announcer.textContent = title; });
};

const renderPage = ({ userInitiated = false } = {}) => {
  const requested = normalizeHash(location.hash);
  if (hasRenderedOnce && requested === 'main-content') {
    document.getElementById('main-content')?.focus({ preventScroll: true });
    return;
  }
  codeCounter = 0;
  const slug = getPage(requested);
  const host = document.querySelector('[data-docs-page]');
  if (!host) return;
  const component = COMPONENT_ITEMS.find((item) => item.slug === slug);
  const example = SHOWCASE_PAGES.find((item) => item.slug === slug);
  const content = pageContent(slug) ?? renderShowcasePage(example);
  clearAllFileKitTimers();
  disposeShowcase();
  unmountPlayground?.();
  unmountPlayground = null;
  for (const unmount of unmountLiveDemos) unmount();
  unmountLiveDemos = [];
  host.innerHTML = `${content}${component && !content.includes('data-component-preview=') ? componentPreview(component) : ''}${renderPager(slug)}`;
  document.querySelectorAll('[data-api-report]').forEach((link) => {
    link.href = location.pathname.includes('/packages/tokens/docs/') ? '../../react/etc/uix-react.api.md' : '../react/etc/uix-react.api.md';
  });
  if (component) mountComponentPreview(component, host.querySelector('[data-component-preview]'));
  renderNav(slug);
  renderToc();
  const source = example?.source || host.querySelector('[data-component-preview]')?.dataset.showcaseSource;
  if (source === 'core' || source === 'workspace') initShowcase({ manageTheme: false });
  if (source === 'advanced') initAdvancedShowcase();
  initFormSpecimens(host);
  initFeedbackDemos(host);
  mountMotionPlayground(host);
  mountLiveDemos(host);
  const item = NAV_ITEMS.find((entry) => entry.slug === slug) || component || example;
  const pageTitle = item?.name || item?.title || 'UIx';
  document.title = `${pageTitle} · UIx Docs`;
  if (requested !== slug) history.replaceState(null, '', `#${slug}`);
  closeMobileMenu(false);
  window.scrollTo({ top: 0, behavior: 'auto' });
  if (userInitiated) {
    announcePage(pageTitle);
    document.getElementById('main-content')?.focus({ preventScroll: true });
  }
  hasRenderedOnce = true;
};

let toastTimer;
const showToast = (message) => {
  const toast = document.querySelector('[data-docs-toast]');
  if (!toast) return;
  toast.textContent = message;
  toast.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { toast.hidden = true; }, 1800);
};

/* Motion page specimens: a panel that enters at --uix-dur and leaves at --uix-dur-exit, and a meter
   that slides on transform (docs → Foundations → Motion). */
const toggleMotionPanel = (button) => {
  const panel = document.getElementById(button.getAttribute('aria-controls'));
  if (!panel) return;
  const open = panel.dataset.open !== 'true';
  panel.dataset.open = String(open);
  button.setAttribute('aria-expanded', String(open));
  button.textContent = open ? 'Hide panel' : 'Show panel';
};
const stepMotionMeter = (button) => {
  const meter = button.closest('.uix-stack')?.querySelector('[data-motion-meter]');
  const fill = meter?.querySelector('.uix-meter__fill');
  if (!fill) return;
  const next = (Number(meter.getAttribute('aria-valuenow')) + 30) % 100 || 10;
  meter.setAttribute('aria-valuenow', String(next));
  fill.style.setProperty('--val', String(next / 100));
};

const copyCode = async (button) => {
  const target = document.getElementById(button.dataset.copyTarget);
  if (!target) return;
  try {
    await navigator.clipboard.writeText(target.textContent);
    button.textContent = 'Copied';
    showToast('Code copied to clipboard');
    setTimeout(() => { button.textContent = 'Copy'; }, 1500);
  } catch (error) {
    const selection = window.getSelection();
    const range = document.createRange();
    range.selectNodeContents(target);
    selection.removeAllRanges();
    selection.addRange(range);
    showToast('Code selected — press Ctrl/Cmd+C');
  }
};

const switchDemoTab = (button, focus = false) => {
  const root = button.closest('[data-demo]');
  if (!root) return;
  const mode = button.dataset.demoTab;
  root.querySelectorAll('[data-demo-tab]').forEach((tab) => {
    const selected = tab === button;
    tab.setAttribute('aria-selected', String(selected));
    tab.tabIndex = selected ? 0 : -1;
  });
  root.querySelector('.uix-docs__demo-stage').hidden = mode !== 'preview';
  root.querySelector('.uix-docs__demo-code').hidden = mode !== 'code';
  if (focus) button.focus();
};

const selectDocsTab = (tab, focus = false) => {
  const root = tab.closest('[data-docs-tabs]');
  if (!root) return;
  const tabs = [...root.querySelectorAll('[role="tab"]')];
  tabs.forEach((candidate) => {
    const selected = candidate === tab;
    candidate.setAttribute('aria-selected', String(selected));
    candidate.tabIndex = selected ? 0 : -1;
    const panel = document.getElementById(candidate.getAttribute('aria-controls'));
    if (panel) panel.hidden = !selected;
  });
  if (focus) tab.focus();
};

const mobileMenuQuery = typeof window !== 'undefined' && typeof window.matchMedia === 'function'
  ? window.matchMedia('(max-width: 860px)')
  : null;

const syncMobileSidebarState = () => {
  const isMobile = Boolean(mobileMenuQuery?.matches);
  const isOpen = document.body.hasAttribute('data-docs-menu-open');
  const sidebar = document.querySelector('[data-docs-sidebar]');
  if (sidebar) sidebar.inert = isMobile && !isOpen;
  for (const selector of ['.uix-docs__main', '.uix-docs__header', '.uix-docs__toc']) {
    const el = document.querySelector(selector);
    if (el) el.inert = isMobile && isOpen;
  }
};

const openMobileMenu = () => {
  const trigger = document.querySelector('[data-docs-menu]');
  const backdrop = document.querySelector('[data-docs-backdrop]');
  document.body.setAttribute('data-docs-menu-open', '');
  trigger?.setAttribute('aria-expanded', 'true');
  if (backdrop) backdrop.hidden = false;
  syncMobileSidebarState();
  document.querySelector('[data-docs-menu-close]')?.focus();
};

function closeMobileMenu(restoreFocus = false) {
  const wasOpen = document.body.hasAttribute('data-docs-menu-open');
  const trigger = document.querySelector('[data-docs-menu]');
  const backdrop = document.querySelector('[data-docs-backdrop]');
  document.body.removeAttribute('data-docs-menu-open');
  trigger?.setAttribute('aria-expanded', 'false');
  if (backdrop) backdrop.hidden = true;
  syncMobileSidebarState();
  if (wasOpen && restoreFocus) trigger?.focus();
  return wasOpen;
}

let activeSearchIndex = 0;
let currentSearchResults = [];

const updateActiveSearchOption = () => {
  const host = document.querySelector('[data-docs-search-results]');
  const input = document.querySelector('[data-docs-search-input]');
  if (!host) return;
  let activeId = '';
  host.querySelectorAll('[role="option"]').forEach((option, index) => {
    const selected = index === activeSearchIndex;
    option.setAttribute('aria-selected', String(selected));
    if (selected) {
      activeId = option.id;
      option.scrollIntoView({ block: 'nearest' });
    }
  });
  if (input) {
    if (activeId) input.setAttribute('aria-activedescendant', activeId);
    else input.removeAttribute('aria-activedescendant');
  }
};

const paintSearchResults = (query = '') => {
  const host = document.querySelector('[data-docs-search-results]');
  const input = document.querySelector('[data-docs-search-input]');
  if (!host) return;
  currentSearchResults = matchDocs(SEARCH_INDEX, query);
  activeSearchIndex = Math.min(activeSearchIndex, Math.max(0, currentSearchResults.length - 1));
  if (!currentSearchResults.length) {
    host.innerHTML = `<div class="uix-docs__search-empty"><div><strong>No results for “${esc(query)}”</strong><br><span>Try a component name, token, or guide.</span></div></div>`;
    input?.removeAttribute('aria-activedescendant');
    return;
  }
  host.innerHTML = currentSearchResults.map((item, index) => `<div class="uix-docs__search-result" id="docs-search-option-${index}" role="option" aria-selected="${index === activeSearchIndex}" data-search-result="${index}"><span class="uix-docs__search-result-icon" aria-hidden="true">${item.kind === 'Catalog' ? 'UI' : '→'}</span><span><strong>${esc(item.name)}</strong><small>${esc(item.summary)}</small></span><small>${esc(item.kind || item.group)}</small></div>`).join('');
  updateActiveSearchOption();
};

const openSearch = () => {
  const dialog = document.querySelector('[data-docs-search]');
  const input = document.querySelector('[data-docs-search-input]');
  if (!dialog) return;
  activeSearchIndex = 0;
  paintSearchResults('');
  input?.setAttribute('aria-expanded', 'true');
  if (!dialog.open) dialog.showModal();
  requestAnimationFrame(() => input?.focus());
};

const openSearchResult = (index) => {
  const item = currentSearchResults[index];
  if (!item) return;
  document.querySelector('[data-docs-search]')?.close();
  location.hash = item.slug;
};

const toggleTheme = () => {
  const root = document.documentElement;
  const next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
  root.setAttribute('data-theme', next);
  try { localStorage.setItem('uix-theme', next); } catch (error) {}
  document.querySelector('[data-uix-theme-toggle]')?.setAttribute('aria-label', `Switch to ${next === 'dark' ? 'light' : 'dark'} theme`);
};

/* The calm kit specimens (calm-specimens.js): replay the arrival as <Arrive> plays it (the stage
   attribute set to play, then back to rest). */
const replayArrival = (button) => {
  const stage = button.parentElement?.nextElementSibling?.querySelector('.uix-arrive');
  if (!stage) return;
  stage.setAttribute('data-uix-arrive', 'rest');
  void stage.offsetWidth;
  stage.setAttribute('data-uix-arrive', 'play');
  document.querySelectorAll('[data-uix-chart^="glance-"]').forEach((el) => el.dispatchEvent(new CustomEvent('uix-glance-replay')));
};

/* The file kit specimens (file-kit-specimens.js): replay an upload as FileRow draws one. The fill
   follows the progress in steps, then the row turns "done" (the markup of the <template> FileRow
   rendered for that state): the check draws and the fill fades. Under reduced motion the steps
   jump and only the fades remain, as in the component. */
const fileKitTimers = new Map();
const clearFileKitTimer = (row) => {
  const entry = fileKitTimers.get(row);
  if (!entry) return;
  clearInterval(entry.interval);
  clearTimeout(entry.timeout);
  fileKitTimers.delete(row);
};
const clearAllFileKitTimers = () => {
  for (const row of [...fileKitTimers.keys()]) clearFileKitTimer(row);
};
const replayUpload = (button) => {
  const box = button.closest('[data-file-kit-example]');
  const row = box?.querySelector('[data-file-kit-upload]');
  const doneRow = box?.querySelector('template[data-file-kit-done]')?.content.querySelector('.uix-file-row');
  if (!row || !doneRow) return;
  clearFileKitTimer(row);
  if (!row.dataset.docsStart) row.dataset.docsStart = row.innerHTML;
  row.innerHTML = row.dataset.docsStart;
  row.dataset.state = 'uploading';
  const total = Number(row.dataset.docsBytes);
  const mb = (bytes) => new Intl.NumberFormat('de-DE', { maximumFractionDigits: 1 }).format(bytes / 1e6);
  const meta = row.querySelector('.uix-file-row__meta');
  const bar = row.querySelector('[role="progressbar"]');
  let progress = 0;
  const show = () => {
    row.style.setProperty('--file-progress', String(progress));
    const percent = Math.round(progress * 100);
    meta.textContent = `Wird hochgeladen · ${percent} % · ${mb(total * progress)} von ${mb(total)} MB`;
    bar?.setAttribute('aria-valuenow', String(percent));
  };
  show();
  const entry = { interval: null, timeout: null };
  entry.interval = setInterval(() => {
    if (!row.isConnected) { clearFileKitTimer(row); return; }
    progress = Math.min(1, Math.round((progress + 0.1) * 10) / 10);
    show();
    if (progress < 1) return;
    clearInterval(entry.interval);
    entry.timeout = setTimeout(() => {
      fileKitTimers.delete(row);
      if (!row.isConnected) return;
      row.dataset.state = 'done';
      row.querySelector('.uix-file-row__edge')?.remove();
      bar?.removeAttribute('role');
      for (const name of ['aria-label', 'aria-valuemin', 'aria-valuemax', 'aria-valuenow']) bar?.removeAttribute(name);
      bar?.setAttribute('aria-hidden', 'true');
      row.querySelector('.uix-file-row__icon').append(doneRow.querySelector('.uix-file-row__check').cloneNode(true));
      meta.innerHTML = doneRow.querySelector('.uix-file-row__meta').innerHTML;
      row.querySelector('.uix-file-row__actions')?.replaceWith(doneRow.querySelector('.uix-file-row__actions').cloneNode(true));
    }, 260);
  }, 240);
  fileKitTimers.set(row, entry);
};

if (typeof document !== 'undefined') {
  document.addEventListener('click', (event) => {
    const target = event.target;
    const copy = target.closest('[data-copy-target]');
    const demoTab = target.closest('[data-demo-tab]');
    const docsTab = target.closest('[data-docs-tabs] [role="tab"]');
    const searchResult = target.closest('[data-search-result]');
    if (copy) copyCode(copy);
    else if (demoTab) switchDemoTab(demoTab);
    else if (docsTab) selectDocsTab(docsTab);
    else if (searchResult) openSearchResult(Number(searchResult.dataset.searchResult));
    else if (target.closest('[data-docs-search-open]')) openSearch();
    else if (target.closest('[data-uix-theme-toggle]')) toggleTheme();
    else if (target.closest('[data-calm-replay]')) replayArrival(target.closest('[data-calm-replay]'));
    else if (target.closest('[data-file-kit-replay]')) replayUpload(target.closest('[data-file-kit-replay]'));
    else if (target.closest('[data-docs-menu]')) openMobileMenu();
    else if (target.closest('[data-docs-menu-close], [data-docs-backdrop]')) closeMobileMenu(true);
    else if (target.closest('[data-demo-action]')) showToast(target.closest('[data-demo-action]').dataset.demoAction);
    else if (target.closest('[data-motion-toggle]')) toggleMotionPanel(target.closest('[data-motion-toggle]'));
    else if (target.closest('[data-motion-meter-step]')) stepMotionMeter(target.closest('[data-motion-meter-step]'));
    else if (target.closest('[data-toc-link]')) {
      event.preventDefault();
      const sectionEl = document.getElementById(target.closest('[data-toc-link]').hash.slice(1));
      if (sectionEl) {
        const heading = sectionEl.querySelector(':scope > h2, :scope > h3, :scope > h1') || sectionEl;
        if (!heading.hasAttribute('tabindex')) heading.setAttribute('tabindex', '-1');
        sectionEl.scrollIntoView();
        heading.focus({ preventScroll: true });
      }
    }
  });

  document.addEventListener('keydown', (event) => {
    const searchDialog = document.querySelector('[data-docs-search]');
    const searchInput = document.querySelector('[data-docs-search-input]');
    const demoTab = event.target.closest?.('[data-demo] [data-demo-tab]');
    if (demoTab && ['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) {
      event.preventDefault();
      const tabs = [...demoTab.closest('[data-demo]').querySelectorAll('[data-demo-tab]')];
      let index = tabs.indexOf(demoTab);
      if (event.key === 'Home') index = 0;
      else if (event.key === 'End') index = tabs.length - 1;
      else index = (index + (event.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length;
      switchDemoTab(tabs[index], true);
      return;
    }
    const docsTab = event.target.closest?.('[data-docs-tabs] [role="tab"]');
    if (docsTab && ['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) {
      event.preventDefault();
      const tabs = [...docsTab.closest('[data-docs-tabs]').querySelectorAll('[role="tab"]')];
      let index = tabs.indexOf(docsTab);
      if (event.key === 'Home') index = 0;
      else if (event.key === 'End') index = tabs.length - 1;
      else index = (index + (event.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length;
      selectDocsTab(tabs[index], true);
      return;
    }
    if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') { event.preventDefault(); openSearch(); return; }
    if (
      event.key === '/'
      && !event.ctrlKey && !event.metaKey && !event.altKey
      && !['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName)
      && !document.activeElement?.isContentEditable
    ) {
      event.preventDefault();
      openSearch();
      return;
    }
    if (searchDialog?.open && document.activeElement === searchInput) {
      if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
        event.preventDefault();
        if (currentSearchResults.length) {
          activeSearchIndex = (activeSearchIndex + (event.key === 'ArrowDown' ? 1 : -1) + currentSearchResults.length) % currentSearchResults.length;
          updateActiveSearchOption();
        }
      } else if (event.key === 'Enter') {
        event.preventDefault();
        openSearchResult(activeSearchIndex);
      }
    }
    if (event.key === 'Escape') closeMobileMenu(true);
  });

  document.querySelector('[data-docs-search-input]')?.addEventListener('input', (event) => {
    activeSearchIndex = 0;
    paintSearchResults(event.target.value);
  });

  document.querySelector('[data-docs-search]')?.addEventListener('click', (event) => {
    if (event.target === event.currentTarget) event.currentTarget.close();
  });

  document.querySelector('[data-docs-search]')?.addEventListener('close', () => {
    const input = document.querySelector('[data-docs-search-input]');
    input?.setAttribute('aria-expanded', 'false');
    input?.removeAttribute('aria-activedescendant');
  });

  mobileMenuQuery?.addEventListener('change', (event) => {
    if (!event.matches) closeMobileMenu(false);
    else syncMobileSidebarState();
  });

  fetch('../package.json').then((response) => response.ok ? response.json() : null).then((manifest) => {
    const version = document.querySelector('[data-docs-version]');
    if (version && typeof manifest?.version === 'string') version.textContent = `v${manifest.version}`;
  }).catch(() => {});
  window.addEventListener('hashchange', () => renderPage({ userInitiated: true }));
  syncMobileSidebarState();
  renderPage();
}
