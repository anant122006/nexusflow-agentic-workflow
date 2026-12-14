import { assess, type Plan, type Ticket } from './engine';

type Outcome = { order: string[]; critical: number; links: number; unblocked: number };
export function capacityPlan(rows: Ticket[], budget: number) {
  if (!Number.isInteger(budget) || budget < 1 || budget > 3)
    throw Error('Choose a budget of 1, 2 or 3 fixes.');
  const open = rows
    .filter((t) => !t.done)
    .sort((a, b) => a.key.localeCompare(b.key, 'en', { numeric: true }));
  const done = new Set(rows.filter((t) => t.done).map((t) => t.key));
  const pending = new Map(open.map((t) => [t.key, t]));
  const dependencies = new Map<string, Set<string>>();
  const external = new Set<string>();
  const fanout = new Map<string, Set<string>>();
  for (const t of rows) {
    const needs = new Set(t.blockers.filter((k) => !done.has(k)));
    if (!needs.size) continue;
    dependencies.set(t.key, needs);
    for (const k of needs) {
      if (!pending.has(k)) external.add(k);
      if (!fanout.has(k)) fanout.set(k, new Set());
      fanout.get(k)!.add(t.key);
    }
  }
  const exact = open.length <= 24 && rows.length <= 250;
  let examined = 0;
  let best: Outcome = { order: [], critical: 0, links: 0, unblocked: 0 };
  function better(a: Outcome, b: Outcome) {
    return (
      a.critical - b.critical ||
      a.unblocked - b.unblocked ||
      a.links - b.links ||
      a.order.length - b.order.length
    );
  }
  const visited = new Set<string>();
  function walk(state: Outcome) {
    if (state.order.length >= budget) return;
    const selected = new Set(state.order);
    let next: Outcome | undefined;
    for (const t of open) {
      if (selected.has(t.key)) continue;
      const needs = dependencies.get(t.key);
      if (needs && [...needs].some((k) => !selected.has(k))) continue;
      const order = state.order.concat(t.key);
      // Equivalent sets have identical scores and future options.
      const key = JSON.stringify([...order].sort());
      if (visited.has(key)) continue;
      visited.add(key);
      examined++;
      let freed = 0;
      for (const child of fanout.get(t.key) ?? []) {
        if ([...dependencies.get(child)!].every((k) => k === t.key || selected.has(k))) freed++;
      }
      const candidate = {
        order,
        critical: state.critical + Number(t.critical),
        links: state.links + (fanout.get(t.key)?.size ?? 0),
        unblocked: state.unblocked + freed
      };
      if (better(candidate, best) > 0) best = candidate;
      if (exact) walk(candidate);
      else if (!next || better(candidate, next) > 0) next = candidate;
    }
    if (!exact && next) walk(next);
  }
  walk(best);
  const plan: Plan = Object.fromEntries(best.order.map((k) => [k, 'resolve']));
  const result = assess(rows, plan);
  return {
    budget,
    method: exact ? 'Exact' : 'Greedy',
    examined,
    ...best,
    external: [...external].sort(),
    status: result.status,
    remaining: result.open.length,
    percent: result.score,
    plan
  };
}
