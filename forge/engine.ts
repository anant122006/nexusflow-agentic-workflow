export type Ticket = {
  key: string;
  title: string;
  updated?: string;
  done: boolean;
  critical: boolean;
  blockers: string[];
};
export type Plan = Record<string, 'resolve' | 'defer' | undefined>;
export function assess(rows: Ticket[], plan: Plan = {}) {
  const scope = rows.filter((r) => plan[r.key] !== 'defer');
  const resolved = new Set(
    rows.filter((r) => r.done || plan[r.key] === 'resolve').map((r) => r.key)
  );
  const open = scope.filter((r) => !resolved.has(r.key));
  const critical = open.filter((r) => r.critical);
  // Deferring a prerequisite never counts as completing it.
  const blocked = scope.flatMap((r) =>
    r.blockers.filter((k) => !resolved.has(k)).map((k) => ({ key: r.key, needs: k }))
  );
  const score = scope.length
    ? Math.floor((100 * (scope.length - open.length)) / scope.length)
    : null;
  const deferred = rows.filter((t) => !t.done && t.critical && plan[t.key] === 'defer');
  const status =
    score === null
      ? 'Empty scope'
      : critical.length || blocked.length || deferred.length
        ? 'Blocked'
        : open.length
          ? 'Review'
          : 'Checks passed';
  return { score, status, deferred, critical, blocked, open, total: scope.length };
}
