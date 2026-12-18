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

| Dubai date · agent                 | Step · state                                 | Target · work and evidence                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               | Gaps / permissions                                                                                                                                                                                                                                                      | Next exact action                                                                                                     |
| ---------------------------------- | -------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| 2026-12-17 · Codex                 | Setup · documented                           | [Plan](plan.md) and [owner decision](../../docs/decisions/2026-12-17-audit-handoff.md) recorded                                                                                                                                                                                                                                                                                                                                                                                                                          | No audit run. No target pinned. Owner reports only own accounts.                                                                                                                                                                                                        | On local review start, 00.1 record repo root, branch, full HEAD and working changes. Do not use the old SHA as proof. |
| 2026-12-18 · Claude Code (captain) | 00.1 · done                                  | Repo NNH-AI-studio, branch friday/you-are-the-captain-responsible-for-the-26aa, HEAD cfb4b8e6f740ed72d0e1475b0a79362e63cbddb3, clean tree. Grants: owner start request (local review, 2026-12-17); owner "اي موافق" + "قلت لك موافق، ما تسألني، كملوا" (2026-12-18) = read-only Supabase catalog queries (no row data) for this audit                                                                                                                                                                                    | Deployed SHA not confirmed (Railway not read)                                                                                                                                                                                                                           | 00.2 inventory.tsv                                                                                                    |
| 2026-12-18 · Claude Code ×4 slices | Static slice review · done (not a plan step) | Read-only code review in four parallel slices, no source edits, type-check passed in each: [t1-app](findings/t1-app.md) app/ 617/617 files, 0 crit/4 high/46 med; [t2-ui](findings/t2-ui.md) components/hooks/i18n/messages/public 162 files, 0/11/39; [t3-lib](findings/t3-lib.md) lib/ 66 findings, 10 high; [t4-data-config](findings/t4-data-config.md) drizzle/schema/scripts/CI/config 31+ findings, 0 crit. Feeds 03.1, 06.1, 07.2, 08.1, 16.1, 17.1, 19.2; no plan box ticked (inventory, runtime proof missing) | Live checks run: T4-16 and T4-17 refuted (no anon/auth grants; 0063 applied); T4-20, T4-22 confirmed; new storage finding: post-media UPDATE/DELETE and post-media/posts INSERT not owner-scoped. Not run: browser, tests, Railway, Google. pnpm i18n:audit failed (T1) | Owner triage of highs; then 00.2                                                                                      |
