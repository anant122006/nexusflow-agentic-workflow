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
const [major, minor, patch] = process.versions.node.split('.').map(Number);
const minimum = new Map([[22, [23, 4]], [24, [22, 1]]]).get(major);
if (!minimum || minor < minimum[0] || (minor === minimum[0] && patch < minimum[1])) {
  console.error('Forge needs Node 22.23.4+ (22.x) or 24.22.1+ (24.x). From the repo root run:');
  console.error('npm.cmd exec --yes --package=node@24.24.0 --package=npm@11.21.3 -- node forge/setup.mjs');
  process.exit(1);
}
console.log('Forge setup using ' + process.version);
run('npm ci --include=dev');
run('npm test');
run('npm run build');
if (process.argv.includes('--check')) process.exit(0);
// Do not forward the outer npm exec package list or consent into Forge.
delete process.env.npm_config_package;
delete process.env.npm_config_yes;
const cli = 'npm exec --yes --package=@forge/cli@16.1.0 -- forge ';
run(cli + 'login');
if (!/^\s+id:\s*["\x27]?ari:cloud:ecosystem::app\//m.test(readFileSync('manifest.yml', 'utf8'))) {
  run(cli + 'register "NexusFlow Release Guardian"');
}
run(cli + 'lint -e development');
run(cli + 'deploy -e development');
run(cli + 'install -e development -p Jira');
