# Test NexusFlow Release Guardian in Jira

Use the Jira installation link in the Devpost submission. A site admin can select a test site, review the requested permissions and install the app for Jira. Open the Jira software project and choose **NexusFlow Release Guardian** from its navigation or **More**. No local build, external service credentials or separate server is required.

The video runs the app UI locally with sample data. It shows the prepared Rovo prompt, local action output and a simulated second reviewer. Use the steps below to reproduce the release checks on your own site.

## Set up a small release

Use a test project where you can browse and edit issues. Enable Releases and issue linking. Create an unreleased version called `v1.0.0`. Create the following tasks in order and assign all five to that version using **Fix versions**. Use your generated keys in place of KAN-1 through KAN-5.

| Example key | Summary | Priority | Status |
| --- | --- | --- | --- |
| KAN-1 | Fix duplicate payment processing bug | Highest | To Do |
| KAN-2 | Verify checkout functionality | Medium | To Do |
| KAN-3 | Fix user authentication failure | Highest | To Do |
| KAN-4 | Update API documentation | Medium | Done |
| KAN-5 | Test order confirmation emails | Medium | Done |

Add one link. KAN-1 **blocks** KAN-2. On KAN-2 it should read **is blocked by** KAN-1. Leave the other tasks unlinked.

## Reproduce the decision

Open the app, select the version and check the following results.

| Action | Completion | Verdict | What to inspect |
| --- | --- | --- | --- |
| Open the release | 2/5 · 40% | Blocked | Two critical issues are open. Checkout depends on the payment fix. |
| Choose **Defer** on KAN-1 | 2/4 · 50% | Blocked | KAN-1 appears under deferred critical work. The checkout dependency survives. |
| **Reset preview**, choose a fix budget of **2**, then **Preview fixes** | 4/5 · 80% | Review | KAN-1 and KAN-3 are assumed fixed. Checkout is unblocked and still open. |

Select **Export report**. Look for the 40% baseline, the 80% preview and the two assumptions. Check that the Jira tasks are unchanged. A simulated plan cannot be submitted for approval.

## Optional checks

- **Rovo** requires access to Rovo Chat on the test site. Click **Ask Rovo** with the two-fix preview active. Review the project and version IDs in the draft, then send it. If chat does not open, use the displayed prompt with the NexusFlow Release Guardian agent. Compare its current blockers and remaining checkout task with the dashboard. The core dashboard works independently of chat.
- **Peer review** requires two different Jira users with matching visibility. Reset the preview, request peer review, then open the same version as the other user and refresh decisions. The blocked snapshot can be rejected. Approval should be disabled. To test approval, mark all five test tasks Done in Jira, refresh the release, request a new review and approve from the second account. Export the history. Approval records a decision only.
- **Changed scope**. Edit a test issue after requesting review. Refresh the release before reviewing. A changed fingerprint requires a fresh request.

## If the results differ

- Missing version or issues? Check that the version is unreleased, unarchived and assigned in **Fix versions**. Check project visibility, allow Jira search to catch up and refresh.
- Missing dependency? Confirm the link direction and the standard English inward label **is blocked by**. Check that the prerequisite is still open. The app recognizes Highest, Critical and Blocker as critical priorities.
- Only visible work is assessed. One slot represents one issue regardless of effort. The results are advisory.

For a repeatable local check, run `npm ci` and `npm test` inside `forge/` with Node 24. [The demo tests](release-demo.test.ts) compare the dashboard calculation, agent action data and exported report using these five tasks.
