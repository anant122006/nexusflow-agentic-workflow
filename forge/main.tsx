import { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import {
  Layers,
  Sparkles,
  RefreshCw,
  LockKeyhole,
  GitFork,
  CircleCheck,
  RotateCcw,
  CircleAlert
} from 'lucide-react';
import { assess, type Ticket, type Plan } from './engine';
import { connect, askAgent } from './jira';
import { Review } from './Review';
import { Theme, Breakdown, Graph, LiveReview, readLocal, storeLocal } from './Workspace';
import { analyze } from './insights';
import { record, snapshot, type Event } from './rehearsal';
import { PlannerPanel } from './PlannerPanel';
import { capacityPlan } from './planner';
import './style.css';
const demo = import.meta.env.DEV;
const sample: Ticket[] = [
  'Fix duplicate payment processing bug',
  'Verify checkout functionality',
  'Fix user authentication failure',
  'Update API documentation',
  'Test order confirmation emails'
].map((title, i) => ({
  title,
  key: 'KAN-' + (i + 1),
  done: i >= 3,
  critical: i === 0 || i === 2,
  blockers: i === 1 ? ['KAN-1'] : []
}));
const chain = sample.map((row, i) => ({ ...row, blockers: i === 0 ? ['KAN-3'] : row.blockers }));
const incident: Ticket[] = [
  'Fix invoice rounding',
  'Repair token refresh',
  'Repair card authorization',
  'Verify refunds',
  'Test wallet checkout',
  'Verify order history',
  'Confirm webhooks',
  'Run mobile smoke test'
].map((title, i) => ({
  title,
  key: 'OPS-' + (i + 1),
  done: i >= 6,
  critical: i === 0 || i === 2,
  blockers: i === 2 ? ['OPS-2'] : i === 3 || i === 4 ? ['OPS-3'] : []
}));
const cycle: Ticket[] = [
  { ...sample[0], blockers: ['KAN-2'] },
  sample[1],
  { ...sample[2], blockers: ['EXT-9'] }
];
type Source = Awaited<ReturnType<typeof connect>>;
function Card({ title, s }: { title: string; s: ReturnType<typeof assess> }) {
  const color = s.status === 'Blocked' ? 'red' : s.status === 'Checks passed' ? 'green' : 'neutral';
  return (
    <article>
      <header>
        <h2>{title}</h2>
        <b className={color}>{s.status}</b>
      </header>
      <div className="summary">
        <svg viewBox="0 0 100 100" width="98" height="98" aria-hidden="true">
          <circle cx="50" cy="50" r="42" />
          <circle
            cx="50"
            cy="50"
            r="42"
            pathLength="100"
            strokeDasharray={(s.score ?? 0) + ' 100'}
            transform="rotate(-90 50 50)"
          />
          <text x="50" y="56" textAnchor="middle">
            {s.score === null ? '—' : s.score + '%'}
          </text>
        </svg>
        <div>
          <strong>
            {s.total - s.open.length} of {s.total}
          </strong>{' '}
          complete
          <br />
          {s.critical.length} critical open
          <br />
          {s.blocked.length} blocking {s.blocked.length === 1 ? 'link' : 'links'}
        </div>
      </div>
    </article>
  );
}
function App() {
  const [budget, choose] = useState(2);
  const [undo, backup] = useState<Plan>();
  function changePlan(p: Plan) {
    withdraw();
    backup(plan);
    set(p);
    filterBy('All');
    note('');
  }

  const [source, setSource] = useState<Source>(),
    [id, select] = useState<string>(() => (demo ? readLocal('version', '1') : '')),
    [rows, show] = useState<Ticket[]>(),
    [plan, set] = useState<Plan>(() => (demo ? readLocal('plan', {}) : {})),
    [error, fail] = useState(''),
    [hint, note] = useState(''),
    [refresh, reload] = useState(0),
    [filter, filterBy] = useState('All');
  useEffect(() => {
    let active = true;
    async function init() {
      const s: Source = demo
        ? {
            project: '101',
            versions: [
              { id: '1', name: 'v1.0.0' },
              { id: '2', name: 'Dependency chain' },
              { id: '3', name: 'Payments · 8 issues' },
              { id: '4', name: 'Circular blockers' }
            ],
            load: async (id) =>
              ({ '1': sample, '2': chain, '3': incident, '4': cycle })[id] ?? sample
          }
        : await connect();
      if (active) {
        select((old) => (s.versions.some((v) => v.id === old) ? old : (s.versions[0]?.id ?? '')));
        setSource(s);
      }
    }
    init().catch((e) => {
      if (active) fail(String(e));
    });
    return () => {
      active = false;
    };
  }, [refresh]);
  useEffect(() => {
    if (!source || !id) return;
    let active = true;
    source
      .load(id)
      .then((data) => {
        if (active) show(data);
      })
      .catch((e) => {
        if (active) fail(String(e));
      });
    return () => {
      active = false;
    };
  }, [source, id]);
  const [history, update] = useState<Event[]>(() => (demo ? readLocal('events', []) : []));
  const [saved, mark] = useState(true);
  useEffect(() => {
    if (demo && id)
      mark(storeLocal('events', history) && storeLocal('version', id) && storeLocal('plan', plan));
  }, [history, id, plan]);
  const version = source?.versions.find((v) => v.id === id)?.name ?? id;

  const preview = snapshot(rows ?? [], plan);
  function act(step: Event['step']) {
    const event = {
      step,
      preview,
      version: source?.versions.find((v) => v.id === id)?.name ?? id,
      time: new Date().toISOString()
    };
    update((h) => record(h, event));
  }
  function withdraw() {
    if (history[0]?.step === 'Requested') act('Withdrawn');
  }
  function reset() {
    withdraw();
    backup(undefined);
    set({});
    note('');
    filterBy('All');
  }
  function clear() {
    reset();
    show(undefined);
    fail('');
  }
  function refreshRelease() {
    clear();
    setSource(undefined);
    reload((r) => r + 1);
  }
  const current = assess(rows ?? []),
    after = assess(rows ?? [], plan);
  const keys = (action: string) => Object.keys(plan).filter((key) => plan[key] === action);
  const changes = keys('resolve').length + keys('defer').length;
  const prompt =
    'Check project ID ' +
    source?.project +
    ' and version ID ' +
    id +
    '. Recommend an ordered plan for up to ' +
    budget +
    ' fixes using fixBudget. Explain remaining blockers.' +
    (keys('resolve').length ? ' Assume fixed: ' + keys('resolve').join(', ') + '.' : '') +
    (keys('defer').length ? ' Defer: ' + keys('defer').join(', ') + '.' : '');
  const visible = rows?.filter(
    (t) => filter === 'All' || (filter === 'Open' ? !t.done : !!plan[t.key])
  );
  return (
    <main>
      <header className="brand">
        <span>
          <Layers /> NexusFlow
        </span>
        <div className="tools">
          <Theme />
          <small>
            <LockKeyhole size={14} />
            {demo ? 'Sample data' : 'Jira · Read only'}
          </small>
        </div>
      </header>
      <header className="heading">
        <h1>Release rehearsal</h1>
        <div className="tools">
          {id && source && (
            <select
              aria-label="Version"
              value={id}
              onChange={(e) => {
                clear();
                select(e.target.value);
              }}
            >
              {source.versions.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.name}
                </option>
              ))}
            </select>
          )}
          <button
            aria-label="Refresh release"
            title="Reload Jira and clear preview"
            onClick={refreshRelease}
          >
            <RefreshCw />
          </button>
        </div>
      </header>
      {error ? (
        <section>
          <p role="alert">{error}</p>
          <button onClick={refreshRelease}>Retry release</button>
        </section>
      ) : source && !source.versions.length ? (
        <p>No unreleased versions. Create one in Jira, then refresh.</p>
      ) : !rows ? (
        <p role="status">Loading release…</p>
      ) : (
        <>
          <section aria-live="polite">
            <Card title="Current release" s={current} />
            <Card title="What-if preview" s={after} />
          </section>
          <aside>
            <header>
              <span>
                <GitFork />{' '}
                {after.blocked.length ? 'Blocking dependencies' : 'No visible blocking links'}
              </span>
              <button
                className="primary"
                onClick={async () => {
                  if (demo) {
                    const suggestion = capacityPlan(rows, budget);
                    note(
                      'Local rules · ' +
                        analyze(rows, plan).steps.join(' ') +
                        (suggestion.order.length
                          ? ' Suggested order from baseline: ' + suggestion.order.join(' → ') + '.'
                          : '')
                    );
                    return;
                  }
                  try {
                    await askAgent(prompt);
                    note('Review the prompt in Rovo chat.');
                  } catch {
                    note(
                      'Open NexusFlow Release Guardian in Rovo and paste this prompt: ' + prompt
                    );
                  }
                }}
              >
                <Sparkles />
                {demo ? 'Explain preview' : 'Ask Rovo'}
              </button>
            </header>
            <Graph links={after.blocked} plan={plan} />
            {hint && <p role="status">{hint}</p>}
          </aside>
          <PlannerPanel
            rows={rows}
            plan={plan}
            budget={budget}
            choose={(n) => {
              choose(n);
              note('');
            }}
            apply={changePlan}
          />
          <Breakdown rows={rows} plan={plan} version={version} demo={demo} budget={budget} />
          <div className="panel">
            <header>
              <h2>Release scope</h2>
              <div className="tools">
                <select
                  aria-label="Filter issues"
                  value={filter}
                  onChange={(e) => filterBy(e.target.value)}
                >
                  {['All', 'Open', 'Changed'].map((x) => (
                    <option key={x} value={x}>
                      {x} issues
                    </option>
                  ))}
                </select>
                {undo && (
                  <button
                    onClick={() => {
                      withdraw();
                      set(undo);
                      backup(undefined);
                      note('');
                      filterBy('All');
                    }}
                  >
                    Undo preview
                  </button>
                )}
                <button disabled={!changes} onClick={reset}>
                  <RotateCcw /> Reset preview
                </button>
              </div>
            </header>
            {!visible?.length && (
              <p>{rows.length ? 'No matching issues.' : 'No visible issues in this version.'}</p>
            )}
            {visible?.map((t) => (
              <div className="row" key={t.key}>
                <code>{t.key}</code>
                <div>
                  {t.title}{' '}
                  {t.critical && !t.done && (
                    <small className="critical">
                      <CircleAlert size={14} /> Critical
                    </small>
                  )}
                </div>
                {t.done ? (
                  <span className="done">
                    <CircleCheck />
                    Done
                  </span>
                ) : (
                  <select
                    aria-label={t.key}
                    value={plan[t.key] ?? ''}
                    onChange={(e) => {
                      note('');
                      withdraw();
                      backup(undefined);
                      set({ ...plan, [t.key]: e.target.value as Plan[string] });
                    }}
                  >
                    <option value="">Keep open</option>
                    <option value="resolve">Assume fixed</option>
                    <option value="defer">Defer</option>
                  </select>
                )}
              </div>
            ))}
          </div>
          {!saved && (
            <p role="alert">Browser storage unavailable. Export history before leaving.</p>
          )}
          {!demo && <LiveReview key={id} rows={rows} versionId={id} changes={changes} />}
          {demo && <Review history={history} preview={preview} act={act} />}
          <footer>
            {changes} simulated changes · Jira stays unchanged. Refresh clears this preview.
            Completion counts done issues in scope. Checks use visible issues, standard “is blocked
            by” links and Highest, Critical or Blocker priorities.
          </footer>
        </>
      )}
    </main>
  );
}
createRoot(document.getElementById('root')!).render(<App />);
