import { capacityPlan } from './planner';
import { assess, type Ticket, type Plan } from './engine';
import { impact, cyclePath } from './rehearsal';
export function analyze(rows: Ticket[], plan: Plan = {}) {
  const s = assess(rows, plan);
  const roots = Array.from(new Set(s.blocked.map((b) => b.needs)));
  const blockers = new Set(s.blocked.map((b) => b.key));
  const first = roots.find((k) => !blockers.has(k)) ?? roots[0];
  const steps: string[] = [];
  if (!s.total) steps.push('Select a nonempty release before making a decision.');
  if (s.deferred.length)
    steps.push(
      'Restore critical work: ' +
        s.deferred
          .slice(0, 5)
          .map((t) => t.key)
          .join(', ') +
        '. Removing it from scope cannot clear this review.'
    );
  const cycle = cyclePath(s.blocked);
  if (cycle.length)
    steps.push(
      'Review the circular dependency: ' +
        cycle.slice(0, 8).join(' → ') +
        (cycle.length > 8 ? ' …' : '') +
        '.'
    );
  if (first && !cycle.includes(first)) {
    const path = impact(s.blocked, first);
    const action = path.cycle
      ? 'Break the dependency cycle at '
      : rows.some((t) => t.key === first)
        ? 'Resolve '
        : 'Check the external prerequisite ';
    steps.push(
      action +
        first +
        '. Downstream work: ' +
        path.affected.slice(0, 5).join(', ') +
        (path.affected.length > 5 ? ' and ' + (path.affected.length - 5) + ' more' : '') +
        '.'
    );
  }
  const critical = s.critical.filter((t) => t.key !== first);
  if (critical.length)
    steps.push(
      'Verify critical fixes for ' +
        critical
          .slice(0, 5)
          .map((t) => t.key)
          .join(', ') +
        '.'
    );
  if (s.open.length && !first && !s.critical.length)
    steps.push(
      'Finish ' +
        s.open
          .slice(0, 5)
          .map((t) => t.key)
          .join(', ') +
        ' before requesting approval.'
    );
  if (s.status === 'Checks passed')
    steps.push(
      Object.values(plan).some(Boolean)
        ? 'Confirm these assumptions in Jira before reviewing the actual release.'
        : 'Ask a second reviewer to verify test evidence and release scope.'
    );
  return {
    s,
    steps,
    level: !s.total ? 'Unknown' : s.status === 'Blocked' ? 'High' : s.open.length ? 'Review' : 'Low'
  };
}
export function report(version: string, rows: Ticket[], plan: Plan, demo: boolean, budget = 2) {
  const lines = [
    'NexusFlow | ' + version,
    demo ? 'OFFLINE SAMPLE' : 'Visible Jira issues only',
    new Date().toISOString()
  ];
  for (const [title, p] of [
    ['Current release', {}],
    ['Simulated preview', plan]
  ] as const) {
    const { s, steps, level } = analyze(rows, p);
    lines.push(
      '',
      title,
      s.status +
        ' · ' +
        level +
        ' risk · ' +
        (s.score === null ? 'No completion data' : s.score + '% complete'),
      s.total + ' in scope · ' + s.open.length + ' open',
      'Critical open: ' + (s.critical.map((t) => t.key).join(', ') || 'none'),
      'Critical deferred: ' + (s.deferred.map((t) => t.key).join(', ') || 'none'),
      ...s.blocked.map((b) => b.needs + ' blocks ' + b.key),
      ...steps
    );
  }
  const pick = capacityPlan(rows, budget);
  return [
    ...lines,
    '',
    'Capacity plan from current release · ' + budget + ' slots · ' + pick.method,
    pick.order.length ? pick.order.join(' -> ') : 'No feasible fix',
    pick.critical + ' critical fixed · ' + pick.unblocked + ' issues unblocked · ' + pick.status,
    'Assumes equal effort and visible dependencies only.',
    '',
    'Issues and assumptions',
    ...rows.map(
      (t) =>
        t.key +
        ' | ' +
        (t.done ? 'Done' : 'Open') +
        ' | ' +
        (plan[t.key] || 'unchanged') +
        ' | ' +
        t.title.replace(/[\r\n]/g, ' ')
    ),
    '',
    'This report does not authorize deployment.'
  ].join('\n');
}
export function saveFile(name: string, text: string, type = 'text/plain') {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}
