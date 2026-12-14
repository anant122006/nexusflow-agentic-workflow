# NexusFlow | Review guide

## 60-second pitch

Imagine a team at 40 percent completion. It moves a payment bug out of the release and jumps to 50 percent. Checkout is still blocked. NexusFlow shows exactly why.

Now give that team two fixes. A priority list might put invoice rounding first. Our planner tries feasible combinations and finds another option. Fix token refresh, then authorization. The same number of critical issues gets fixed and three dependencies clear. The remaining invoice bug stays visible.

The team can inspect the order, test assumptions and export the difference without changing a single issue. The Forge implementation also gives Rovo the same calculation and requires a second person to review the actual Jira snapshot. The local walkthrough uses sample data and demonstrates the review flow on one device.

## Questions judges may ask

**Why can’t a board filter solve this?**

A filter can find open critical work. This planner compares feasible combinations and explicitly tracks which tickets lose their last prerequisite during a proposed sequence.

**Does the AI decide whether to release?**

No. The shared calculation produces the results. Rovo explains them and a human reviewer decides. Even a successful review does not publish a version.

**Why might the recommendation change between one and two fixes?**

A prerequisite that cannot finish a critical task by itself can unlock it in the next slot. The payments sample demonstrates this difference. A slot is a ticket count, not an estimate of hours.

**Can you review the same ticket twice?**

An approval applies to a fingerprint of the visible release. The requester cannot approve it. Two competing decisions try to write the same revision. Only one can succeed. An edit that changes the fingerprint requires another review. These behaviors were tested with simulated services.

**What if permissions hide dependencies?**

The app can reason only about visible work. A positive result should be combined with test evidence and a check for dependencies outside Jira. Hidden work remains a limitation.

## Usability check before claiming impact

Ask a developer or release manager to try the sample without hints. Record anonymized observations with permission. Do not use production data.

| Task | Expected observation | Record |
| --- | --- | --- |
| Defer KAN-1 | Completion rises but checkout remains blocked | Did they notice both changes? |
| Compare one and two fixes in Payments | OPS-1 changes to OPS-2 then OPS-3 | Can they explain the switch? |
| Find an impossible plan | The cycle and EXT-9 require intervention | Did they avoid treating it as ready? |
| Export the decision | The report distinguishes actual and assumed work | What evidence is missing? |

No participant feedback has been collected. Record time, errors and quotes only after a real session.

## Final recording plan

Keep the offline walkthrough as a rehearsal. Record the installed project page, real issue keys, a Rovo response, and review with a second test account. Verify the app link on a separate eligible site. Avoid credentials, billing details and personal notifications in recordings. Check the [official rules](https://codegeist2026.devpost.com/rules) before publishing.
