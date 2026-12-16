/* Live harness for the staff shell (HAR-1815), bundled by build.mjs from source for
 * tests/a11y/staff-shell.spec.mjs. ?view= picks the page:
 *   - shell (default): AppShell layout="viewport" with a Sidebar and a display PageHeader;
 *   - topbar: the same with a topbar, which sits at the top of the main column;
 *   - record: DetailPage variant="staff" with a compact SectionHead and tabular CellSub codes,
 *     inside the viewport shell, with long Bosnian words;
 *   - nav / nav-topbar (HAR-1371): see NavShell;
 *   - quiet / quiet-rail (2.80): the quiet look set on the element around the identity, the
 *     toolbar, the Sidebar and the account menu, in German: see QuietShell. */
import { StrictMode, useState } from 'react';
import { createRoot } from 'react-dom/client';
import {
  AccountMenu, AppShell, Button, Card, CellStrong, CellSub, DetailPage, Menu, MenuItem, MenuSeparator, NavFavourites, NavGroup, NavItem, PageHeader, SectionHead, Sidebar,
  SidebarIdentity, SidebarToolbar, SidebarToolbarBadge, StarButton, SubNavItem, Table, Th,
} from '../../packages/react/src/index.js';

const view = new URLSearchParams(location.search).get('view') ?? 'shell';
const icon = (d: string) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"><path d={d} /></svg>;

const nav = (
  <Sidebar brand="Biblioteka" aria-label="Navigacija osoblja">
    <NavItem href="#pregled" icon={icon('M3 12l9-9 9 9M5 10v10h14V10')} active>Pregled</NavItem>
    <NavItem href="#katalog" icon={icon('M4 19.5V4.5A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20')}>Katalog</NavItem>
    <NavItem href="#clanovi" icon={icon('M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 7a4 4 0 1 0 0 .01')}>Članovi</NavItem>
  </Sidebar>
);

function Overview() {
  return (
    <>
      <PageHeader id="header" size="display" eyebrow="Danas" title="Pregled podružnice" subtitle="Posudbe, rezervacije i zakašnjenja za ovu podružnicu, osvježeno prije dvije minute." actions={<Button variant="primary">Nova posudba</Button>} />
      <p>Sadržaj stranice.</p>
    </>
  );
}

function Record() {
  return (
    <DetailPage
      id="record"
      variant="staff"
      back={{ href: '#posudbe', label: 'Sve posudbe' }}
      eyebrow="Posudba"
      title="L-2026-0412"
      subtitle="Na zadnjem čitanju, rok vraćanja za tri dana."
      metrics={[{ id: 'due', label: 'Rok', value: '25.10.2026' }, { id: 'renewals', label: 'Produženja', value: '1 / 2' }, { id: 'fee', label: 'Zakasnina', value: '0,00 KM' }]}
    >
      <Card>
        <SectionHead id="section" size="compact" as="h3" title="Primjerci" />
        <Table aria-label="Primjerci">
          <thead><tr><Th>Naslov</Th><Th>Status</Th></tr></thead>
          <tbody>
            <tr><td><CellStrong>Na Drini ćuprija</CellStrong><CellSub id="code-1" tabular>INV 0041-1187</CellSub></td><td>Posuđeno</td></tr>
            <tr><td><CellStrong>Derviš i smrt</CellStrong><CellSub id="code-2" tabular>INV 0007-0310</CellSub></td><td>Posuđeno</td></tr>
          </tbody>
        </Table>
      </Card>
    </DetailPage>
  );
}

type Log = { searches: number; selected: string[]; navChanges: string[] };
declare global { interface Window { __shell: Log } }
window.__shell = { searches: 0, selected: [], navChanges: [] };

