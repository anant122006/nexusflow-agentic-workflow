import { it, expect, vi } from 'vitest';
import { search } from './src/search';
import { briefing } from './src/brief';
import { checkRelease } from './src/index';
import { connect, askAgent } from './jira';
const { requestJira, open } = vi.hoisted(() => ({ requestJira: vi.fn(), open: vi.fn() }));
vi.mock('@forge/api', () => ({ default: { asUser: () => ({ requestJira }) }, route: String.raw }));
vi.mock('@forge/bridge', () => ({
  requestJira,
  view: { getContext: async () => ({ extension: { project: { id: '12' } } }) },
  rovo: { open }
}));
const ids = { projectId: '12', versionId: '34' };
const reply = (body: unknown) => ({ ok: true, json: async () => body });
const item = {
  key: 'PAY-41',
  fields: {
    summary: 'Private summary',
    priority: { name: 'Highest' },
    status: { statusCategory: { key: 'new' } },
    issuelinks: []
  }
};
it('rejects invalid IDs before a Jira call', async () => {
  const post = vi.fn();
  await expect(search('12', '34 OR 1=1', post)).rejects.toThrow();
  expect(post).not.toHaveBeenCalled();
});
it('follows search cursors and deduplicates issues', async () => {
  const post = vi
    .fn()
    .mockResolvedValueOnce({ issues: [item], nextPageToken: 'next' })
    .mockResolvedValueOnce({ issues: [item, { ...item, key: 'PAY-42' }] });
  expect(await search('12', '34', post)).toHaveLength(2);
  expect(JSON.parse(post.mock.calls[1][0])).toMatchObject({
    nextPageToken: 'next',
    jql: 'project = 12 AND fixVersion = 34 ORDER BY key'
  });
});
it('stops repeating cursors', async () => {
  await expect(
    search('12', '34', async () => ({ issues: [], nextPageToken: 'x' }))
  ).rejects.toThrow(/Repeated/);
});
it('rejects partial search results', async () => {
  await expect(search('12', '34', async () => ({ issues: [], isLast: false }))).rejects.toThrow(
    /Incomplete/
  );
});
it('keeps agent output separate from Jira and excludes summaries', async () => {
  requestJira
    .mockResolvedValueOnce(reply({ projectId: 12 }))
    .mockResolvedValueOnce(reply({ issues: [item] }));
  const result = await checkRelease({ ...ids, resolve: 'pay-41' });
  expect(result.current.status).toBe('Blocked');
  expect(result.simulation?.status).toBe('Checks passed');
  expect(JSON.stringify(result)).not.toContain('Private summary');
});
it('rejects cross-project versions', async () => {
  requestJira.mockResolvedValueOnce(reply({ projectId: 91 }));
  await expect(checkRelease(ids)).rejects.toThrow(/unreleased/);
});
it('rejects denied Jira requests', async () => {
  requestJira.mockResolvedValueOnce({ ok: false, status: 403 });
  await expect(checkRelease(ids)).rejects.toThrow(/Cannot read/);
});
it('rejects ambiguous or unknown simulation keys', async () => {
  const rows = await search('12', '34', async () => ({ issues: [item] }));
  expect(() => briefing(rows, { ...ids, resolve: 'PAY-41', defer: 'PAY-41' })).toThrow();
  expect(() => briefing(rows, { ...ids, resolve: 'PAY-400' })).toThrow();
});
it('filters released versions, checks membership and opens the registered agent', async () => {
  requestJira
    .mockResolvedValueOnce(reply([{ id: '34' }, { id: '35', released: true }]))
    .mockResolvedValueOnce(reply({ issues: [item] }));
  const s = await connect();
  expect(s.versions).toHaveLength(1);
  await expect(s.load('35')).rejects.toThrow();
  expect(await s.load('34')).toHaveLength(1);
  await askAgent('test');
  expect(open).toHaveBeenCalledWith(
    expect.objectContaining({ agentKey: 'nexusflow-guardian', prompt: 'test' })
  );
});

it('times out a stuck release list, ignores late data and allows a fresh connection', async () => {
  vi.useFakeTimers();
  try {
    let finish!: (result: ReturnType<typeof reply>) => void;
    requestJira.mockReturnValueOnce(new Promise((resolve) => { finish = resolve; }));
    const pending = expect(connect()).rejects.toThrow(/Jira release list timed out/);
    await vi.advanceTimersByTimeAsync(20_000);
    await pending;
    requestJira.mockResolvedValueOnce(reply([{ id: '34' }]));
    const fresh = await connect();
    finish(reply([{ id: '35' }]));
    expect(fresh.versions).toEqual([{ id: '34' }]);
    expect(vi.getTimerCount()).toBe(0);
  } finally {
    vi.useRealTimers();
  }
});

it('stops waiting on a stalled search response body', async () => {
  requestJira.mockResolvedValueOnce(reply([{ id: '34' }]));
  const s = await connect();
  vi.useFakeTimers();
  try {
    requestJira.mockResolvedValueOnce({ ok: true, json: () => new Promise(() => {}) });
    const pending = expect(s.load('34')).rejects.toThrow(/Jira issue search timed out/);
    await vi.advanceTimersByTimeAsync(20_000);
    await pending;
  } finally {
    vi.useRealTimers();
  }
});
