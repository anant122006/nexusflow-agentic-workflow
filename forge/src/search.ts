import type { Ticket } from '../engine';
export type Version = { id: string; name: string };
type Related = { key: string; fields?: { status?: { statusCategory?: { key?: string } } } };
type Issue = {
  key: string;
  fields: {
    summary: string;
    updated?: string;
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
    updated: f.updated,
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

export function assertIds(project: string, id: string) {
  if (!/^[1-9]\d{0,18}$/.test(project) || !/^[1-9]\d{0,18}$/.test(id))
    throw Error('Use numeric project and version IDs.');
}
export async function search(project: string, id: string, post: (body: string) => Promise<any>) {
  assertIds(project, id);
  const rows = new Map<string, Ticket>();
  const tokens = new Set<string>();
  let nextPageToken: string | undefined;
  do {
    const page = await post(
      JSON.stringify({
        jql: 'project = ' + project + ' AND fixVersion = ' + id + ' ORDER BY key',
        fields: ['summary', 'updated', 'status', 'priority', 'issuelinks'],
        maxResults: 100,
        nextPageToken
      })
    );
    if (
      !Array.isArray(page?.issues) ||
      page.warningMessages?.length ||
      (!page.nextPageToken && page.isLast === false)
    )
      throw Error('Incomplete Jira results. Refresh to retry.');
    for (const issue of page.issues) {
      const t = normalize(issue);
      rows.set(t.key, t);
    }
    nextPageToken = page.nextPageToken;
    if (nextPageToken && tokens.has(nextPageToken))
      throw Error('Repeated Jira page. Refresh to retry.');
    if (nextPageToken) tokens.add(nextPageToken);
  } while (nextPageToken);
  return [...rows.values()];
}
