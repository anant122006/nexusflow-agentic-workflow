import { it, expect } from 'vitest';
import { impact, record, snapshot, type Event } from './rehearsal';
const links = [
  { needs: 'a', key: 'b' },
  { needs: 'b', key: 'c' }
];
it('traces indirect dependencies', () =>
  expect(impact(links, 'a')).toEqual({ affected: ['b', 'c'], cycle: false }));
it('stops on a cycle', () =>
  expect(impact([...links, { needs: 'c', key: 'a' }], 'a').cycle).toBe(true));
const rows = [
  { key: 'a', title: 'a', critical: true, done: false, blockers: [] },
  { key: 'b', title: 'b', critical: false, done: true, blockers: [] }
];
const request: Event = {
  step: 'Requested',
  time: 'now',
  version: '1',
  preview: snapshot(rows, { a: 'resolve' })
};
const approve: Event = { ...request, step: 'Approved' };
it('prevents double approval', () => {
  const h = record([request], approve);
  expect(h).toHaveLength(2);
  expect(record(h, approve)).toBe(h);
});
it('rejects stale approval after edit', () =>
  expect(record(record([request], { ...request, step: 'Withdrawn' }), approve)[0].step).toBe(
    'Withdrawn'
  ));
it('requires the same version', () =>
  expect(record([request], { ...approve, version: '2' })).toHaveLength(1));
it('holds a 100% preview with deferred critical work', () => {
  const preview = snapshot(rows, { a: 'defer' });
  expect(preview.score).toBe(100);
  expect(record([{ ...request, preview }], { ...approve, preview })).toHaveLength(1);
});
