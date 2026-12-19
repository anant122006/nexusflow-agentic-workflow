# NexusFlow Release Guardian privacy policy

19 December 2026 · NexusFlow Labs · Maintained by Anant Partap Singh

This policy covers the Forge app for Jira and its optional Rovo action. It applies to the Codegeist build of NexusFlow Release Guardian.

## What the app uses

The app reads the current Jira project, release versions and issues visible to the caller. It processes issue keys, summaries, update times, status, priority and dependency links to calculate completion, identify blockers and simulate changes. Jira summaries may contain personal information. Use synthetic data for evaluation.

## What the app keeps

- When someone requests, withdraws, approves or rejects a review, the app stores a review record in Atlassian Forge key-value storage. The record includes the action, time, revision and a pseudonymous identifier derived from the project ID and the reviewer's Atlassian account ID. This lets the app distinguish the requester from a reviewer. The identifier can link the same person's decisions within a project.
- Records are indexed by project, version and a fingerprint of the release snapshot. The review journal does not store raw account IDs, email addresses, names or issue summaries. Hashing does not guarantee anonymity.
- Users with access to the corresponding Jira snapshot can see its review history and export pseudonymous identifiers. The app currently sets no automatic expiry on review entries. Withdrawing a request adds a history entry. It does not erase earlier entries. Atlassian's storage and retention policies apply after uninstall.
- The live dashboard stores the theme preference in local browser storage. Simulation choices stay in the current page session. Downloaded reports can contain issue summaries and keys. Downloaded history can contain review identifiers. Users control those files and should protect or delete them as appropriate.

## Rovo and other services

Ask Rovo prepares a prompt with project and release IDs, the fix budget and any selected issue keys and assumptions. The action returns release findings, issue keys and suggested next steps to Rovo. The action omits ticket summaries from its result. Atlassian processes Jira, Forge and Rovo data under its own policies and the site's settings. The Forge app does not send release data to a separate developer-operated server or advertising service.

## Support and privacy requests

For general help use [GitHub Issues](https://github.com/anant122006/nexusflow-agentic-workflow/issues). Issues are public. For access, correction or deletion questions, contact your Jira site administrator privately or ask for a private follow-up by posting only a generic request in the support tracker. Never post credentials, personal details, Jira data or exported files there. GitHub processes information you choose to submit. The app has no self-service journal deletion control.

See the [terms of service](TERMS.md) and [Atlassian privacy policy](https://www.atlassian.com/legal/privacy-policy).
