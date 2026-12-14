import { expect, it, vi, beforeEach } from 'vitest';
import { handler } from './src/reviews';
import { fingerprint } from './ledger';
const { rows, records } = vi.hoisted(() => ({
  rows: [{ key: 'KAN-1', title: 'Sample', done: true, critical: false, blockers: [] }],
  records: new Map()
}));
vi.mock('./src/index', () => ({ loadRelease: async () => rows }));
vi.mock('@forge/kvs', () => ({
  WhereConditions: { beginsWith: (s: string) => s },
  kvs: {
    query: () => ({
      where: (_: string, prefix: string) => ({
        limit: () => ({
          getMany: async () => ({
            results: [...records]
              .filter(([k]) => k.startsWith(prefix))
              .map(([, value]) => ({ value }))
          })
        })
      })
    }),
    set: async (key: string, value: unknown, options: { keyPolicy: string }) => {
      if (options.keyPolicy !== 'FAIL_IF_EXISTS' || records.has(key)) throw Error('Conflict');
      records.set(key, value);
    }
  }
}));
beforeEach(() => records.clear());
async function call(accountId: string, step?: string, revision = 0, digest?: string) {
  return handler(
    {
      call: {
        functionKey: 'review',
        payload: {
          step,
          revision,
          versionId: '2',
          actor: 'fake',
          digest: digest ?? (await fingerprint(rows))
        }
      },
      context: { accountId: 'fake', extension: { project: { id: '1' } } }
    },
    { principal: { accountId } }
  );
}
it('uses the Forge principal, persists decisions and rejects own approval', async () => {
  await call('one', 'Requested');
  await expect(call('one', 'Approved', 1)).rejects.toThrow();
  await call('two', 'Approved', 1);
  expect(await call('one')).toMatchObject({
    entries: [{ step: 'Approved' }, { step: 'Requested' }]
  });
  expect(JSON.stringify([...records])).not.toContain('Sample');
});
it('refuses stale snapshots and missing principals', async () => {
  await expect(call('one', 'Requested', 0, 'stale')).rejects.toThrow();
  await expect(call('', 'Requested')).rejects.toThrow();
  expect(records.size).toBe(0);
});
it('only accepts one concurrent review outcome', async () => {
  await call('one', 'Requested');
  const results = await Promise.allSettled([
    call('two', 'Approved', 1),
    call('three', 'Rejected', 1)
  ]);
  expect(results.filter((r) => r.status === 'fulfilled')).toHaveLength(1);
  expect(records.size).toBe(2);
});
