import { StrictMode, useState } from 'react';
import { createRoot } from 'react-dom/client';
import {
  AsOf,
  Field,
  Fieldset,
  FormGrid,
  Input,
  NotificationCenter,
  QrCode,
  SaveStatus,
  TaskChecklist,
} from '../../packages/react/src/index.js';

const params = new URLSearchParams(location.search);
const view = params.get('case') ?? 'wave';
const NOW = new Date('2027-03-17T12:00:00Z');
const QR_30 = 'https://hausx.ba/n/abc12345678';

function WaveHarness() {
  const [lastAction, setLastAction] = useState('none');
  const [notifStatus, setNotifStatus] = useState<'idle' | 'error'>('idle');
  const [selectedNotif, setSelectedNotif] = useState('none');

  return (
    <>
      <h1>Cross-portfolio 2.85.0 wave</h1>

      <section aria-labelledby="h-asof">
        <h2 id="h-asof">AsOf</h2>
        <div id="asof-fresh"><AsOf date="2027-03-13" now={NOW} /></div>
        <div id="asof-stale"><AsOf date="2027-03-01" now={NOW} /></div>
        <div id="asof-none"><AsOf date={null} now={NOW} /></div>
      </section>

      <section aria-labelledby="h-save">
        <h2 id="h-save">SaveStatus queued</h2>
        <SaveStatus id="save-queued" state="queued" queuedCount={3} delay={0} />
      </section>

      <section aria-labelledby="h-form">
        <h2 id="h-form">Fieldset and FormGrid</h2>
        <Fieldset legend="Ugovor" description="Osnovni podaci o ugovoru.">
          <FormGrid id="form-grid" columns={2}>
            <FormGrid.Item>
              <Field label="Vrsta ugovora"><Input id="f-1" defaultValue="Neodređeno" /></Field>
            </FormGrid.Item>
            <FormGrid.Item>
              <Field label="Radno vrijeme"><Input id="f-2" defaultValue="Puno" /></Field>
            </FormGrid.Item>
            <FormGrid.Item span="full">
              <Field label="Napomena"><Input id="f-3" defaultValue="Bez napomene" /></Field>
            </FormGrid.Item>
            <FormGrid.Item span={3}>
              <Field label="Komentar"><Input id="f-4" defaultValue="Clamped to 2 columns" /></Field>
            </FormGrid.Item>
          </FormGrid>
        </Fieldset>
      </section>

      <section aria-labelledby="h-checklist">
        <h2 id="h-checklist">TaskChecklist</h2>
        <output id="checklist-last">{lastAction}</output>
        <TaskChecklist
          id="task-checklist"
          progress="1 of 2 complete, 1 overdue"
          onAction={(id, action) => setLastAction(`${id}:${action}`)}
          tasks={[
            {
              id: 't1',
              title: 'Collect signed contract',
              stateLabel: 'In progress',
              tone: 'info',
              assignee: 'Amra Hodžić',
              dueLabel: '18.11.2026',
              overdue: true,
              evidenceLabel: 'contract_signed_2026_11_18_archive_final_v2_unsigned_copy.pdf',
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
            },
          ]}
        />
      </section>

      <section aria-labelledby="h-notif">
        <h2 id="h-notif">NotificationCenter</h2>
        <output id="notif-selected">{selectedNotif}</output>
        <div style={{ display: 'flex', gap: 'var(--uix-space-3)', alignItems: 'center' }}>
          <NotificationCenter
            id="notif-center"
            count={120}
            status={notifStatus}
            items={notifStatus === 'error' ? [] : [
              { id: 'n1', title: 'Leave request approved', time: '5 min ago', unread: true, href: '#leave-1' },
              { id: 'n2', title: 'Payroll slip ready', time: '2 h ago', unread: false },
            ]}
            onItemSelect={(item) => setSelectedNotif(item.id)}
            onMarkAllRead={() => setSelectedNotif('all-read')}
            onRetry={() => setNotifStatus('idle')}
          />
          <button
            id="notif-toggle-error"
            type="button"
            className="uix-btn uix-btn--secondary uix-btn--sm"
            onClick={() => setNotifStatus((s) => (s === 'error' ? 'idle' : 'error'))}
          >
            Toggle error
          </button>
        </div>
      </section>
    </>
  );
}

function QrPrintHarness() {
  return (
    <section aria-labelledby="h-qr">
      <h1 id="h-qr">QR 25 mm print verification</h1>
      <QrCode id="qr-25mm" value={QR_30} errorCorrection="M" size="25mm" label="QR code: HAUSx notice" />
    </section>
  );
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>{view === 'qr-print' ? <QrPrintHarness /> : <WaveHarness />}</StrictMode>,
);
