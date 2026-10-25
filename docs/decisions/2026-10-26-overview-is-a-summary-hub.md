# Overview is a summary hub: one card per tab, each with a clear verdict

Date: 2026-10-26. Decided by: the owner. Replaces the queue layout of
`2026-10-25-overview-explains-and-acts.md` (its data pieces stay: reasons for numbers, review stats,
profile score, audit signals).

## Decision

The Overview lets the customer know the state of everything without opening other tabs. One card
per area, each showing part of the information, a verdict, and a button to the full tab:

- Posts: last post date; a ready suggested post previewed inside. Verdict: good if the last post is
  7 days old or less. Button: Posts (opens the suggestion in the composer).
- Reviews: rating, count, star distribution, reply rate, unreplied count (low-star called out).
  Verdict: good if nothing is unreplied.
- Profile: completeness and which sections are missing. Verdict: good at 90% or more.
- Audit: score and the top two findings. Verdict: good with no critical/warning finding. Button: the
  audit (Profile tab side column, since the standalone audit page was merged away).
- Performance: views, searches, calls, directions with change. Verdict: good unless views dropped
  more than 10%; a drop carries its likely reason.
- AI assistant: a message built in code from the customer's data (no AI cost until clicked), two
  ready questions, AI replies left this month. No verdict.

## Why

The page is called Overview: when an area is fine, its card says so and the customer has no reason
to visit that tab. The queue layout made the customer read tasks without seeing the whole picture.

## How to apply

Prototype on `/preview/design/overview` first, owner approves, then implementation. The queue,
the aside and the search-terms card leave the Overview (search terms may move to Performance).
