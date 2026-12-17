// Regenerates packages/tokens/docs/report-kit-specimens.js: the docs specimens for the report-page
// kit gaps (TENSOR HAR-5577): a flush table in a section, column widths above 240 px with grow and
// fit, the link tone of a title cell, the sort glyph only where it means something, the list row's
// chevron and trailing-action slot, a description list in two columns, the chart card's panel
// title, the attention alert and the pager's live range. From the BUILT package, so the styleguide
// shows exactly the markup the components render.
//
//   npm run build -w @tensor_1/react
//   node packages/react/scripts/render-report-kit-specimens.mjs
//
// packages/react/src/report-kit-specimens.test.mjs fails when the committed module differs.
import { writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { JSDOM } from 'jsdom';
import { createElement as h, act } from 'react';

const here = dirname(fileURLToPath(import.meta.url));
export const SPECIMEN_MODULE = join(here, '../../tokens/docs/report-kit-specimens.js');

const GLOBALS = ['window', 'document', 'navigator', 'getComputedStyle', 'requestAnimationFrame', 'cancelAnimationFrame', 'ResizeObserver', 'IntersectionObserver', 'MutationObserver', 'HTMLElement', 'Node', 'IS_REACT_ACT_ENVIRONMENT'];

const caption = (text) => `<div class="uix-guide__subhead" data-report-kit>${text}</div>`;

/** The roles of the permission specimens: German names that wrapped in a 240 px column. */
const ROLES = [
  { id: 'r1', role: 'Änderungsmanagerin für Kernbankanwendungen', product: 'SAP S/4HANA Finanzbuchhaltung', users: 12, changed: '02.12.2026' },
  { id: 'r2', role: 'Lesender Zugriff Revision', product: 'Kernbank-API', users: 4, changed: '28.11.2026' },
  { id: 'r3', role: 'Dienstleistersteuerung', product: 'Citrix-Arbeitsplätze', users: 31, changed: '14.11.2026' },
];

/** Render every specimen. Returns `{ [route]: html }`. Installs a jsdom for the duration and removes it again. */
export async function renderReportKitSpecimens() {
  const saved = new Map(GLOBALS.map((name) => [name, Object.getOwnPropertyDescriptor(globalThis, name)]));
  const dom = new JSDOM('<!doctype html><html><body></body></html>', { pretendToBeVisual: true, url: 'http://localhost/' });
  const { window } = dom;
  const expose = (name, value) => Object.defineProperty(globalThis, name, { value, configurable: true, writable: true });
  expose('window', window);
  expose('document', window.document);
  expose('navigator', window.navigator);
  expose('getComputedStyle', window.getComputedStyle.bind(window));
  expose('requestAnimationFrame', window.requestAnimationFrame.bind(window));
  expose('cancelAnimationFrame', window.cancelAnimationFrame.bind(window));
  expose('ResizeObserver', class { observe() {} unobserve() {} disconnect() {} });
  expose('IntersectionObserver', class { observe() {} unobserve() {} disconnect() {} });
  expose('MutationObserver', window.MutationObserver);
  expose('HTMLElement', window.HTMLElement);
  expose('Node', window.Node);
  expose('IS_REACT_ACT_ENVIRONMENT', true);

  try {
    const { createRoot } = await import('react-dom/client');
    const ui = await import(pathToFileURL(join(here, '../dist/index.js')).href);
    const roots = [];
    const mount = (element) => {
      const host = window.document.createElement('div');
      window.document.body.append(host);
      const root = createRoot(host);
      act(() => root.render(element));
      roots.push({ root, host });
      return host;
    };
    // React's generated ids differ between versions; the page gets stable ones.
    let nextId = 0;
    const ids = new Map();
    const stable = (markup) => markup.replace(/(:r[0-9a-z]+:|«r[0-9a-z]+»|_r_[0-9a-z]+_)/g, (id) => {
      if (!ids.has(id)) { nextId += 1; ids.set(id, `rk-${nextId}`); }
      return ids.get(id);
    });
    const html = (host) => stable(host.innerHTML);
    const blocks = [];

    // ── 1, 3, 4, 9: a flush table in a section, a link-toned title, the quiet sort glyph, the live range
    const permissions = mount(h(ui.CollapsibleSection, { title: 'Rollen mit Zugriff', headingLevel: 3, open: true, summary: '7 Rollen' },
      h(ui.DataWorkspace, {
        label: 'Rollen mit Zugriff', rows: ROLES, getRowId: (r) => r.id,
        columns: [
          { id: 'role', header: 'Rolle', size: 'grow', sortable: true, cell: (r) => h(ui.CellLink, { href: `#rolle-${r.id}`, tone: 'link' }, r.role) },
          { id: 'product', header: 'Produkt', cell: (r) => r.product, sortable: true },
          { id: 'users', header: 'Benutzer', size: 'fit', align: 'end', sortable: true, cell: (r) => String(r.users) },
          { id: 'changed', header: 'Geändert', size: 'fit', sortable: true, cell: (r) => r.changed },
        ],
        sort: { columnId: 'role', direction: 'ascending' }, onSortChange() {},
        pagination: { mode: 'offset', page: 1, pageSize: 3, total: 7, onPageChange() {} },
        labels: { range: '{from}–{to} von {total}' },
      })));
    blocks.push([
      caption('Flush table in a section (React <code>DataWorkspace flush</code> / <code>TableWrap flush</code>, <code>.uix-table-wrap--flush</code>, TENSOR HAR-5577) — the table is the section\'s content, so it draws no frame of its own: it runs to the section\'s edges, the header row sits on the section\'s rule and the first column\'s text starts where the title starts. Automatic only where the container draws the frame that replaces the table\'s: a table that is the direct content of a <code>CollapsibleSection</code> or <code>Card</code> body, or of a compact section that is itself the direct content of one. A compact section on its own, a table in a well or in a grid cell, and a card-layout table keep their frame; the inset is always the direct container\'s own padding. <code>flush</code> drops the frame anywhere, <code>flush={false}</code> keeps it. The title cells are <code>CellLink tone="link"</code>: the link colour, underlined under the pointer, the same 24 px target as the quiet cell link. Only the active sort draws its arrow; the other sortable headers show ↑↓ on hover or keyboard focus. A new page\'s range ("4–6 von 7") is announced by a polite live region that stays mounted while the page loads; it says nothing on first render or when only the total changes. On a touch screen the resting ↑↓ stays, since there is no hover to reveal it. <code>Rolle</code> grows into the spare width (<code>size: \'grow\'</code>); <code>Benutzer</code> and <code>Geändert</code> fit their content (<code>size: \'fit\'</code>) and never wrap.'),
      `<div data-report-kit="flush" style="max-width:56rem">${html(permissions)}</div>`,
    ].join('\n'));

    // ── 2: wide tiers in a fixed table, flush in a Card body
    const tiers = mount(h(ui.Card, { title: 'Produkte und Rollen', titleAs: 'h3' },
      h(ui.DataWorkspace, {
        label: 'Produkte und Rollen', rows: ROLES, getRowId: (r) => r.id, fixed: true,
        columns: [
          { id: 'product', header: 'Produkt', className: 'uix-col--w-2xl', cell: (r) => r.product },
          { id: 'role', header: 'Rolle', className: 'uix-col--w-3xl', cell: (r) => r.role },
        ],
      })));
    blocks.push([
      caption('Column widths above 240 px (<code>.uix-col--w-2xl</code> 320 px, <code>.uix-col--w-3xl</code> 400 px, tokens <code>--uix-col-w-2xl</code> / <code>-3xl</code>, HAR-5577) — a product or role name stays on one line. They are column defaults, not resize stops. With <code>size: \'grow\'</code> (<code>.uix-col--grow</code>) a column takes the spare width; with <code>size: \'fit\'</code> (<code>.uix-col--fit</code>) it is as wide as its content and never wraps (measured in a fixed layout). Here the table is the direct content of a <code>Card</code> body, so it is flush there too; narrower than its columns, it scrolls sideways.'),
      `<div data-report-kit="tiers">${html(tiers)}</div>`,
    ].join('\n'));

    // ── 5: list rows with a chevron and a fixed trailing-action slot
    const create = (name) => h(ui.Button, { size: 'sm', variant: 'secondary', 'aria-label': `Bericht erstellen: ${name}` }, 'Erstellen');
    const reports = mount(h(ui.List, { 'aria-label': 'Berichtsvorlagen', role: 'list' },
      h(ui.ListItem, { role: 'listitem', href: '#bericht-aenderungen', title: 'Änderungen nach Produkt', meta: 'Monatlich, zuletzt am 01.12.2026', action: create('Änderungen nach Produkt') }),
      h(ui.ListItem, { role: 'listitem', href: '#bericht-rollen', title: 'Rollen mit Zugriff', meta: 'Auf Anfrage', action: null }),
      h(ui.ListItem, { role: 'listitem', href: '#bericht-sla', title: 'SLA-Einhaltung je Dienst', meta: 'Wöchentlich, zuletzt am 14.12.2026', action: create('SLA-Einhaltung je Dienst') })));
    blocks.push([
      caption('List rows with a chevron and a trailing action (React <code>ListItem href chevron action</code>, <code>List actionWidth</code>, <code>.uix-list__chevron</code>, <code>.uix-list__action</code>, HAR-5577) — a row with <code>href</code> is one link (its title is the anchor and covers the row) and draws a chevron by default. The action sits in a slot of a fixed width (6rem, or <code>List actionWidth</code>) just before the chevron, so a row whose action is <code>null</code> lines up with the rows that have one; the button stays its own control above the row\'s link, as do controls in <code>leading</code> and <code>meta</code>. A <code>href</code> without a <code>title</code> makes no link and no chevron; in a <code>List roving</code> the row is the one tab stop and Enter follows its link.'),
      `<div data-report-kit="list" style="max-width:40rem">${html(reports)}</div>`,
    ].join('\n'));

    // ── 6: a description list in two columns
    const facts = mount(h(ui.Card, { title: 'Bericht', titleAs: 'h3' },
      h(ui.DescriptionList, { columns: 2, items: [
        { term: 'Verantwortlich', description: 'Mara Lindqvist' },
        { term: 'Erstellt', description: '02.12.2026' },
        { term: 'Zeitraum', description: '01.11.2026 – 30.11.2026' },
        { term: 'Zuletzt geändert', description: '14.12.2026, 09:40' },
        { term: 'Empfängerkreis', description: 'Revision, Informationssicherheit' },
        { term: 'Format', description: 'PDF und CSV' },
      ] })));
    blocks.push([
      caption('Description list in two columns (React <code>DescriptionList columns={2}</code>, <code>.uix-dl--cols-2</code>, HAR-5577) — one grid, term and value twice, so the pairs side by side share their rows and line up row by row. Items flow row by row (1 | 2, then 3 | 4), which is also the reading order. Below 40rem of the list\'s own width it is one column again, its terms up to half the list as in a one-column list; below 22rem each term sits above its value.'),
      `<div data-report-kit="dl" style="max-width:48rem">${html(facts)}</div>`,
    ].join('\n'));

    // ── 7: the chart card's panel title, beside a Card
    const panels = mount(h('div', { style: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 18rem), 1fr))', gap: 'var(--uix-space-4)', alignItems: 'start' } },
      h(ui.Card, { title: 'Offene Änderungen' }, h('p', { style: { margin: 0 } }, '14 Änderungen warten auf eine Freigabe.')),
      h(ui.ChartCard, { title: 'Änderungen pro Woche', question: 'Wie hat sich die Änderungsaktivität entwickelt?', headline: '38', answer: 'in der letzten Woche' },
        h(ui.BarList, { 'aria-label': 'Änderungen pro Woche', items: [{ label: 'KW 47', value: 22 }, { label: 'KW 48', value: 31 }, { label: 'KW 49', value: 27 }, { label: 'KW 50', value: 38 }] }))));
    blocks.push([
      caption('Chart card with a panel title (React <code>ChartCard title</code>, <code>.uix-chart-card__title</code>, HAR-5577) — on a report the chart panel\'s heading is the default <code>Card</code> title: the same class (<code>.uix-card__title</code>), family, size, weight, tracking, line height and colour, in the heading element of <code>headingLevel</code>, and the card header\'s inset. The question becomes the quiet line under it. Without <code>title</code> a glance card keeps its question as the heading.'),
      `<div data-report-kit="chart-title">${html(panels)}</div>`,
    ].join('\n'));

    // ── 8: the attention alert beside warning
    const alerts = mount(h('div', { className: 'uix-stack', style: { '--gap': 'var(--uix-space-3)', maxWidth: '40rem' } },
      h(ui.Alert, { tone: 'attention', title: 'Zwei Rollen haben noch keine verantwortliche Person', actions: h(ui.Button, { size: 'sm', variant: 'secondary' }, 'Zuweisen') }, 'Weisen Sie sie zu, damit die Rezertifizierung starten kann.'),
      h(ui.Alert, { tone: 'warning', title: 'Die Rezertifizierung endet in 3 Tagen' }, '12 von 40 Rollen sind noch nicht bestätigt.')));
    blocks.push([
      caption('Attention alert (React <code>Alert tone="attention"</code>, <code>.uix-alert--attention</code>, HAR-5577) — something needs doing and nothing failed: the attention orange and a flag, against the warning amber and triangle of a risk ahead. As every notice since 2.81 the box stays neutral and only the icon carries the tone; it announces politely (<code>role="status"</code>).'),
      `<div data-report-kit="alert">${html(alerts)}</div>`,
    ].join('\n'));

    for (const { root, host } of roots) { act(() => root.unmount()); host.remove(); }
    return { 'examples-data-display': [caption('<strong>Report pages (TENSOR HAR-5577)</strong> — the kit pieces three rounds of report redesigns asked for.'), ...blocks].join('\n') };
  } finally {
    dom.window.close();
    for (const [name, descriptor] of saved) {
      if (descriptor) Object.defineProperty(globalThis, name, descriptor);
      else delete globalThis[name];
    }
  }
}

/** The module text for a set of specimens: what the docs import. */
export const reportKitSpecimenModule = (specimens) => `/* GENERATED by packages/react/scripts/render-report-kit-specimens.mjs — do not edit by hand.
 * The docs specimens for the report-page kit gaps (TENSOR HAR-5577): the markup the built React
 * components render. showcase-data.js appends each block to its route.
 * packages/react/src/report-kit-specimens.test.mjs fails when this file and the components differ. */
export const REPORT_KIT_SPECIMENS = ${JSON.stringify(specimens, null, 2)};
`;

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  writeFileSync(SPECIMEN_MODULE, reportKitSpecimenModule(await renderReportKitSpecimens()));
  console.log(`wrote ${SPECIMEN_MODULE}`);
}
