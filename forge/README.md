# NexusFlow Release Guardian

Open a Jira project, pick an unreleased version and inspect open critical issues and dependencies. Change an open issue to **Assume fixed** or **Defer**. A deferred payment fix still blocks checkout. Reset the preview to return to the original scope. Nothing writes to Jira.

**Installing from Devpost?** Start with the [Jira setup and judge walkthrough](REVIEW-GUIDE.md). The local demo below has its own sample history. The installed app allows peer review only on the actual Jira snapshot.

## Try the sample locally

From this directory with Node 24 run `npm ci`, `npm test`, then `npm run dev`. The offline v1.0.0 example starts at 40% with KAN-1 blocking KAN-2. Select Dependency chain for an additional hypothetical KAN-3 → KAN-1 link. Choose a blocker to inspect downstream impact.

Build a single-file offline demo with `npm run offline`. Open `offline/NexusFlow.html` directly. The offline command leaves the production Forge bundle in dist untouched.

## Capacity planning

Select Payments · 8 issues. Change Fix budget from 1 to 2 and compare the selected tickets. Preview fixes updates the scenario only. Undo preview restores the previous manual choices. Circular blockers shows an independent cycle and an external prerequisite. Neither can be fixed by inventing an available prerequisite.

For up to 24 open tickets and 250 total tickets, NexusFlow compares every feasible nonempty set within the one-to-three-ticket budget. A ticket can be chosen only after its visible prerequisites have cleared. Rank by critical issues fixed, distinct tickets freed, blocking links cleared, then number of fixes. An issue freed during the sequence can be fixed later in the same sequence. Equivalent sets are explored once. Larger releases use a greedy next-step choice. The baseline is always the unchanged release. Manual assumptions never become evidence for a real approval.

Run `npm test` to reproduce the planner oracle check. See [the review guide](REVIEW-GUIDE.md) for the test setup, expected results and limits.

## Offline demo only

1. Defer KAN-1. Completion increases, but the prerequisite still blocks checkout.
2. Request review. Verify approval is disabled and reject the preview.
3. Set KAN-1, KAN-2 and KAN-3 to Assume fixed. Request review and approve the preview.
4. Reload to verify local history. Export decision history as JSON and the release report as text. A pending request is withdrawn if the preview changes. Test a second scenario with a different version.

Offline review is a single-browser simulation. The plan, version, history and theme use local browser storage. A private browser session or file viewer may not persist data. Offline history is editable and has no authenticated reviewer identity. No approval is sent to Jira. The sample explanation uses local rules. Rovo requires the installed app.

## Peer review in Forge

Live review uses the signed-in Forge principal and a second Jira read. Only a different account with access to the same snapshot can approve or reject a request. Any such account can review. The requester may withdraw. Preview edits disable live controls. Review decisions are scoped to a version and fingerprint of the visible issue data, including update times. Changes produce a new review context. Older entries remain in app storage but the UI only lists decisions for the matching fingerprint.

The app needs read:jira-work and storage:app. Each record contains a hashed actor identifier, revision, timestamp and decision. Conditional inserts prevent matching revision numbers from being overwritten. The index can lag writes, so refresh after a conflict. No custom expiration is configured. Retention follows the Forge installation lifecycle. Export before uninstalling. Review history is not a compliance archive.

For the live walkthrough and remaining verification work see [SUBMISSION.md](SUBMISSION.md).

## Windows PowerShell with Node 25 installed

From the repository root, use a temporary Node 24 runtime. This keeps your system version unchanged. The `--check` option stops after testing and building without logging in.

```powershell
npm.cmd exec --yes --package=node@24.24.0 --package=npm@11.21.3 -- node forge/setup.mjs --check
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

Completion is the rounded-down fraction of in-scope issues marked done. It is not a probability. Empty scope has no score. A visible outstanding dependency or open critical issue blocks the release check, including when the prerequisite is outside the selected version. Only standard English “is blocked by” links and Highest, Critical or Blocker priorities are recognized. Hidden issues and custom labels can affect results. Peer review records an advisory decision only. It never changes a Jira status, publishes a version or triggers deployment.
