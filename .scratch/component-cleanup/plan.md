# Component cleanup: one building block per job, clear places, nothing unused

Status: ready-for-agent (owner said go on 2026-10-23)

Decision: `docs/decisions/2026-10-23-component-organization.md`.

## Measured on 2026-10-23
- Hand-built cards in about 42 files (Card from `components/ui/card.tsx` used in 48).
- Raw fields outside `components/ui/`: `<input>` 11 files, `<textarea>` 4, `<select>` 2,
  `<table>` 4.
- 5 different "nothing here" screens; a second copy of Card, EmptyState, SectionHeader and
  PageSkeleton in `components/locations/shared/index.tsx`.
- Components spread over `components/` (127 files), `app/**/_components` (65) and
  `app/**/components` (14).
- 42 component files over 400 lines; knip reports 104 unused exports.

## Stages
1. Building blocks (lead): `EmptyState`, `SectionHeader`, `Table`, `PageSkeleton`,
   `Card size="compact"` and `interactive`. Then helpers move hand-built cards, fields,
   tables and empty screens onto them, and delete the local copies.
2. Places: rename `app/**/components` to `_components`; move single-page components out of
   `components/` next to their page, and multi-page ones out of `app/` into `components/`.
3. Unused code: delete every unused file and export (knip plus a search for each), then split
   files over 400 lines.
4. Guard: extend `scripts/check-design-tokens.sh` to block raw fields, tables and hand-built
   cards.

## Progress
- 2026-10-23: stage 1 building blocks added; `components/locations/shared/index.tsx`
  deleted (its users moved to `components/ui/`). Skeleton colour changed from orange to grey.
  Stage 1 conversion sent to five helpers.
- 2026-10-23 (helper batch: attributes + settings + profile): hand-built cards moved to
  `Card size="compact"` in `attributes/_components/` (header stats, group card, Google
  suggestions), `settings/settings-client.tsx` (SettingsSection, Google-expired banner,
  notice, danger zone), `settings/loading.tsx`, and `profile/components/section-wrapper.tsx`.
  Danger outline buttons: added `Button variant="danger"`; `AlertDialogAction` now takes a
  `variant` prop (remove-location confirm uses `destructive`). Checked with tsc, eslint
  (0 errors) and jest (780 passed); pages not opened in a browser.
  Stale plan targets that do not exist: menu-tagger, menu-editor, rooms, fields under
  `locations/[id]` (routes are assistant, attributes, audit, insights, media, overview,
  posts, profile, reviews, settings).
- 2026-10-23: stage 1 finished by the lead after review: missing Card imports, 4 merge
  conflicts, 7 raw inputs, 2 native selects (now `Select`; its content export renamed from
  `CustomSelectContent` to `SelectContent`), 3 tables (now `Table`), 10 hand-built cards,
  media and keyword empty screens (old files deleted; `keyword-empty-states.tsx` became
  `keyword-skeleton.tsx`). New: `Input variant="bare"` (search bars in dialogs),
  `components/ui/faq-list.tsx` (one FAQ list for home, pricing, compare and two tools pages;
  pricing gained FAQ structured data). Guard now also blocks raw fields and tables.
- 2026-10-23: stage 3 started. Lead: unused sidebars deleted (`app-sidebar.tsx` became
  `components/layout/mobile-sidebar-content.tsx`), unused re-exports and types in
  `components/`, `hooks/`, `config/` cleaned. knip false positives listed in `knip.json`.
  `lib/` and `app/` unused code sent to three helpers.
- 2026-10-23: stage 3 done by the lead (the three helpers failed on network errors). knip now
  reports nothing: unused functions, constants, types and re-exports deleted or made private,
  duplicates merged (two copies of the Google date helpers, the `sanitizePostClaims` alias),
  unused onboarding pieces deleted. ESLint `no-unused-vars` is now an error and
  `scripts/ultimate-check.sh` runs knip, so unused code cannot come back. The one indirect use
  knip cannot see (`InngestEvents`) is marked `@public`.
- 2026-10-23: stage 2 done. `app/**/components` renamed `_components`; single-feature
  folders moved next to their pages: `components/agent` and the AI quota prompt into
  `locations/[id]/_components/chat/`, brand DNA into `locations/[id]/settings/_components/
  brand-dna/`, the sync button and category search next to their only users. The owner-only
  locations action moved to `app/actions/owner/all-locations.ts`.
- 2026-10-23: the 7 owner diagnostics pages were copies of one page (about 412 lines each);
  now one `owner/diagnostics/_components/diagnostics-runner.tsx` (plus summary, test row and
  copy helpers) and seven 20-line pages. About 2,890 lines became 625.
- 2026-10-23: splitting by the lead (all six helpers failed). An AST-based splitter moved
  secondary components out of 16 files (pricing, login and reset password, header, chat tool
  renderer, insights stat cards, daily brief, suggested post, compare page, status page,
  onboarding sync progress). Checked: tsc, eslint, 779 tests, build, pages open with no
  runtime errors.
- 2026-10-23: locations page split by hand into three folders under
  `dashboard/locations/_components/`: `locations-container/` (container 181, header, toolbar,
  list, footer, empty/first-sync/token-expired states, sync polling hook 212), 
  `command-center-card/` (card 132, header 150, stats, footer, stat card, helpers, performance
  refresh hook) and `locations-map/` (map 62, script hook, markers hook, config). The three old
  files in `components/locations/` were deleted (only the locations page used them). Code moved
  verbatim; the only structural change is `mapInstance` becoming `mapState.instance` so the
  module singleton can live in its own file. Checked: tsc, eslint, jest (785 tests),
  `scripts/ultimate-check.sh` all pass. Not verified in the browser yet.

- 2026-10-23: 5 more UI files split by hand into the page's `_components/` folder (hooks,
  small section components and typed props, behaviour unchanged): semantic-search
  (532 → 69 + 12 files), onboarding-client (925 → 233 + 5 files), owner integrations
  (608 → 45 + 9), owner data (598 → 72 + 11), owner-dashboard-client (443 → 44 + 11).
  `components/settings/google-connection-card` moved next to its only user (settings
  `_components/`). Checked: tsc, eslint (0 errors), 785 tests, drizzle, knip, design
  tokens. Not verified in the browser.

## Still open (next stage, one page at a time with screenshots)
- No UI file over 400 lines since 2026-10-23 (last ones: the reviews tab reply-flow, split into
  section folders by Kai 2 and Finn 2).
- 45 server files over 400 lines (`lib/`, `app/actions/`, `app/api/`, `lib/db/schema.ts`).