/** ?view=quiet and quiet-rail (2.80). */
function QuietShell({ rail }: { rail: boolean }) {
  const [current, setCurrent] = useState('alle');
  const [favourites, setFavourites] = useState(['stoerungen', 'probleme', 'konzept']);
  const names: Record<string, string> = { stoerungen: 'Störungen', probleme: 'Probleme', konzept: 'Berechtigungskonzept und Rollenfreigabe' };
  const glyph = icon('M12 8v4m0 4h.01M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0');
  const go = (id: string) => ({ href: `#${id}`, active: current === id, onClick: () => setCurrent(id) });
  const settings = current === 'einstellungen';
  return (
    <div style={{ display: 'flex', height: '100vh' }}>
      <div id="chrome" data-sidebar-look="quiet" style={{ display: 'flex', flexDirection: 'column', flex: 'none', width: rail ? 56 : 240, borderInlineEnd: '1px solid var(--uix-border)' }}>
        <SidebarIdentity id="identity" name="Landesförderbank Baden-Württemberg" rail={rail} />
        <SidebarToolbar rail={rail} id="toolbar">
          <Button icon variant="ghost" size="sm" aria-label="Start">{icon('M3 12l9-9 9 9M5 10v10h14V10')}</Button>
          <Button icon variant="ghost" size="sm" aria-label="Mitteilungen, 3 ungelesen" id="bell">
            {icon('M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9M13.7 21a2 2 0 0 1-3.4 0')}
            <SidebarToolbarBadge count={3} />
          </Button>
        </SidebarToolbar>
        <Sidebar id="sidebar" aria-label="Hauptnavigation" nav={rail ? 'rail' : 'full'} style={{ flex: 1, minHeight: 0, width: '100%' }}>
          {rail ? null : (
            <NavFavourites
              items={favourites.map((id) => ({ id, label: names[id], link: <NavItem href={`#${id}`} icon={glyph}>{names[id]}</NavItem> }))}
              onRemove={(id) => setFavourites((now) => now.filter((f) => f !== id))}
              onReorder={setFavourites}
              labels={{ heading: 'Favoriten', empty: 'Noch nichts angeheftet', moveUp: 'Nach oben', moveDown: 'Nach unten', remove: '{label} aus Favoriten entfernen', options: 'Optionen für {label}' }}
            />
          )}
          {rail ? <NavItem {...go('alle')} icon={glyph}>Störungen</NavItem> : (
            <>
              <NavGroup label="Service Desk">
                <NavItem {...go('arbeit')} icon={glyph} badge={12} trailing={<StarButton pinned={false} label="Meine Arbeit" addLabel="{label} anheften" onToggle={() => undefined} />}>Meine Arbeit</NavItem>
                <NavItem {...go('stoerungen')} icon={glyph}>Störungen</NavItem>
                <ul style={{ listStyle: 'none', margin: 0, padding: 0 }}>
                  <li><SubNavItem {...go('alle')}>Alle Störungen</SubNavItem></li>
                  <li><SubNavItem {...go('kalender')}>Kalender</SubNavItem></li>
                </ul>
              </NavGroup>
              <NavGroup label="Governance">
                {Array.from({ length: 18 }, (_, i) => <NavItem key={i} {...go(`g${i}`)} icon={glyph}>{`Kontrolle ${i + 1}`}</NavItem>)}
              </NavGroup>
            </>
          )}
        </Sidebar>
        <div className="uix-sidebar__foot" style={{ paddingInline: 8, paddingBlockEnd: 8 }}>
          <AccountMenu
            user={{ name: 'Maximiliane Schwarzenberger-Hohenfels' }}
            collapsed={rail}
            current={settings}
            header={{ title: 'Maximiliane Schwarzenberger-Hohenfels', description: 'maximiliane.schwarzenberger-hohenfels@example.org' }}
            labels={{ menu: 'Konto' }}
            items={(
              <>
                <MenuItem href="#profil">Profil anzeigen</MenuItem>
                <MenuSeparator />
                <MenuItem href="#einstellungen" current={settings}>Einstellungen</MenuItem>
                <MenuItem onSelect={() => setCurrent('einstellungen')}>Einstellungen öffnen</MenuItem>
                <MenuSeparator />
                <MenuItem>Abmelden</MenuItem>
              </>
            )}
          />
        </div>
      </div>
      <main style={{ padding: 24 }}>Inhalt der Seite.</main>
    </div>
  );
}

