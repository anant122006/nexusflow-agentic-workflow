import { it, expect } from 'vitest';
import type { Ticket } from './engine';
import { capacityPlan } from './planner';
import { briefing } from './src/brief';
function row(key: string, critical = false, blockers: string[] = []): Ticket {
  return { key, critical, blockers, done: false, title: key };
}
const fork = [
  row('A', true),
  row('B'),
  row('C', true, ['B']),
  row('D', false, ['C']),
  row('E', false, ['C'])
];
it('chooses a prerequisite over the obvious critical fix when it clears more work', () => {
  expect(capacityPlan(fork, 1).order).toEqual(['A']);
  expect(capacityPlan(fork, 2)).toMatchObject({
    order: ['B', 'C'],
    critical: 1,
    unblocked: 3,
    links: 3,
    remaining: 3,
    status: 'Blocked'
  });
  expect(capacityPlan(fork, 3).critical).toBe(2);
});
it('never auto-resolves cycles or external prerequisites', () => {
  expect(
    capacityPlan([row('A', true, ['B']), row('B', false, ['A']), row('C', false, ['EXT'])], 3)
  ).toMatchObject({ order: [], external: ['EXT'], status: 'Blocked' });
});
it('does not count an issue as unblocked until both fixes are made', () => {
  const rows = [row('A'), row('B'), row('C', true, ['A', 'B'])];
  expect(capacityPlan(rows, 1).unblocked).toBe(0);
  expect(capacityPlan(rows, 2).unblocked).toBe(1);
});
it('allows completed prerequisites and rejects invalid budgets', () => {
  expect(capacityPlan([{ ...row('A'), done: true }, row('B', true, ['A'])], 1).order).toEqual([
    'B'
  ]);
  for (const b of [0, 4, NaN, 1.2]) expect(() => capacityPlan(fork, b)).toThrow();
});
it('labels large searches and keeps the results stable under input reordering', () => {
  const rows = Array.from({ length: 32 }, (_, i) => row('X-' + i, i === 29));
  expect(capacityPlan(rows, 2)).toMatchObject({ method: 'Greedy', order: ['X-29', 'X-0'] });
  expect(capacityPlan(rows, 2)).toEqual(capacityPlan([...rows].reverse(), 2));
});
it('keeps Rovo on the same budget and excludes Jira titles', () => {
  const r = briefing(
    fork.map((t) => ({ ...t, title: 'Secret' })),
    { projectId: '1', versionId: '2', fixBudget: '2' }
  );
  expect(r.capacity.order).toEqual(['B', 'C']);
  expect(JSON.stringify(r)).not.toContain('Secret');
});
// Independent oracle. Edges always point from a smaller index to a larger index,
// so a subset is feasible exactly when it contains all of its prerequisites.
it('matches brute force on 3,072 four-ticket DAG, priority and budget combinations', () => {
  const keys = ['A', 'B', 'C', 'D'];
  for (let edges = 0; edges < 64; edges++)
    for (let mask = 0; mask < 16; mask++) {
      let bit = 0;
      const rows = keys.map((k, i) =>
        row(
          k,
          !!(mask & (1 << i)),
          keys.slice(0, i).filter(() => edges & (1 << bit++))
        )
      );
      for (let budget = 1; budget <= 3; budget++) {
        let max = 0;
        for (let selected = 0; selected < 16; selected++) {
          const set = rows.filter((_, i) => selected & (1 << i));
          if (set.length > budget) continue;
          const fixed = (k: string) => set.some((t) => t.key === k);
          if (set.some((t) => !t.blockers.every(fixed))) continue;
          const score =
            1000 * set.filter((t) => t.critical).length +
            100 * rows.filter((t) => t.blockers.length && t.blockers.every(fixed)).length +
            10 * rows.flatMap((t) => t.blockers).filter(fixed).length +
            set.length;
          max = Math.max(max, score);
        }
        const p = capacityPlan(rows, budget);
        if (p.critical * 1000 + p.unblocked * 100 + p.links * 10 + p.order.length !== max)
          throw Error(JSON.stringify({ edges, mask, budget, p, max }));
      }
    }
});
import { cyclePath } from './rehearsal';
it('finds the actual circular path in a disconnected component', () => {
  expect(
    cyclePath([
      { needs: 'X', key: 'Y' },
      { needs: 'A', key: 'B' },
      { needs: 'B', key: 'A' }
    ])
  ).toEqual(['A', 'B', 'A']);
  expect(cyclePath([{ needs: 'A', key: 'A' }])).toEqual(['A', 'A']);
  expect(
    cyclePath([
      { needs: 'A', key: 'C' },
      { needs: 'B', key: 'C' }
    ])
  ).toEqual([]);
});
