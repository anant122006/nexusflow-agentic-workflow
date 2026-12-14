import { useState, useEffect, useRef } from 'react';
import { Moon, Sun, Download } from 'lucide-react';
import { analyze, saveFile, report } from './insights';
import { type Ticket, type Plan } from './engine';
import { fingerprint, type Journal, type Step } from './ledger';
import { impact, cyclePath } from './rehearsal';
export function readLocal<T>(key: string, fallback: T): T {
  try {
    return JSON.parse(localStorage.getItem('nf3:' + key) ?? 'null') ?? fallback;
  } catch {
    return fallback;
  }
}
export function storeLocal(key: string, state: unknown) {
  try {
    localStorage.setItem('nf3:' + key, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}
export function Theme() {
  const [dark, toggle] = useState(() => readLocal('dark', false));
  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark);
    storeLocal('dark', dark);
  }, [dark]);
  return (
    <button
      aria-label={dark ? 'Light mode' : 'Dark mode'}
      title={dark ? 'Light mode' : 'Dark mode'}
      onClick={() => toggle(!dark)}
    >
      {dark ? <Sun /> : <Moon />}
    </button>
  );
}
export function Breakdown({
  rows,
  plan,
  version,
  budget,
  demo
}: {
  rows: Ticket[];
  plan: Plan;
  version: string;
  budget: number;
  demo: boolean;
}) {
  const { s, level, steps } = analyze(rows, plan);
  const risks = [
    ['Critical open', s.critical.map((t) => t.key)],
    ['Critical deferred', s.deferred.map((t) => t.key)],
    ['Blocked issues', Array.from(new Set(s.blocked.map((b) => b.key)))],
    ['Other open work', s.open.filter((t) => !t.critical).map((t) => t.key)]
  ] as const;
  return (
    <div className="panel breakdown">
      <header>
        <span>
          <h2>Preview risk</h2>
          <b className={level === 'High' ? 'red' : level === 'Low' ? 'green' : 'neutral'}>
            {level}
          </b>
        </span>
        <button
          onClick={() =>
            saveFile('NexusFlow-release.txt', report(version, rows, plan, demo, budget))
          }
        >
          <Download />
          Export report
        </button>
      </header>
      <div className="risks">
        {risks.map(([title, keys]) => (
          <div key={title}>
            <small>{title}</small>
            <strong>{keys.length}</strong>
            <small>
              {keys.slice(0, 3).join(', ')}
              {keys.length > 3 ? ' +' + (keys.length - 3) : ''}
            </small>
          </div>
        ))}
      </div>
      <div className="advice">
        <strong>Next step</strong> {steps[0]}
      </div>
      <details>
        <summary>How this verdict works</summary>
        {steps.slice(1).map((t) => (
          <p key={t}>{t}</p>
        ))}
        High risk means a critical issue is open or deferred, or a prerequisite remains unresolved.
        Other open work needs review. Counts can overlap. Completion alone cannot clear the checks.
      </details>
    </div>
  );
}
type Links = { key: string; needs: string }[];
export function Graph({ links, plan }: { links: Links; plan: Plan }) {
  const [choice, focus] = useState('');
  const keys = Array.from(new Set(links.flatMap((l) => [l.needs, l.key])));
  if (!keys.length) return <p>All visible dependencies are clear.</p>;
  const loop = cyclePath(links);
  const inbound = new Set(links.map((l) => l.key));
  const k = keys.includes(choice)
    ? choice
    : (loop[0] ?? keys.find((key) => !inbound.has(key)) ?? keys[0]);
  const upstream = links.filter((l) => l.key === k).map((l) => l.needs);
  const downstream = links.filter((l) => l.needs === k).map((l) => l.key);
  const { affected } = impact(links, k);
  const node = (key: string) => (
    <button key={key} aria-pressed={key === k} onClick={() => focus(key)}>
      {key}
      {plan[key] === 'defer' ? ' · Deferred' : ''}
    </button>
  );
  function line() {
    return (
      <svg aria-hidden="true" className="flow" viewBox="0 0 64 20">
        <path d="M1 10 H56" />
        <polygon points="51,4 63,10 51,16" />
      </svg>
    );
  }
  return (
    <div className="dependencies">
      {loop.length > 0 && <p className="cycle">Circular dependency · {loop.join(' → ')}</p>}
      <div className="graph">
        <div>
          <small>Prerequisites</small>
          {upstream.length ? upstream.map(node) : 'None'}
        </div>
        {upstream.length ? line() : <i />}
        <div>
          <small>Selected issue</small>
          {node(k)}
        </div>
        {downstream.length ? line() : <i />}
        <div>
          <small>Directly blocked</small>
          {downstream.length ? downstream.map(node) : 'None'}
        </div>
      </div>
      <div className="tools">
        <select aria-label="Focus dependency" value={k} onChange={(e) => focus(e.target.value)}>
          {keys.map((key) => (
            <option key={key}>{key}</option>
          ))}
        </select>
        <p aria-live="polite">Downstream impact · {affected.join(', ') || 'None'}</p>
      </div>
    </div>
  );
}
export function LiveReview({
  rows,
  versionId,
  changes
}: {
  rows: Ticket[];
  versionId: string;
  changes: number;
}) {
  const [journal, set] = useState<Journal>(),
    [error, fail] = useState(false),
    [busy, wait] = useState(false);
  const lock = useRef(false);
  async function submit(step?: Step) {
    if (lock.current) return;
    lock.current = true;
    wait(true);
    fail(false);
    try {
      const { invoke } = await import('@forge/bridge');
      const result = await invoke<Journal>('review', {
        versionId,
        digest: await fingerprint(rows),
        revision: journal?.entries[0]?.revision ?? 0,
        ...(step ? { step } : {})
      });
      set('body' in result ? result.body : result);
    } catch {
      fail(true);
      set(undefined);
    } finally {
      wait(false);
      lock.current = false;
    }
  }
  useEffect(() => {
    if (rows.length) void submit();
  }, []);
  const last = journal?.entries[0];
  const ready = analyze(rows).s.status === 'Checks passed';
  const action = (step: Step, label: string) => (
    <button
      disabled={busy || !!changes || (step === 'Approved' && !ready)}
      onClick={() => submit(step)}
    >
      {label}
    </button>
  );
  if (!rows.length) return null;
  return (
    <div className="panel review">
      <header>
        <h2>Jira snapshot review</h2>
        <button disabled={busy} onClick={() => submit()}>
          Refresh decisions
        </button>
      </header>
      <p>
        Peer review of the current Jira data only. Any change to the visible snapshot requires a new
        review. No tickets are edited.
      </p>
      {changes > 0 && <p className="warning">Reset preview to review actual Jira data.</p>}
      {error && (
        <p role="alert">Could not verify this snapshot. Refresh the release and check access.</p>
      )}
      {busy && <small>Checking Jira…</small>}
      {journal && (
        <>
          <div className="tools">
            {last?.step === 'Requested' ? (
              last.actor === journal.actor ? (
                <>
                  <small>Waiting for another reviewer</small>
                  {action('Withdrawn', 'Withdraw request')}
                </>
              ) : (
                <>
                  {action('Approved', 'Approve snapshot')}
                  {action('Rejected', 'Reject snapshot')}
                </>
              )
            ) : last?.step === 'Approved' ? (
              <b className="green">Snapshot approved</b>
            ) : (
              action('Requested', 'Request peer review')
            )}
            {!!last && (
              <button
                onClick={() =>
                  saveFile(
                    'NexusFlow-review.json',
                    JSON.stringify({ versionId, ...journal }, null, 2),
                    'application/json'
                  )
                }
              >
                Export history
              </button>
            )}
          </div>
          {journal.entries.map((e) => (
            <div className="entry" key={e.revision}>
              {e.step} · {e.actor === journal.actor ? 'You' : 'Reviewer ' + e.actor.slice(0, 8)} ·{' '}
              {new Date(e.time).toLocaleString()}
            </div>
          ))}
        </>
      )}
    </div>
  );
}
