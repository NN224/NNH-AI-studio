# Overview: every block explains itself and offers an action the AI can do

Date: 2026-10-25. Decided by: the owner. Status: superseded on 2026-10-26 by `2026-10-26-overview-is-a-summary-hub.md` (layout); its data pieces are reused.

## Decision

The location Overview is built around five ideas. Competitor screenshots (Localo) were the
starting point for the ideas only; nothing is copied from their layout.

1. Numbers that explain themselves: the change, its likely reason (fewer posts this week, a new
   1-star review) and one button that acts on it.
2. Tasks from this profile's real gaps, each with "Let the AI do it", run only after approval.
3. A content calendar that fills itself: empty days show a drafted post waiting for approval.
4. Reviews ready to send: drafted replies approved in place, not a count or an "all handled" line.
5. Search terms tied to the profile: each top search says whether the description, categories and
   posts mention it, with a fix when they do not.

## Why

A metrics board leaves the customer to connect numbers to actions; our product's strength is an AI
that does the work. This also fills the page with useful content instead of empty space.

## How to apply

- Layout is designed after the content, for these blocks; not borrowed from any competitor.
- Ideas 1, 3 and 5 need new logic (reason inference, drafting posts for empty days, matching search
  terms to the profile). Before any brief: check what existing code covers (daily brief, suggested
  post, review drafts, search keywords) and what is new.
- Data rules stay: real data only; nothing that needs a paid rank or competitor API.
- Notes and the Localo comparison: `.scratch/dashboard-fill/localo-ideas.md`.

## Update 2026-10-26: phase 2 dropped

Owner's call: the content calendar (idea 3) and a one-tap "approve and publish" on the Overview are
not needed on this page. Publishing stays in the Posts tab ("Open in Posts" from the suggested post
card). Phase 1 (ideas 1, 2, 4, 5) is the finished Overview. The calendar in the static prototype
(`app/preview/design/overview/`) is not to be built.
