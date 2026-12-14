import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
process.chdir(fileURLToPath(new URL('.', import.meta.url)));
// All arguments are fixed. Project/site choices stay in the interactive Forge CLI.
function run(command) {
  const result = spawnSync(command, { shell: true, stdio: 'inherit' });
  if (result.error) throw result.error;
  if (result.status !== 0) process.exit(result.status ?? 1);
}
run('npm ci');
run('npm test');
run('npm run build');
const cli = 'npx --yes @forge/cli@16.1.0 ';
run(cli + 'login');
if (!/^\s+id:\s*["\x27]?ari:cloud:ecosystem::app\//m.test(readFileSync('manifest.yml', 'utf8'))) {
  run(cli + 'register "NexusFlow Release Guardian"');
}
run(cli + 'lint -e development');
run(cli + 'deploy -e development');
run(cli + 'install -e development -p Jira');
