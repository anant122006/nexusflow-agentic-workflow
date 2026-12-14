import { search, type Version } from './src/search';
export { normalize } from './src/search';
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
    project,
    versions,
    async load(id: string) {
      if (!/^\d+$/.test(id) || !versions.some((v) => v.id === id)) throw Error('Invalid version');

      return search(project, id, (body) =>
        get('search/jql', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body })
      );
    }
  };
}
export async function askAgent(prompt: string) {
  const { rovo } = await import('@forge/bridge');
  await rovo.open({
    type: 'forge',
    agentKey: 'nexusflow-guardian',
    agentName: 'NexusFlow Release Guardian',
    prompt
  });
}
