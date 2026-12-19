import { expect, it } from 'vitest';
import { analyze, report } from './insights';
import { briefing } from './src/brief';
import { capacityPlan } from './planner';
import { normalize } from './src/search';

const input = { projectId: '10001', versionId: '10002', fixBudget: '2' };
function sample() {
  return ['Payments', 'Checkout', 'Authentication', 'Docs', 'Email'].map((summary, i) =>
    normalize({
      key: 'KAN-' + (i + 1),
      fields: {
        summary,
        priority: { name: i === 0 || i === 2 ? 'Highest' : 'Medium' },
        status: { statusCategory: { key: i >= 3 ? 'done' : 'new' } },
        issuelinks: i === 1
          ? [{ type: { inward: 'is blocked by' }, inwardIssue: { key: 'KAN-1' } }]
          : []
      }
    })
  );
}
it('keeps the payment dependency visible across the dashboard, action and report after deferral', () => {
  const rows = sample();
  const plan = { 'KAN-1': 'defer' } as const;
  const { current, simulation } = briefing(rows, { ...input, defer: 'KAN-1' });
  expect(current).toMatchObject({ completionPercent: 40, criticalCount: 2, status: 'Blocked' });
  const { s } = analyze(rows, plan);
  expect(s).toMatchObject({ score: 50, status: 'Blocked', blocked: [{ needs: 'KAN-1', key: 'KAN-2' }] });
  expect(simulation).toMatchObject({
    completionPercent: s.score, status: s.status, deferredCritical: ['KAN-1'], dependencyExamples: s.blocked
  });
  const preview = report('v1.0.0', rows, plan, false).split('Simulated preview')[1];
  expect(preview).toContain('Critical deferred: KAN-1');
  expect(preview).toContain('KAN-1 blocks KAN-2');
});
it('leaves checkout open after two fixes and preserves the real snapshot', () => {
  const rows = sample();
  const before = structuredClone(rows);
  const { order, plan } = capacityPlan(rows, 2);
  expect(order).toEqual(['KAN-1', 'KAN-3']);
  const { s } = analyze(rows, plan);
  expect(s).toMatchObject({ score: 80, status: 'Review', blocked: [], critical: [] });
  const { simulation } = briefing(rows, { ...input, resolve: order.join(',') });
  expect(simulation).toMatchObject({
    completionPercent: s.score, status: s.status, openExamples: ['KAN-2'], blockingLinks: 0
  });
  const text = report('v1.0.0', rows, plan, false);
  expect(text).toContain('40% complete');
  expect(text).toContain('80% complete');
  expect(text).toContain('KAN-2 | Open | unchanged');
  expect(rows).toEqual(before);
});