/** ?view=nav (HAR-1371): the sidebar head actions and search row, AccountMenu in the foot, the
 *  "[" hotkey with a remembered tier, and the phone drawer. ?view=nav-topbar adds a topbar. */
function NavShell({ withTopbar }: { withTopbar: boolean }) {
  const [tier, setTier] = useState<'full' | 'rail' | 'hidden'>('full');
  const rail = tier === 'rail';
  return (
    <AppShell
      id="shell"
      layout="viewport"
      navHotkey="["
      navTierStorageKey="uix-harness-nav"
      phoneNav="drawer"
      openNavLabel="Otvori navigaciju"
      navigationLabel="Navigacija"
      onNavChange={(next) => { window.__shell.navChanges.push(next); setTier(next); }}
      topbar={withTopbar ? <span id="topbar-content">Pretraga · Obavijesti</span> : undefined}
      sidebar={(
        <Sidebar
          id="sidebar"
          brand="Biblioteka"
          aria-label="Navigacija osoblja"
          nav={rail ? 'rail' : 'full'}
          actions={(
            <>
              <Button id="mode" size="sm" variant="ghost" icon aria-label="Promijeni način">{icon('M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z')}</Button>
              <Menu label="Alati" trigger={<Button id="more" size="sm" variant="ghost" icon aria-label="Više alata">{icon('M5 12h.01M12 12h.01M19 12h.01')}</Button>}>
                <MenuItem onSelect={() => window.__shell.selected.push('collapse')}>Skupi sve grupe</MenuItem>
              </Menu>
            </>
          )}
          search={{ label: 'Pretraga', shortcut: ['Mod', 'K'], onActivate: () => { window.__shell.searches += 1; } }}
          footer={(
            <AccountMenu
              collapsed={rail}
              labels={{ menu: 'Račun' }}
              user={{ name: 'Dževad Hodžić', sub: 'dzevad.hodzic@biblioteka-tuzla.ba', status: 'online' }}
              items={(
                <>
                  <MenuItem onSelect={() => window.__shell.selected.push('profile')}>Profil</MenuItem>
                  <MenuItem onSelect={() => window.__shell.selected.push('preferences')}>Postavke prikaza</MenuItem>
                  <MenuSeparator />
                  <MenuItem tone="danger" onSelect={() => window.__shell.selected.push('signout')}>Odjava</MenuItem>
                </>
              )}
            />
          )}
        >
          <NavItem href="#pregled" icon={icon('M3 12l9-9 9 9M5 10v10h14V10')} active>Pregled</NavItem>
          <NavItem href="#katalog" icon={icon('M4 19.5V4.5A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20')}>Katalog</NavItem>
          <NavItem href="#clanovi" icon={icon('M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 7a4 4 0 1 0 0 .01')}>Članovi</NavItem>
        </Sidebar>
      )}
    >
      <PageHeader size="display" eyebrow="Danas" title="Pregled" />
      <label htmlFor="note">Bilješka</label>
      <input id="note" className="uix-input" />
    </AppShell>
  );
}

function Harness() {
  if (view === 'quiet' || view === 'quiet-rail') return <QuietShell rail={view === 'quiet-rail'} />;
  if (view === 'nav' || view === 'nav-topbar') return <NavShell withTopbar={view === 'nav-topbar'} />;
  return (
    <AppShell
      id="shell"
      layout="viewport"
      sidebar={nav}
      topbar={view === 'topbar' ? <span id="topbar-content">Pretraga · Obavijesti</span> : undefined}
    >
      {view === 'record' ? <Record /> : <Overview />}
    </AppShell>
  );
}

createRoot(document.getElementById('root')!).render(<StrictMode><Harness /></StrictMode>);
