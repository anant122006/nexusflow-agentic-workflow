import api, { route } from '@forge/api';
import { search, assertIds } from './search';
import { briefing, type Query } from './brief';
export async function loadRelease(input: Query) {
  const { projectId, versionId } = input;
  assertIds(projectId, versionId);
  const user = api.asUser();
  const version = await user.requestJira(route`/rest/api/3/version/${versionId}`);
  if (!version.ok) throw Error('Cannot read this Jira version as the current user.');
  const info = await version.json();
  if (String(info.projectId) !== projectId || info.released || info.archived)
    throw Error('Choose an unreleased version in the specified project.');
  const rows = await search(projectId, versionId, async (body) => {
    const res = await user.requestJira(route`/rest/api/3/search/jql`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body
    });
    if (!res.ok) throw Error('Jira search failed. Check your access and retry.');
    return res.json();
  });
  return rows;
}
export async function checkRelease(input: Query) {
  return briefing(await loadRelease(input), input);
}
