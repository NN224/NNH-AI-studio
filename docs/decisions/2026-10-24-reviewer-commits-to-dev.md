# The reviewing agent commits and pushes to DEV; main merges only on the owner's word

Date: 2026-10-24. Decided by: the owner. Replaces the "agents never commit, push or merge" line
of `2026-10-23-dev-branch-workflow.md` (that line was written by an agent, not the owner).

## Decision

- One agent, the owner's reviewing session in Claude Code (desktop app), reviews finished work,
  runs every gate, verifies in the browser, then commits and pushes to `DEV`. Implementing
  agents (background sessions, Droppy Code, delegated CLIs) still never commit, push or merge.
- A commit happens only when all of these pass: `npx tsc --noEmit -p .`, `npx eslint . --quiet`,
  `npx jest`, `bash scripts/check-design-tokens.sh`, and a live check of the touched pages on
  `localhost:5050`. A failing gate means no commit and a report of what failed.
- One commit per piece of work (a brief, a tab), with a message that says what was verified.
  Push to `origin/DEV` after each commit.
- `main` is merged only after the owner tests `DEV` on `localhost:5050` and says so for that
  batch. Before the merge: `git diff --name-status origin/main` after merging must be empty
  (deletions carried; see the 2026-10-23 lesson in `docs/status.md`). After a `main` deploy that
  touches `lib/inngest/`, run `curl -X PUT https://nnh.ae/api/inngest`.

## Why

The reviewer who checked the diff in the browser knows exactly what goes into the commit. A
hand-off to a separate committer lost deletions once (33 paths, 2026-10-23) and slows every batch.
A single committer keeps `DEV` always runnable and its history clean.
