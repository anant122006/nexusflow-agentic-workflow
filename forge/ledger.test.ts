import { it, expect } from 'vitest';
import { transition, fingerprint } from './ledger';
import { report, analyze } from './insights';
import { briefing } from './src/brief';
const a = { key: 'KAN-1', done: false, title: 'Pay', critical: true, blockers: [] };
const b = { ...a, key: 'KAN-2', critical: false, blockers: ['KAN-1'] };
const h = [transition([], 'Requested', 'alice', 0, true)];
it('rejects self approval', () =>
  expect(() => transition(h, 'Approved', 'alice', 1, true)).toThrow());
it('rejects stale requests', () =>
  expect(() => transition(h, 'Approved', 'bob', 0, true)).toThrow());
it('blocks unresolved work', () =>
  expect(() => transition(h, 'Approved', 'bob', 1, false)).toThrow());
it('requires the requester to withdraw', () =>
  expect(() => transition(h, 'Withdrawn', 'bob', 1, true)).toThrow());
it('cannot approve twice', () => {
  const accepted = transition(h, 'Approved', 'bob', 1, true);
  expect(() => transition([accepted, ...h], 'Approved', 'bob', 2, true)).toThrow();
});
it('preserves the snapshot across order but invalidates on edits', async () => {
  expect(await fingerprint([a, b])).toEqual(await fingerprint([b, a]));
  expect(await fingerprint([a])).not.toEqual(await fingerprint([{ ...a, updated: 'later' }]));
});
it('does not give green status for deferred critical work', () => {
  const r = analyze([a, { ...b, blockers: [], done: true }], { 'KAN-1': 'defer' });
  expect(r.s.score).toBe(100);
  expect(r.level).toBe('High');
});
it('reports both states', () => {
  const txt = report('1', [a, b], { 'KAN-1': 'resolve', 'KAN-2': 'resolve' }, true);
  expect(txt).toContain('KAN-1 blocks KAN-2');
  expect(txt).toContain('Checks passed');
  expect(txt).toContain('OFFLINE SAMPLE');
});
it('Rovo prioritizes a prerequisite and its downstream impact', () => {
  expect(
    briefing([a, b], { projectId: '1', versionId: '1' }).current.recommendedActions[0]
  ).toContain('KAN-2');
});
