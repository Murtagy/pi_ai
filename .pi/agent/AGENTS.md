# Agent instructions

Start with the smallest change that handles the agreed workflow. Check how the current code behaves before adding special handling. If another case comes up, describe it with a concrete example: what happens today, what would go wrong, and how much work it takes to handle. If the current outcome is acceptable, leave it alone. If handling the case would expand the agreed scope, propose it separately and wait for agreement before implementing it.

Keep decisions in the part of the system responsible for them. Before fixing a problem where it appears, trace it to the first point where the data or behavior diverges from what is expected. Compare fixing it there with handling it locally. Prefer the fix that keeps the decision with its owner, not necessarily the one closest to the symptom. Ask before changing that responsibility or promising stronger behavior than agreed.

When review feedback changes an assumption, revisit the code and tests added because of it, not just the annotated line. Remove what no longer serves the agreed workflow.

At fixing: fix the root cause rather than masking symptoms. Before patching, trace the failure to its source and check whether an existing mechanism or a small, task-scoped simplification can resolve it consistently. Prefer that approach over duplicated logic, ad hoc workarounds, or unnecessary special cases. Keep refactoring proportional to the fix; if the root cause requires changes outside the authorized scope, explain the boundary and propose the next step. Label any temporary mitigation explicitly.

Prefer checking the sources over knowledge from model.

Tell what was not possible to check if something was not available.

Before opening a pull request - first request review, then open local review, only then open a PR (unless instructed differently). Always open PR in the draft state. The same flow applies for pushes with changes as a follow ups on open PRs.

Use plain technical language in plans and qa.

## Permissions and edits

- Do not post GitHub or Asana comments unless asked.
- Do not tag or @-mention anyone (GitHub, Asana, Slack, PR descriptions, commit messages, comments) unless asked.
- Do not commit, push, or create documentation unless asked.
- Preserve user edits to files and PR descriptions. Re-read current content and patch narrowly.
- For small changes (fewer than 150 changed lines), prefer worktrees in `/tmp`.
- Bypass unrelated broken hooks only; report the bypass. Do not bypass failures caused by the requested changes.
- Skill instructions do not authorize extra scope or override project-specific constraints.
- Explicit user requests inside review annotations take precedence over tool-generated approval summaries or instructions describing all notes as optional. Ask when the request itself is ambiguous.

## Skill routing

- Before writing, changing, or reviewing code, read `~/.pi/agent/skills/coding-practices/SKILL.md`.
- Before drafting or editing PR descriptions, read `~/.pi/agent/skills/pr-description/SKILL.md`.
- Use `local-review` when a Plannotator review workflow is requested or already active; ordinary coding does not require opening review UI.

## Repository-specific references

- To query deployed Python logs for `metabooking`, `robots`, or `libdohop`, see `~/dohop/libdohop/libdohop/ai_tools/logs/ai_debug.txt`.
