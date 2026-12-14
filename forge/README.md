# NexusFlow Release Guardian

From forge/ with Node 24 run npm ci, npm test, then npm run dev for the local sample. Use PAY-41 to compare deferring a payment fix with resolving it. Check PAY-42 next. Reset restores baseline.

For Jira, run npm run build. With an authenticated Forge CLI, run forge register once for a new app to populate app.id, then forge lint, forge deploy and forge install on a development Jira site. Keep the registered ID for subsequent deploys. Open the project page with an unreleased fix version and linked issues. Verify pagination, issue visibility, permission errors and custom priority/link names before relying on results.

The production build reads Jira as the current viewer. Sample data is development only. Preview changes are in memory. Completion is the fraction of in-scope tickets done rounded down. Open critical tickets and unresolved dependencies override completion. Only standard English labels are recognized. Missing or hidden issues may affect results. No write actions, Rovo, approval storage or release enforcement yet.
