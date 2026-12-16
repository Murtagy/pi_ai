---
name: local-review
description: Guides local development and Plannotator review workflows, including planning larger changes and acting on review feedback.
---

# Local review

Use this workflow for local code changes that need Plannotator review.

## Before implementation

1. Explore the codebase and understand the request.
2. Use explicitly requested branch/worktree; otherwise create a new branch before editing.
3. For unresolved design decisions or multiple architectural options, explore options and write a plan for review before implementing. Keep the plan under `local/docs/<feature-slug>/plan.md`.
4. For clear changes, including mechanical moves, implement directly regardless of diff size.

## Review

1. Stage the intended changes and open a Plannotator review.
2. Use the review's `decision` field:
   - `annotated`: address submitted feedback. Validate bug claims against the code; do not assume findings are correct.
   - `approved`: continue the agreed next step after applying explicit requested edits in annotations. Approval removes the need for another review round; it does not cancel those edits. Suggestions remain optional.
   - `dismissed`: no approval granted.
3. During an active review, implement clear requested revisions before presenting the next code review. Use plan-first review for unresolved design decisions, not mechanical moves or diff size alone. When one item needs clarification, ask a focused question and continue independent, actionable items.
4. Record important decisions in `local/docs/<feature-slug>/plan.md`. Record user questions and answers in `local/docs/<feature-slug>/qa.md`. Report verdicts and answers in `qa.md`.
5. Keep plan/QA local. Stage for review when needed; unstage before code commits. Publish only when explicitly requested.
6. Open next review session or proceed to further instructions.

Before committing or publishing, reconcile every explicit review request against the final staged diff, including requested deletions. Carry unresolved requests across review rounds.


Keep the plan assertive - what we do, rather that what we don't do. The architectural choises (of not doing something) can we written in a separate section.

While Plannotator is involved, conduct subsequent review discussion through Plannotator.

## Wait for review

Each interactive Plannotator `review` or `annotate` blocks until the reviewer submits, approves, or dismisses, which can take a long time. Launch it so that nothing ends it before then:

- If your shell tool can run a command with no time limit (Pi's Bash), run it in the foreground with the `timeout` field left out entirely, not `0` or a large number.
- If your shell tool caps foreground commands (Claude Code), run it in the background with the longest timeout allowed (`run_in_background`, `timeout: 7200000`), end the turn, and read the output when the command exits.

Consume the returned decision immediately. Run timed checks in separate calls. Do not stop the session to move on: one that ends without a decision gives no feedback. This takes precedence over the Plannotator reference’s other launch options.

```json
{
  "command": "plannotator review --git --diff-type staged --json"
}
```

## Review scope

Review plan and QA incrementally: after first presentation, show only changes since the last acknowledged round. Review code against explicit per-file acceptance of the presented content. Previously shown does not mean accepted. Unchanged accepted files stay out of subsequent rounds; changed files return for review. Keep full context available on request.

Update existing `plan.md` when goals, scope, approach, or invariants change. Record new questions and decisions concisely in existing `qa.md`, usually one sentence per item. For mechanical edits, leave plan unchanged and present code diff, adding a brief QA answer when needed. Reuse stable document paths; present actual document changes since last acknowledged round. Keep validation logs and session bookkeeping outside review documents. When changing the plan - present the changes to it for review, unless there is a clear small change to the plan as a part of plan.md, not as a separate file.

Before opening each review, verify its actual contents include all new answers, verdicts, and plan changes since the last acknowledged document review. Present these as document deltas alongside code, or through a consecutive document review. Advance the document baseline only for versions actually presented in a submitted review; retain unpresented changes for the next round.
