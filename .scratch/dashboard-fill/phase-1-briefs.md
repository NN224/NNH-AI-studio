# Overview phase 1: briefs (owner approved the prototype, 2026-10-25)

Prototype: `app/preview/design/overview/` (static). Decision:
`docs/decisions/2026-10-25-overview-explains-and-acts.md`. Code map: `localo-ideas.md`.

Order: H1 and H2 in parallel (new files only), then H3 (layout, mounts H1/H2), then H4
(AI does the task). Reviewer (Opus session) runs gates, checks live, commits to DEV.

## Rules for every lane

- Never commit, push, merge, or start/stop the dev server (it runs on localhost:5050).
- Do not edit protected files: scripts/ultimate-check.sh, scripts/check-dependencies.sh,
  .husky/\*, .ai-docs/RULES.md.
- Tokens only (`bash scripts/check-design-tokens.sh`), logical directions, shared Card / Button /
  Badge, one orange (Button default) per view.
- Copy in `messages/en.json` and `messages/ar.json` (Arabic: formal MSA, "Google" in Latin).
  Add keys only under your own namespace, with one Edit per file; never rewrite the file.
- Data loaders follow `app/data/review-stats.ts`: isValidUUID, getCachedAuth, ownership join
  locations -> googleAccounts -> profiles. Real data only; omit what is not stored.
- New non-trivial logic gets a unit test in `tests/unit/` (jest).
- Gates before reporting: `npx tsc --noEmit -p .`, `npx eslint <your files> --quiet`,
  `npx jest <your test>`, `bash scripts/check-design-tokens.sh`.

## H1 (agy): numbers that explain themselves

New files: `app/data/overview-reasons.ts`, `lib/overview/explain-metrics.ts` (pure),
`app/(dashboard)/dashboard/locations/[id]/overview/_components/how-youre-doing.tsx`,
`tests/unit/explain-metrics.test.ts`. Namespace `overview_reasons`.

- Loader `getOverviewFacts(locationId)`: daysSinceLastPost (posts.publishedAt), postsLast7,
  postsPrev7, newLowStarReviews7 (rating <= 2, last 7 days), unrepliedLowStar.
- Pure `explainMetrics(comparison: PeriodComparison | null, facts, auditSignals)`: for each of
  views, searches, calls, directions returns { value, previous, changePct, reason?, action? }.
  A reason only for a metric that dropped, picked from real facts (no post in N days, posting
  slowed, new low-star reviews, hours or phone signal from audit). action = { labelKey, href }
  into the existing tabs. No reason when nothing in the facts explains it; never guess.
- `HowYoureDoing` card (prototype `how-youre-doing.tsx`): four rows, value, change
  (text-success / text-danger), reason + link for drops. Props only, no fetching inside.

## H2 (Sonnet, feature-implementer): search terms tied to the profile

New files: `app/data/search-terms-match.ts`, `lib/overview/match-search-terms.ts` (pure),
`.../overview/_components/search-terms-card.tsx`, `tests/unit/match-search-terms.test.ts`.
Namespace `overview_search_terms`.

- Loader: top 5 terms of last month from `getSearchKeywords` (lib/google/performance-service.ts),
  dropping hidden and irrelevant ones per `keyword_preferences`; null on error (card hides).
- Pure matcher: case-insensitive, Arabic and English, against the description, primary and
  additional categories and the last 10 published posts. Returns where each term was found.
- Card (prototype `search-terms-card.tsx`): term, monthly impressions ("<15" shown as is),
  "In your profile" or "Missing" with an "Add" link to the Profile description section.

## H3 (Sonnet, ui-implementer, after H1 and H2): the new Overview layout

Rebuild `overview-content.tsx` to the prototype: header card (name, rating, open now, profile
score from the audit, "N things need you today"), then `max-w-7xl` grid
`lg:grid-cols-[minmax(0,1fr)_320px]` with sticky aside. Main: "Needs you today" queue from the
existing pieces (priority card, review drafts, suggested post, more priorities), WHY line on
each, first card holds the only orange button. Aside: HowYoureDoing + SearchTermsCard (data
added to page.tsx Promise.all). MetricsStrip and NarrativeHero are replaced; delete what becomes
unused (knip runs in the hook). Update skeletons. Mobile: one column, queue first.

## H4 (feature-implementer, after H3): "Let the AI do it" on a profile task

For the description gap only: generate with `generateDescription` (paid feature; free shows the
existing link), show the draft inline, approve saves through the existing profile save action,
reject discards. Nothing reaches Google without the click. Other gaps keep their links.
