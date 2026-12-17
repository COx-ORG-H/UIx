/* Harness for the notice goldens (TENSOR HAR-5541): every tone of Alert and Note, ErrorSummary and
 * ConflictNotice. The box stays neutral and the icon carries the tone. Bundled by build.mjs from
 * source for tests/visual/notices.spec.mjs. */
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { Alert, Button, ConflictNotice, ErrorSummary, Note } from '../../packages/react/src/index.js';

const TONES = ['info', 'success', 'warning', 'danger'] as const;

function Harness() {
  return (
    <>
      <section id="alerts" aria-label="Alerts">
        {TONES.map((tone) => (
          <Alert key={tone} tone={tone} title={`Title of the ${tone} notice`} onDismiss={() => {}} actions={<Button size="sm">Open</Button>}>
            One sentence that says what happened and what to do next.
          </Alert>
        ))}
        <Alert tone="warning">A message without a title stands on its icon's line.</Alert>
        <Alert title="No tone">Nothing needs doing here, so no icon.</Alert>
      </section>
      <section id="notes" aria-label="Notes">
        {TONES.map((tone) => <Note key={tone} tone={tone}>A {tone} note inside running text.</Note>)}
      </section>
      <section id="summary" aria-label="Error summary">
        <ErrorSummary
          autoFocus={false}
          title={<>There are <strong>2 errors</strong> in this form</>}
          errors={[{ target: 'a', message: 'Enter a title' }, { target: 'b', message: 'Choose a priority' }]}
        />
        <ConflictNotice
          base={{ title: 'VPN', priority: 'P3' }}
          yours={{ title: 'VPN down', priority: 'P3' }}
          theirs={{ title: 'VPN', priority: 'P2' }}
          changedBy="Alex Novak"
          changedAt="14:02"
          onReload={() => {}}
        />
      </section>
    </>
  );
}

createRoot(document.getElementById('root')!).render(<StrictMode><Harness /></StrictMode>);
