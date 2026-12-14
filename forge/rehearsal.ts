import { assess, type Ticket, type Plan } from './engine';

type Link = { key: string; needs: string };
export function impact(links: Link[], root: string) {
  const next = new Map<string, Set<string>>();
  for (const { needs, key } of links) {
    if (!next.has(needs)) next.set(needs, new Set());
    next.get(needs)!.add(key);
  }
  const queue = [root],
    seen = new Set(queue);
  let cycle = false;
  for (const k of queue) {
    for (const child of next.get(k) ?? []) {
      if (child === root) cycle = true;
      if (!seen.has(child)) {
        seen.add(child);
        queue.push(child);
      }
    }
  }
  return { affected: queue.slice(1), cycle };
}

export function snapshot(rows: Ticket[], plan: Plan) {
  const result = assess(rows, plan);
  const changes = rows
    .filter((t) => plan[t.key])
    .map((t) => t.key + ' ' + (plan[t.key] === 'resolve' ? 'fixed' : 'deferred'))
    .join(', ');
  const deferredCritical = rows
    .filter((t) => t.critical && !t.done && plan[t.key] === 'defer')
    .map((t) => t.key);
  return {
    changes: changes || 'Original scope',
    status: result.status,
    score: result.score,
    deferredCritical
  };
}
export type Event = {
  step: 'Requested' | 'Approved' | 'Rejected' | 'Withdrawn';
  time: string;
  version: string;
  preview: ReturnType<typeof snapshot>;
};
export function record(history: Event[], event: Event) {
  const pending = history[0]?.step === 'Requested' ? history[0] : null;
  if (event.step === 'Requested') {
    if (pending) return history;
  } else {
    if (
      !pending ||
      pending.version !== event.version ||
      JSON.stringify(pending.preview) !== JSON.stringify(event.preview)
    )
      return history;
    if (
      event.step === 'Approved' &&
      (event.preview.status !== 'Checks passed' || event.preview.deferredCritical.length)
    )
      return history;
  }
  return [event, ...history];
}

// Iterative DFS keeps deep dependency chains off the JavaScript call stack.
// Return one real directed cycle, even when another component has an external root.
export function cyclePath(links: Link[]) {
  const edges = new Map<string, string[]>();
  for (const { needs, key } of links) {
    if (!edges.has(needs)) edges.set(needs, []);
    edges.get(needs)!.push(key);
  }
  const seen = new Set<string>(),
    active = new Map<string, number>();
  for (const root of edges.keys()) {
    if (seen.has(root)) continue;
    const stack = [{ key: root, i: 0 }];
    seen.add(root);
    active.set(root, 0);
    while (stack.length) {
      const top = stack[stack.length - 1];
      const target = edges.get(top.key)?.[top.i++];
      if (target === undefined) {
        active.delete(top.key);
        stack.pop();
        continue;
      }
      const start = active.get(target);
      if (start !== undefined) return [...stack.slice(start).map((s) => s.key), target];
      if (seen.has(target)) continue;
      active.set(target, stack.length);
      seen.add(target);
      stack.push({ key: target, i: 0 });
    }
  }
  return [];
}
