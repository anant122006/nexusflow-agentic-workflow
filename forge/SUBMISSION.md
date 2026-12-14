# NexusFlow Release Guardian

**Tagline**  See what a release percentage hides before you ship.

**Category**  Apps for Software Teams
**Bonus target**  Best Agents — Rovo / Assignable agents

## Why we built it

A team has completed two of five issues. Moving one unfinished issue out of scope improves completion from 40% to 50%. But what if the deferred issue fixes duplicate payments and the checkout test still depends on it?

Release managers need to see the impact of that decision before they change the plan. NexusFlow lets them compare a proposed scope with the current version and see exactly which dependencies survive.

## What it does

Choose a Jira fix version. Select a prerequisite to trace the work it affects. Simulate fixing a bug or deferring a ticket, then compare completion, critical work, outstanding dependencies and recommended next steps. A deferred critical issue still prevents a clean verdict. Download a plain-text report with the baseline, assumptions and proposed scope.

The offline example demonstrates both sides of a review. In the Forge implementation, only the actual Jira snapshot is eligible for peer review. A different signed-in user must confirm it. A simulation cannot authorize a release. The app records the decision and leaves Jira issues unchanged.

## How it works

We extended the earlier NexusFlow workflow idea with a Forge Jira project page, a React and TypeScript interface, a Rovo agent, a read-only action and a review resolver. The dashboard and action share the same rules. The action checks project and version membership and reads Jira as the caller. Rovo receives counts, issue keys and suggested next steps. Ticket summaries stay out of the action response.

The reviewer service reads the current release again, computes a snapshot fingerprint and checks it against the request. Forge storage holds one entry per decision revision. Competing decisions target the same key, so only one can succeed.

## What we learned

Completion can improve when the team removes an unresolved prerequisite. We separated completion from readiness and kept the dependency visible. We also separated hypothetical plans from reviewable Jira data so reviewers know exactly what they approved.

## Judge walkthrough for the installed build

1. Use a Jira software project with releases and issue linking enabled. Create an unreleased version and assign five tasks to it using Fix versions. Mark two done. Leave three open, with two at Highest priority. Link the payment fix to the checkout test using blocks.
2. Open NexusFlow Release Guardian from the project and choose that version. Verify the five visible tasks and the blocking direction. Defer the payment fix. Inspect the 50% result, the unresolved checkout dependency and the deferred critical warning.
3. Try Assume fixed for the three open tasks. Compare the current and simulated panels. Export the report. Confirm that Jira statuses remain unchanged.
4. With Rovo available, use Ask Rovo and send the prepared prompt. Compare its advice with the visible issue keys and release checks.
5. Reset the preview. Request review. A second account with identical issue visibility can reject a blocked snapshot. To test a successful approval, mark all five sample tasks done in Jira, refresh, request a fresh review and use the second account to approve. Refresh decisions, then export the history.

## Before publishing

This is a draft. The offline sample and simulated service tests have been run. The live installation, Rovo response, browser download inside Jira and cross-account persistence still require verification. Confirm author and team credits, register and deploy only after the owner accepts the applicable terms, and test the installation link in another site.

- Installation link pending
- Public YouTube link pending
- Add real Jira and Rovo footage to the offline walkthrough before submission
- Confirm the final category and bonus selection on Devpost
