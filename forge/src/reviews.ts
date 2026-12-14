import Resolver from '@forge/resolver';
import { kvs, WhereConditions } from '@forge/kvs';
import { loadRelease } from './index';
import { assess } from '../engine';
import { fingerprint, hash, transition, type Entry } from '../ledger';
const resolver = new Resolver();
resolver.define('review', async ({ payload, context }) => {
  const projectId = String(context.extension?.project?.id ?? '');
  const versionId = String(payload.versionId);
  if (!context.accountId) throw Error('Sign in to review.');
  const rows = await loadRelease({ projectId, versionId });
  const digest = await fingerprint(rows);
  if (digest !== payload.digest || !rows.length) throw Error('Refresh Jira before reviewing.');
  const actor = await hash(projectId + ':' + context.accountId);
  const prefix = 'review:' + projectId + ':' + versionId + ':' + digest + ':';
  const entries: Entry[] = [];
  let cursor: string | undefined;
  do {
    let q = kvs.query().where('key', WhereConditions.beginsWith(prefix)).limit(50);
    if (cursor) q = q.cursor(cursor);
    const page = await q.getMany<Entry>();
    entries.push(...page.results.map((r) => r.value));
    cursor = page.nextCursor;
  } while (cursor);
  entries.sort((a, b) => b.revision - a.revision);
  if (payload.step) {
    const event = transition(
      entries,
      payload.step,
      actor,
      payload.revision,
      assess(rows).status === 'Checks passed'
    );
    // Concurrent decisions compete for one immutable revision.
    await kvs.set(prefix + event.revision, event, { keyPolicy: 'FAIL_IF_EXISTS' });
    entries.unshift(event);
  }
  return { digest, actor, entries };
});
export const handler = resolver.getDefinitions();
