import { capacityPlan } from '../planner';
import { analyze } from '../insights';
import { type Ticket, type Plan } from '../engine';
export type Query = {
  projectId: string;
  versionId: string;
  resolve?: string;
  defer?: string;
  fixBudget?: string;
};
export function briefing(rows: Ticket[], input: Query) {
  const plan: Plan = {};
  const keys = new Set(rows.filter((r) => !r.done).map((r) => r.key));
  for (const action of ['resolve', 'defer'] as const) {
    for (const key of (input[action] || '')
      .toUpperCase()
      .split(/[\s,]+/)
      .filter(Boolean)) {
      if (!keys.has(key) || plan[key])
        throw Error('Use each open issue key in this version only once.');
      plan[key] = action;
    }
  }
  function summary(p: Plan) {
    const { s, steps, level } = analyze(rows, p);
    return {
      status: s.status,
      risk: level,
      recommendedActions: steps,
      deferredCritical: s.deferred.slice(0, 10).map((t) => t.key),
      completionPercent: s.score,
      inScope: s.total,
      open: s.open.length,
      criticalCount: s.critical.length,
      blockingLinks: s.blocked.length,
      criticalExamples: s.critical.slice(0, 10).map((t) => t.key),
      dependencyExamples: s.blocked.slice(0, 10),
      openExamples: s.open.slice(0, 10).map((t) => t.key)
    };
  }
  const pick = capacityPlan(rows, Number(input.fixBudget ?? 2));
  const { plan: unused, external, ...result } = pick;
  return {
    capacity: { ...result, external: external.slice(0, 10) },
    current: summary({}),
    simulation: Object.keys(plan).length ? summary(plan) : null
  };
}
