import type { Ticket } from './engine';
type Version = { id: string; name: string };
type Related = { key: string; fields?: { status?: { statusCategory?: { key?: string } } } };
type Issue = {
  key: string;
  fields: {
    summary: string;
    priority?: { name: string };
    status: { statusCategory: { key: string } };
    issuelinks?: { type: { inward: string }; inwardIssue?: Related }[];
  };
};
export function normalize({ key, fields: f }: Issue): Ticket {
  if (!Array.isArray(f.issuelinks) || !f.status?.statusCategory?.key)
    throw Error('Issue links or status unavailable for ' + key);
  return {
    key,
    title: f.summary,
    done: f.status.statusCategory.key === 'done',
    critical: /^(highest|critical|blocker)$/i.test(f.priority?.name ?? ''),
    blockers: f.issuelinks.flatMap((l) =>
      l.inwardIssue &&
      l.type.inward.toLowerCase() === 'is blocked by' &&
      l.inwardIssue.fields?.status?.statusCategory?.key !== 'done'
        ? [l.inwardIssue.key]
        : []
    )
  };
}
export async function connect() {
  const { requestJira, view } = await import('@forge/bridge');
  const project = String((await view.getContext()).extension.project.id);
  if (!/^\d+$/.test(project)) throw Error('Open NexusFlow inside a Jira project.');
  async function get(path: string, options?: RequestInit) {
    const res = await requestJira('/rest/api/3/' + path, options);
    if (!res.ok)
      throw Error('Jira returned ' + res.status + '. Check project permissions and try again.');
    return res.json();
  }
  const versions: Version[] = (await get('project/' + project + '/versions')).filter(
    (v: { archived: boolean; released: boolean }) => !v.archived && !v.released
  );
  return {
    versions,
    async load(id: string) {
      if (!/^\d+$/.test(id) || !versions.some((v) => v.id === id)) throw Error('Invalid version');
      const rows: Ticket[] = [];
      const seen = new Set<string>();
      let nextPageToken: string | undefined;
      do {
        const page = await get('search/jql', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            jql: 'project = ' + project + ' AND fixVersion = ' + id + ' ORDER BY key',
            fields: ['summary', 'status', 'priority', 'issuelinks'],
            maxResults: 100,
            nextPageToken
          })
        });
        rows.push(...page.issues.map(normalize));
        nextPageToken = page.nextPageToken;
        if (nextPageToken && seen.has(nextPageToken))
          throw Error('Incomplete Jira results. Reload to retry.');
        if (nextPageToken) seen.add(nextPageToken);
      } while (nextPageToken);
      return rows;
    }
  };
}
