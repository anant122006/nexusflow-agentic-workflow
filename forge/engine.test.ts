import { test, expect } from 'vitest';
import { assess } from './engine';
import { normalize } from './jira';
const a = { key: 'A', title: 'Payment', done: false, critical: true, blockers: [] };
const b = { ...a, key: 'B', critical: false, blockers: ['A'] };
test('a deferred prerequisite still blocks shipping', () =>
  expect(assess([a, b], { A: 'defer' }).status).toBe('Blocked'));
test('fixing prerequisite unblocks review without mutating source', () => {
  expect(assess([a, b], { A: 'resolve' })).toMatchObject({ score: 50, status: 'Review' });
  expect(assess([a, b])).toMatchObject({ score: 0, status: 'Blocked' });
});
test('empty scope is not ready', () => expect(assess([a], { A: 'defer' }).score).toBeNull());
test('completed scope passes', () =>
  expect(assess([a, b], { A: 'resolve', B: 'resolve' }).status).toBe('Checks passed'));
test('external prerequisite remains visible', () => expect(assess([b]).blocked).toHaveLength(1));
test('parse standard Jira links', () =>
  expect(
    normalize({
      key: 'B',
      fields: {
        summary: 'Verify',
        status: { statusCategory: { key: 'new' } },
        priority: { name: 'Highest' },
        issuelinks: [{ type: { inward: 'is blocked by' }, inwardIssue: { key: 'A' } }]
      }
    })
  ).toMatchObject({ critical: true, blockers: ['A'] }));
