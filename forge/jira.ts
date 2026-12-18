import { search, type Version } from './src/search';
export { normalize } from './src/search';
async function timed<T>(stage: string, task: Promise<T>): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const deadline = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(Error(stage + ' timed out after 20 seconds.')), 20_000);
  });
  try {
    return await Promise.race([task, deadline]);
  } finally {
    clearTimeout(timer);
  }
}

export async function connect() {
  const { requestJira, view } = await timed('Forge bridge', import('@forge/bridge'));
  const project = String((await timed('Jira project context', view.getContext())).extension.project.id);
  if (!/^\d+$/.test(project)) throw Error('Open NexusFlow inside a Jira project.');
  async function read(path: string, options?: RequestInit) {
    const res = await requestJira('/rest/api/3/' + path, options);
    if (!res.ok)
      throw Error('Jira returned ' + res.status + '. Check project permissions and try again.');
    return res.json();
  }
  const versions: Version[] = (await timed(
    'Jira release list',
    read('project/' + project + '/versions')
  )).filter(
    (v: { archived: boolean; released: boolean }) => !v.archived && !v.released
  );
  return {
    project,
    versions,
    async load(id: string) {
      if (!/^\d+$/.test(id) || !versions.some((v) => v.id === id)) throw Error('Invalid version');

      return search(project, id, (body) =>
        timed(
          'Jira issue search',
          read('search/jql', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body })
        )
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
