# Assistant reports: saved deliverables, built from our own data

Date: 2026-11-17. Decided with the owner.

The AI Assistant tab gets one-click tasks that end in a saved, reopenable report, not only a
chat answer. A competitor's action list was the inspiration; nothing of its wording or layout
is copied.

- A report is a row in `assistant_reports` (kind, title, locale, content jsonb) and opens in
  its own viewer inside the tab (`?report=<id>`), listed above the conversations.
- Numbers and facts in a report come from code reading the venue's real data. A model only
  writes wording and analysis; a kind that needs no model uses none (`schema`).
- Only kinds that work are shown. No "coming soon" cards.
- First batch, in this order: `schema` (LocalBusiness JSON-LD), `audit`, `review_analysis`,
  `posting_plan`. Second batch: monthly report, search keywords, 90-day plan, categories.
- Needs the owner's decision before any work: competitor analysis and keyword research with
  search volume (paid DataForSEO, which the 2026-10-25 decision rules out), and Google
  services (no read or write code exists).
- Not built: blog post strategy and industry analysis (no data behind them).
- The schema code never carries aggregateRating or review: Google does not accept a
  business's own rating markup.
