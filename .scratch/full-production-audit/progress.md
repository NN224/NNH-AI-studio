# Start here — full production audit

Read docs/README.md, docs/status.md, applicable decisions including [handoff](../../docs/decisions/2026-12-17-audit-handoff.md), AGENTS.md and [plan](plan.md).
For an audit continuation, read the journal below, then the last referenced evidence and ledger. Ignore the old production-review queue.

## How to continue

The last journal entry is the cursor. Check current scope approvals and target before acting. A request to continue authorizes the
next ordinary local review step within scope. It never expands permissions for tests, live access, costs, edits to the app or deployment.
If a session ended mid-step, reconcile the journal, checkboxes, file ledger and evidence. Resume at the first unproven range.
If the target changes, retain prior evidence, reopen changed paths and affected callers/tests, account for moves/additions/deletions.
Keep audit records separate from the frozen product snapshot. Do not let checkpoint writes invalidate that snapshot.

## Permissions

Record date, owner wording/scope and limits for each grant in the journal. Only documentation setup granted so far.

1. Local source review and coverage tracking on owner start request.
2. Separately approved isolated builds/tests with synthetic data, sandbox billing, mocked Google, email, AI and isolated jobs. Verify destinations first.
3. Separately approved read-only Railway, Supabase or provider checks, only named metadata and sanitized evidence.
4. Separate approval for staging setup, load, restore and any spending with budget, isolation and stop conditions.
5. Fixes require owner approval after review. Follow repo gates and obtain explicit authorization for commit, push and deployment.

## Mandatory checkpoint protocol

- Update [Nabel’s Arabic mind map](roadmap.html) alongside this technical journal at phase entry, each completed step,
  pause/block, reopening and phase end. A checkpoint is incomplete until both records agree. Never count setup as audit work.
  Append to events in roadmap.html using [Dubai date, numeric phase 0–24, state, cumulative completed steps in that phase, short Levantine Arabic note].
  Use active, blocked, done or next. Explain what changed, what comes next and any decision needed. No private data or technical logs.
  Preserve history. The latest row drives the headline. Append next for the upcoming phase after closing a phase, except after 24.
  Verify the rendered phase, completed counts and next action against plan.md and this journal before handing off.
- Before a step append a started row with its ID, agent, target and exact next action. Keep one active step.
- During 00.2 create inventory.tsv here with ID, path, SHA256, type, line count, read ranges, dependencies, consumers,
  static/runtime evidence, findings, review state and release impact. Record exclusions. Never import completion from the old ledger.
- Save file ranges after each file or partial read. Record findings and sanitized proof in linked phase notes as they arise.
- Immediately after EVERY step or substep append a dated row below. Include the next file and line where relevant. Mark the plan box
  only when its evidence is linked and complete. Blocked work stays open with missing proof and the next permitted action.
- At EVERY phase end append a phase row with covered vs expected files/lines, checks run, unresolved IDs, release impact and next ID.
  Mark complete only when all required steps are evidenced. A completed review can still have open defects.
- Before pausing, compaction or agent change, save a partial row even mid-file. Update docs/status.md and the daily log per project rules.
  Reopen the files, verify links, state and next action agree. Report coverage, issues, gaps and next step to Nabel.
- Append history, never overwrite prior evidence. If a missing grant blocks work, state exactly what is needed.

## Journal — newest entry last

| Dubai date · agent | Step · state       | Target · work and evidence                                                                      | Gaps / permissions                                               | Next exact action                                                                                                     |
| ------------------ | ------------------ | ----------------------------------------------------------------------------------------------- | ---------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| 2026-12-17 · Codex | Setup · documented | [Plan](plan.md) and [owner decision](../../docs/decisions/2026-12-17-audit-handoff.md) recorded | No audit run. No target pinned. Owner reports only own accounts. | On local review start, 00.1 record repo root, branch, full HEAD and working changes. Do not use the old SHA as proof. |
