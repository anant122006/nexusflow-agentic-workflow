import { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { assess, type Ticket, type Plan } from './engine';
import { connect } from './jira';
import './style.css';
const demo = import.meta.env.DEV;
const sample: Ticket[] = [
  'Fix duplicate payment',
  'Verify checkout',
  'Publish release notes',
  'Review refund policy',
  'Test receipt emails'
].map((title, i) => ({
  title,
  key: 'PAY-' + (41 + i),
  done: i > 1,
  critical: i === 0,
  blockers: i === 1 ? ['PAY-41'] : []
}));
type Source = Awaited<ReturnType<typeof connect>>;
function Card({ title, data }: { title: string; data: ReturnType<typeof assess> }) {
  return (
    <article>
      <header>
        {title}
        <b>{data.status}</b>
      </header>
      <strong>{data.score === null ? '—' : data.score + '%'}</strong> complete
      <progress max="100" value={data.score ?? 0} />
      <div>
        {data.total} in scope · {data.critical.length} critical open · {data.blocked.length}{' '}
        blocking links
      </div>
      {data.blocked.map((b) => (
        <p key={b.key + b.needs}>
          {b.key} needs {b.needs}
        </p>
      ))}
    </article>
  );
}
function App() {
  const [source, setSource] = useState<Source>();
  const [id, select] = useState('');
  const [rows, show] = useState<Ticket[]>();
  const [plan, set] = useState<Plan>({});
  const [error, fail] = useState('');
  useEffect(() => {
    (demo
      ? Promise.resolve({ versions: [{ id: '1', name: 'Checkout 2.4' }], load: async () => sample })
      : connect()
    )
      .then((s) => {
        setSource(s);
        select(s.versions[0]?.id ?? '');
      })
      .catch((e) => fail(String(e)));
  }, []);
  useEffect(() => {
    if (!id || !source) return;
    let active = true;
    show(undefined);
    set({});
    fail('');
    source
      .load(id)
      .then((r) => {
        if (active) show(r);
      })
      .catch((e) => {
        if (active) fail(String(e));
      });
    return () => {
      active = false;
    };
  }, [id, source]);
  return (
    <main>
      <header>
        <small>NEXUSFLOW / RELEASE GUARDIAN</small>
        <b>{demo ? 'Sample data' : 'Jira · Read only'}</b>
      </header>
      <h1>Release rehearsal</h1>
      <p>
        Preview scope changes without editing Jira. Completion counts done issues. Critical
        priorities and blocking links are checked separately.
      </p>
      {error && <p role="alert">{error}</p>}
      {source && !source.versions.length && (
        <p>Create an unreleased version in this project to begin.</p>
      )}
      {id && (
        <header>
          <select aria-label="Version" value={id} onChange={(e) => select(e.target.value)}>
            {source?.versions.map((v) => (
              <option key={v.id} value={v.id}>
                {v.name}
              </option>
            ))}
          </select>
          <button onClick={() => set({})}>Reset preview</button>
        </header>
      )}
      {rows ? (
        <>
          <section aria-live="polite">
            <Card title="Current release" data={assess(rows)} />
            <Card title="What if…" data={assess(rows, plan)} />
          </section>
          <h2>Release scope</h2>
          {!rows.length && <p>No visible issues in this version.</p>}
          {rows.map((r) => (
            <header className="row" key={r.key}>
              <div>
                <small>
                  {r.key} {r.critical ? ' · Critical' : ''}
                </small>
                <br />
                {r.title}
              </div>
              {r.done ? (
                'Done'
              ) : (
                <select
                  aria-label={r.key}
                  value={plan[r.key] ?? ''}
                  onChange={(e) =>
                    set({ ...plan, [r.key]: (e.target.value || undefined) as Plan[string] })
                  }
                >
                  <option value="">Keep open</option>
                  <option value="resolve">Assume fixed</option>
                  <option value="defer">Defer</option>
                </select>
              )}
            </header>
          ))}
          <p>
            Based on visible issues and standard “is blocked by” links. Critical priorities include
            Highest, Critical and Blocker. Check custom workflows separately.
          </p>
        </>
      ) : (
        !error && (!source || id) && <p>Loading release…</p>
      )}
    </main>
  );
}
createRoot(document.getElementById('root')!).render(<App />);
