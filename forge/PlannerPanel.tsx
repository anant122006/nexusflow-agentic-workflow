import { useMemo, useState } from 'react';
import { Route, ArrowRight } from 'lucide-react';
import { capacityPlan } from './planner';
import type { Ticket, Plan } from './engine';
export function PlannerPanel({
  rows,
  plan,
  budget,
  choose,
  apply
}: {
  rows: Ticket[];
  plan: Plan;
  budget: number;
  choose: (b: number) => void;
  apply: (p: Plan) => void;
}) {
  const suggestion = useMemo(() => capacityPlan(rows, budget), [rows, budget]);
  const [detail, setDetail] = useState(false);
  if (!rows.some((t) => !t.done)) return null;
  const { method, order, examined, unblocked, links, critical, percent, status, external } =
    suggestion;
  const same = rows.every((t) =>
    !t.done ? (plan[t.key] || undefined) === suggestion.plan[t.key] : true
  );
  const any = Object.values(plan).some(Boolean);
  return (
    <div className="panel planner">
      <header>
        <span>
          <Route size={22} />
          <h2>What can we fix today?</h2>
        </span>
        <div className="tools" role="group" aria-label="Fix budget">
          <small>Fix budget</small>
          {[1, 2, 3].map((n) => (
            <button
              key={n}
              aria-label={n + ' ' + (n === 1 ? 'fix' : 'fixes')}
              aria-pressed={budget === n}
              onClick={() => choose(n)}
            >
              {n}
            </button>
          ))}
        </div>
      </header>
      <div aria-live="polite">
        {order.length ? (
          <>
            <div className="steps">
              {order.map((key, i) => (
                <div className="step" key={key}>
                  {i > 0 && <ArrowRight size={16} />}
                  <div>
                    <strong>{key}</strong>
                    <small>{rows.find((t) => t.key === key)?.title}</small>
                  </div>
                </div>
              ))}
            </div>
            <div className="gain">
              {critical} critical fixed · {unblocked} issues freed during the sequence · {links}{' '}
              links cleared
            </div>
            <p>
              Projected completion <strong>{percent}%</strong> · {status} · {suggestion.remaining}{' '}
              open
            </p>
          </>
        ) : (
          <p>No feasible first fix. Check for external prerequisites or circular links.</p>
        )}
        {external.length > 0 && (
          <p className="warning">
            Outside this release: {external.join(', ')}. Verify these separately.
          </p>
        )}
      </div>
      <header>
        <button aria-expanded={detail} onClick={() => setDetail(!detail)}>
          {method} · {examined} {method === 'Exact' ? 'sets' : 'candidates'} checked
        </button>
        {order.length > 0 && (
          <button className="primary" disabled={same} onClick={() => apply(suggestion.plan)}>
            {same ? 'Preview applied' : any ? 'Replace preview' : 'Preview fixes'}
            <ArrowRight />
          </button>
        )}
      </header>
      {detail && (
        <p>
          Starts from the current release. An issue counts as freed when its last prerequisite
          clears, even if it is fixed later in the sequence. Each fix costs one slot. Only issues
          with cleared prerequisites can be selected. Rank by critical fixes, then issues freed,
          then blocking links cleared, then total fixes.{' '}
          {method === 'Exact'
            ? 'All feasible sets within this budget were compared.'
            : 'Large release. The best next step is selected at each turn and may miss a better combination.'}{' '}
          Effort estimates and hidden Jira links are excluded.
        </p>
      )}
    </div>
  );
}
