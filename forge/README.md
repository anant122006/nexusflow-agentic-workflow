# NexusFlow Release Guardian

Open a Jira project, pick an unreleased version and inspect open critical issues and dependencies. Change an open issue to **Assume fixed** or **Defer**. A deferred payment fix still blocks checkout. Reset the preview to return to the original scope. Nothing writes to Jira.

## Try the sample locally

From this directory with Node 24 run `npm ci`, `npm test`, then `npm run dev`. The offline v1.0.0 example starts at 40% with KAN-1 blocking KAN-2. Select Dependency chain for an additional hypothetical KAN-3 → KAN-1 link. Choose a blocker to inspect downstream impact.

## Two-minute demo

1. Defer KAN-1. Completion increases, but the prerequisite still blocks checkout.
2. Request review. Verify approval is disabled and reject the preview.
3. Set KAN-1, KAN-2 and KAN-3 to Assume fixed. Request review and approve the preview.
4. Export history before reloading. A pending request is withdrawn if the preview changes. Test a second scenario with a different version.

Review is a single-browser simulation. The in-memory log is editable after export and has no authenticated reviewer identity. No approval is sent to Jira. The sample explanation uses local rules. Rovo requires the installed app.

## Windows PowerShell with Node 25 installed

From the repository root, use a temporary Node 24 runtime. This keeps your system version unchanged. Add `--check` after `setup.mjs` to stop after testing and building without logging in.

```powershell
npm.cmd exec --yes --package=node@24.24.0 --package=npm@11.21.3 -- node forge/setup.mjs
```

The Forge directory has its own Vite configuration and dependency lock. Installing the parent site is unnecessary. The overrides pin patched transitive dependencies for the Forge libraries. Recheck them when upgrading the libraries.

## First development install

Use a Jira Cloud development site where you can install apps and use Rovo. From the repository root run `node forge/setup.mjs`. The script installs locked dependencies, tests, builds, runs Forge CLI login, registers the app if its ID is missing, lints, deploys to development and prompts for the Jira site. Enter credentials only in the official CLI. Review scope requests. Keep the resulting manifest app ID for future deployments. Do not register a second copy if the same app is already registered elsewhere.

For an existing installation, run these in the forge directory after signing in with the Forge CLI.

```sh
npm ci
npm test
npm run build
forge lint -e development
forge deploy -e development
forge install --upgrade -e development -p Jira
```

## Live checks

1. In a Jira project with issue linking enabled, assign an open Highest priority issue and another open issue to the same unreleased version. Link the first as blocking the second.
2. Open NexusFlow Release Guardian from the project, select the version and verify both keys and the blocking direction. Defer the prerequisite. The link should remain.
3. Click **Ask Rovo** and submit the draft. Compare its current and simulated issue counts with the dashboard. If chat cannot open, use the displayed prompt directly with the agent.
4. Check Jira for unchanged statuses. Refresh to clear the plan and read Jira again. Compare with an account that has narrower visibility.

## Interpretation and limits

The dashboard reads Jira through Forge Bridge. The agent uses a GET action under the requesting user's permissions. Both use the same paginated search and deterministic checks. Agent results contain counts and up to ten examples per list. Issue summaries are excluded from the action response. Jira search can lag recent edits.

Completion is the rounded-down fraction of in-scope issues marked done. It is not a probability. Empty scope has no score. A visible outstanding dependency or open critical issue blocks the release check, including when the prerequisite is outside the selected version. Only standard English “is blocked by” links and Highest, Critical or Blocker priorities are recognized. Hidden issues and custom labels can affect results. No release approval, audit storage or deployment enforcement is included.
