# NexusFlow Release Guardian

**Tagline**  See what a release percentage hides and choose the next two fixes.

**Category**  Apps for Software Teams
**Bonus target**  Best Agents — Rovo / Assignable agents

## Why we built it

A team has completed two of five issues. Moving one unfinished issue out of scope improves completion from 40% to 50%. But what if the deferred issue fixes duplicate payments and the checkout test still depends on it?

Release managers need to see the impact of that decision before they change the plan. NexusFlow lets them compare a proposed scope with the current version and see exactly which dependencies survive.

## What it does

Choose a Jira fix version. Select a prerequisite to trace the work it affects. Simulate fixing a bug or deferring a ticket, then compare completion, critical work, outstanding dependencies and recommended next steps. A deferred critical issue still prevents a clean verdict. Download a plain-text report with the baseline, assumptions and proposed scope.

Set a budget of one, two or three fixes. In our payments example, one slot goes to a critical invoice bug. With two slots the recommendation changes. Repair token refresh, then card authorization. This also clears one critical bug, but the sequence frees authorization, refunds and wallet testing. Invoice rounding remains open, so the dashboard still flags the release.

The video uses the local app UI with five sample tickets, local action output and a simulated second reviewer. In the Forge implementation, only the actual Jira snapshot is eligible for peer review. A different signed-in user can reject a blocked snapshot. Approval requires passing checks. A simulation cannot authorize a release. The app records the decision and leaves Jira issues unchanged.

## How it works

We extended the earlier NexusFlow workflow idea with a Forge Jira project page, a React and TypeScript interface, a Rovo agent, a read-only action and a review resolver. The dashboard and action share the same rules. The action checks project and version membership and reads Jira as the caller. Rovo receives counts, issue keys and suggested next steps. Ticket summaries stay out of the action response.

The reviewer service reads the current release again, computes a snapshot fingerprint and checks it against the request. Forge storage holds one entry per decision revision. Competing decisions target the same key, so only one can succeed.

## Rovo agent entry

Ask “We have two fixes left. What should we tackle first?” from the release dashboard. It supplies the project and version IDs and the selected budget. The Forge agent invokes check-release, which checks the caller’s visible Jira data and returns a feasible order, remaining blockers, and the effect of any explicit scenario. The agent is instructed to explain the trade-off. The action cannot change a ticket or cast a review vote.

## Evidence and limits

Our automated test checked 3,072 combinations of four-issue dependency graphs, critical priorities and fix budgets against a separate brute-force calculation. All matched the defined ranking. That checks the algorithm on synthetic inputs. Real project effort and time savings have not been measured. Each selected issue costs one slot. Beyond 24 open issues or 250 total issues the planner labels its suggestions Greedy and does not guarantee an optimal result.

## What we learned

Completion can improve when the team removes an unresolved prerequisite. We separated completion from readiness and kept the dependency visible. We also separated hypothetical plans from reviewable Jira data so reviewers know exactly what they approved.

## How to test

Install the Forge app for Jira with the link provided in the submission. Follow the [judge guide](REVIEW-GUIDE.md) for all five sample issues, the exact link direction, expected results, optional Rovo setup and two-account review checks. The core release comparison requires only Jira. No external API key or server is needed.

## What's next

Test the planner with release managers using real effort estimates. Measure whether teams spot unresolved prerequisites faster and whether their release decisions change after inspecting the comparison.
