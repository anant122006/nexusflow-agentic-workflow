import { useState } from 'react';
import { ArrowRight, Download, History } from 'lucide-react';
import { impact, type Event } from './rehearsal';
import type { Plan } from './engine';

export function Dependencies({
  links,
  plan
}: {
  links: { key: string; needs: string }[];
  plan: Plan;
}) {
  const [chosen, choose] = useState('');
  const roots = Array.from(new Set(links.map((l) => l.needs)));
  if (!roots.length) return null;
  const selected = roots.includes(chosen) ? chosen : roots[0];
  const risk = impact(links, selected);
  return (
    <div className="dependencies">
      <div className="nodes">
        {roots.map((k) => (
          <button key={k} aria-pressed={k === selected} onClick={() => choose(k)}>
            {k}
            {plan[k] === 'defer' ? ' · Deferred' : ''}
          </button>
        ))}
      </div>
      <div className="edge">
        <code>{selected}</code> {plan[selected] === 'defer' ? 'still blocks' : 'blocks'}{' '}
        <ArrowRight />{' '}
        {links
          .filter((l) => l.needs === selected)
          .map((l) => (
            <code key={l.key}>{l.key}</code>
          ))}
      </div>
      <p>
        {risk.cycle ? 'Circular dependency detected. ' : ''}Downstream impact ·{' '}
        {risk.affected.join(', ') || 'Self-link'}
      </p>
    </div>
  );
}

export function Review({
  history,
  preview,
  act
}: {
  history: Event[];
  preview: Event['preview'];
  act: (step: Event['step']) => void;
}) {
  const pending = history[0]?.step === 'Requested';
  const eligible = preview.status === 'Checks passed' && !preview.deferredCritical.length;
  function download() {
    const url = URL.createObjectURL(
      new Blob([JSON.stringify(history, null, 2)], { type: 'application/json' })
    );
    const a = document.createElement('a');
    a.href = url;
    a.download = 'NexusFlow-demo-decisions.json';
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  return (
    <div className="panel review">
      <header>
        <h2>Review rehearsal</h2>
        <small>Local demo · No Jira changes</small>
      </header>
      <p>{preview.changes}</p>
      {!eligible && (
        <p className="warning">
          {preview.deferredCritical.length
            ? 'Critical work deferred: ' +
              preview.deferredCritical.join(', ') +
              '. Restore it before approval.'
            : 'Approval requires a nonempty scope with all work complete and no blocking links.'}
        </p>
      )}
      <div className="tools">
        {pending ? (
          <>
            <button disabled={!eligible} onClick={() => act('Approved')}>
              Approve preview
            </button>
            <button onClick={() => act('Rejected')}>Reject preview</button>
          </>
        ) : (
          <button
            className="primary"
            disabled={preview.status === 'Empty scope'}
            onClick={() => act('Requested')}
          >
            Request review
          </button>
        )}
        {history.length > 0 && (
          <button onClick={download}>
            <Download />
            Export history
          </button>
        )}
      </div>
      <small>
        Editing a pending preview withdraws the request. Export before closing or reloading this
        page.
      </small>
      {history.length > 0 && (
        <div aria-live="polite">
          <span>
            <History size={17} /> Decision history
          </span>
          {history.map((e, i) => (
            <div className="entry" key={history.length - i}>
              <strong>{e.step}</strong> · {e.version} · {e.preview.score ?? '—'}% ·{' '}
              {e.preview.status}
              <small>
                {new Date(e.time).toLocaleTimeString()} · {e.preview.changes}
              </small>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
