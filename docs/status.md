# Status: where we are

Last updated: 2026-12-18. Keep this file current and under 150 lines.
History of what was done goes in `docs/log/`, decisions in `docs/decisions/`.

## Full production audit

[Resume here](../.scratch/full-production-audit/progress.md) for every continuation. Record every step and phase there. Update [Nabel’s Arabic roadmap](../.scratch/full-production-audit/roadmap.html) at every checkpoint.

2026-12-18: 00.1 done; read-only static review of app/, components/UI, lib/ and data/config finished in `findings/` (0 critical, 30+ high). Next: owner triage of highs, then 00.2 inventory.

## Working setup

- Branches: work happens on `DEV`. The reviewing session commits and pushes to `DEV` after all gates and a live check; the owner tests on `localhost:5050` and says when `DEV` merges into
  `main` (`docs/decisions/2026-10-24-reviewer-commits-to-dev.md`).
- Any change on `main` deploys to nnh.ae on Railway. After a deploy that touches
  `lib/inngest/`, run `curl -X PUT https://nnh.ae/api/inngest` so new job settings register.
- Implementing agents never commit, push or merge; only the reviewing session does.

## How to verify

- Dev server: `pnpm dev` (port 5050). Google sign-in and Business Profile connect work locally
  (in development the callbacks follow the request origin, not `NEXT_PUBLIC_APP_URL` or
  `GOOGLE_REDIRECT_URI`); the owner added `GOOGLE_TOKEN_ENCRYPTION_KEY` to `.env.local` on
  2026-10-23.
- Production build: `npx next build`, then `npx next start -p 5055`.
- Gates: `npx tsc --noEmit -p .`, `npx eslint . --quiet`, `npx jest`,
  `bash scripts/ultimate-check.sh`. ESLint errors and server actions without
  `verify*Ownership` block the push.
- Dependencies: Railway uses pnpm 9. After dependency changes run
  `CI=true npx pnpm@9 install --frozen-lockfile` (local pnpm 12 drops `pnpm.overrides`).
- 2026-12-17: Nabel reports only owner accounts and no external users. Recheck live state before tests. See [decision](decisions/2026-12-17-audit-handoff.md).
  Session minting script and older verify notes: `.context/2026-10-20-handoff.md` (local only).

## Live now (as of 2026-10-23)

- Homepage: HeroV2 with the venue check, then FactsStrip, ReviewsStory, FeaturePair,
  SeasonsSection, Pricing, FAQ, CTA. Preview route removed.
- `/tools/gbp-audit` uses the same venue check (neighbour comparison within 2 km).
- 2026-11-01 (live on nnh.ae, main ff334a4): LinkedIn and Instagram linked in footer, /contact, /about,
  Organization `sameAs`, email footer and chat FAQ (`LINKEDIN_URL`, `INSTAGRAM_URL`, `docs/log/2026-11-01.md`).
- 2026-11-01: CI repaired (pnpm 9, coverage, test types) and Next 16.4.3 + critical security updates; SonarQube waits on a new `SONAR_TOKEN` from the owner. Detail in `docs/log/2026-11-01.md`.
- 22 Oct audit fixes (security, billing, Inngest) are on `main`; Inngest re-registered
  2026-10-23 03:42 (`modified: true`). Detail: `.context/2026-10-22-handoff.md`.
- Not verified at runtime: Stripe webhook paths with real events, Inngest throttle queuing,
  public chat widget end to end.

## In progress

- 2026-12-12: Schema Generator phases 1-2, home-page @graph and Event code from event posts live on nnh.ae (#159, #160); next: BreadcrumbList/WebPage per the owner's templates, event from a prompt; the upgraded website schema code report
  (`docs/decisions/2026-12-12-schema-generator.md`, `.scratch/schema-generator/plan.md`).

- 2026-11-17 (not committed): demo account for filming (`google_accounts.is_demo`, migration
  0070, seed `scripts/seed-demo-account.ts`); waits on review, migration and seed run
  (`docs/log/2026-11-17.md`).

- 2026-11-13 (live on nnh.ae, e3b8a1ef): owner access is `admin@nnh.ae` only
  (`docs/decisions/2026-11-13-single-owner-account.md`). Not seen with that account's session.
- Railway: `railway.json` config stops working on 2026-12-01; migrate before then.
- 2026-11-13 (live, dace5593): the contact form sends through Resend instead of `mailto:`;
  Agency inquiries ask for company, locations and phone. DNS and Railway cleanup the same day:
  `docs/log/2026-11-13.md`.
- 2026-11-13 (live, 2b014608): owner Customers page, manual plan grants with an end day
  (`profiles.manual_plan_until`, migration 0064 applied). Not checked: expiry job at runtime,
  billing settings of a manually granted account. Open with the owner: the FAQ promises white-label reports and API for Agency; neither is built.
- 2026-11-13 (live, ae6fb6bf): a newly connected Google account is synced by the server at connect; `google_accounts.last_locations_sync_at` (0065) drives the cooldown exemption and the locations page notices. Not seen live: the dispatch at connect (needs a new Google connect).
- 2026-11-13 (live, 0c4e2bbf): a profile Google does not report live shows as an inactive card
  (`locations.is_live_on_google`, 0066; `docs/decisions/2026-11-13-unverified-profiles-inactive.md`).
- 2026-11-13 (live, e02c51d9 and 74c55376): a location shared by several Google accounts keeps
  one owner; the customer chooses which profiles to import (`/dashboard/locations?pick=1`,
  `.scratch/profile-picker/spec.md`); a sync never imports by itself except an account's single
  profile. Details: `docs/log/2026-11-13-2.md`, `2026-11-13-3.md`.
- 2026-11-13 (live, 7712b457): business type from each location's Google categories
  (`docs/decisions/2026-11-13-business-type-from-categories.md`, `docs/log/2026-11-13-4.md`).
  Seen live: the owner's three locations healed from `restaurant` to `nightclub`.
- Open from 2026-11-13: location groups
  (only the first Google business account is read; needs a test group from the owner);
  per-account Disconnect in settings is live (9d7807af), a real disconnect not yet tried; Reconnect with `login_hint` is live (350b6022), the button not yet clicked on a real disconnected account; the locations list marks profiles of a not-connected account (notice, badge, no sync), live (53d4fc34), seen only in a local simulation;
  a location Google stops returning
  stays as it is; the Gemini spending cap (owner must raise it at ai.studio/spend; the
  embeddings job stops after one refused call, live since ee9de4df); the duplicate client-triggered sync right after connect.
- Rule: never `SET` through the pooler (port 6543); it left production connections read-only
  on 2026-11-13 (`docs/log/2026-11-13.md`).

- Reviews reply-flow reorganization: components moved to `components/reviews/reply-flow/`
  (old paths are re-export shims); template-builder split under 400 lines; helpers extracted to
  `lib/reviews/`. tsc + eslint clean. Remaining: split the other 5 oversized moved files
  (template-selector, auto-reply-settings, get-review-link-dialog, review-card-new,
  ai-reply-dialog, template-manager-dialog); verify the builder UI in the browser.
- Design system & craft: Impeccable audit completed (document, polish, layout, colorize);
  `DESIGN.md` documented, browser surfaces themed, directional RTL flow mirrored,
  gradient text/side-tabs purged; `impeccable detect` clean with 0 non-advisory warnings.

- Component cleanup: `.scratch/component-cleanup/plan.md` (stages 1-3 done; 21 large files
  split; every UI file under 400 lines; 45 server files still over).

## Blocked

- Fixed 2026-10-23 22:35: the owner pushed the missing 33 paths (a5fe3dcb); Railway deploy
  e5759d0c SUCCESS, live pages checked, Inngest re-registered. Lesson: Droppy Code merges do
  not carry deletions; after each merge `git diff --name-status origin/main` must be empty.
- Review poster in the reviews tab shows the venue logo as broken alt text (seen 2026-10-23,
  not checked whether pre-existing).

## Waiting on the owner

1. Testimonials: fake ones are ruled out (`docs/decisions/2026-10-22-no-fabricated-claims.md`).
   Owner to choose: case study from his own venues, or beta venues on free Pro for real quotes.
2. Translate plan names (Free / Pro / Agency) on the Arabic pricing, or keep them in English.

## Next steps, in order

1. Design system: glass theme follows `docs/decisions/2026-10-24-button-variants-and-glass-rules.md`
   (Button has four variants site-wide; one radius, one card elevation, AA primary text).
   Decided 2026-10-24: glass is the dashboard default, `?theme=` previews Paper and Night only
   (`docs/decisions/2026-10-24-glass-default-for-dashboard.md`). Audit:
   `.scratch/design-system/dashboard-audit-2026-10-24.md`. Briefs, in order:
   `.scratch/design-system/glass-rollout-briefs.md` (A glass on by default, B shared fixes,
   C one per tab). A done 2026-10-24: glass is the server-rendered default for
   `/dashboard/**` and `/preview/design/**`, `?theme=` previews Paper and Night only,
   `styles/dashboard-borders.css` removed. B done 2026-10-24: light `brand` / `destructive`,
   status tokens `danger` / `warning` / `success` / `info` (text, -bg, -border) replacing 1,079 raw
   Tailwind colours, guard widened, mobile sheet glass, tabs underline, RTL sweep (70 to 0).
   C done 2026-10-24 for locations list, overview, reviews, posts, profile, account settings
   (three parallel sessions, reviewed and committed here). One-orange calls decided, see the 2026-10-24 decision. `button.tsx` data-slot order fixed 2026-10-24.
   C done 2026-10-24 for insights, media, attributes, audit, assistant and owner pages too
   (four sessions; owner pages verified by code and gates only, no owner account in the pane).
   The four one-orange calls are decided
   (`docs/decisions/2026-10-24-one-orange-per-view-calls.md`) and applied. Brief D (shared components) done 2026-10-24: Badge destructive foreground token, Tabs ink
   active trigger and kit radii, Progress indicator ink by default, Alert slot + logical
   direction, EmptyState kit radius, Sheet and Dialog close buttons as glass ghost buttons at
   the end edge, SectionHeader icon tile neutral, dead `.bg-mesh` removed, owner tab workarounds
   removed. Decided 2026-10-24: one look site-wide (`docs/decisions/2026-10-24-one-look-site-wide.md`);
   glass is now set statically on `<html>` for every route. Homepage done 2026-10-24: new hero
   (realistic light Google phone, venue result takes the whole hero), one 1280px frame for every
   section, ranking section moved up, orange glows removed. Public pages, auth and onboarding done 2026-10-24
   (Brief E). `/status` random uptime bars and generated incidents: owner said leave as is for now, discuss later. Dashboard tab merge done 2026-10-25 (7 tabs, side columns for Reviews and Posts, one 1280px frame). Overview phase 1 done 2026-10-26 (`docs/decisions/2026-10-25-overview-explains-and-acts.md`, briefs in `.scratch/dashboard-fill/phase-1-briefs.md`): explained numbers, search terms matched to the profile, new layout, AI description fix. 2026-10-26: all seven location tabs reworked (Overview summary hub, Reviews verdict/priority/bulk thanks/ready replies, Posts ideas/photo/suggestion, Profile 'how customers see you' + one completeness model + suggested categories, Performance verdict/charts/keywords, Assistant prefill/trust/cost) and one pinned dashboard footer; details in `docs/log/2026-10-25.md`. 2026-10-26: whole public site moved to the blueprint look (`docs/decisions/2026-10-26-blueprint-look-site-wide.md`) and deployed to nnh.ae from main (ac73707e). Next: the owner tests from the board https://claude.ai/artifact/3E1NEATdk2uZYc7U1RHCmF (ticks and notes per item, read by Claude).
   `main` merges only on the owner's word.
2. 2026-10-26 (Monday): check the first free weekly brief (07:00 Dubai) and the first
   weekly performance email.
3. Language leftovers: customer emails in the recipient's language; actions that return
   `{error}` without throwing; owner admin pages (about 119 strings); unused message keys of
   the deleted homepage sections.
4. Dashboard design pass: `dir="auto"` for reviews in RTL and auth pages logical alignment done 2026-10-25; remaining: verification of merged tabs.
5. Backlog: Google services and menus (`.scratch/google-services/spec.md`); reviews widget
   (`.scratch/reviews-widget/spec.md`); WhatsApp "send report" from the venue check; real
   dashboard screenshots on the homepage.
6. Stale docs: `README.md` and `lib/ai/README.md` still mention removed scripts and
   dependencies.
7. Oversized code files: 45 server files (actions, jobs, Google clients, schema) still over 400 lines, listed in
   `.scratch/component-cleanup/plan.md`. Split each one when doing real work in that page.
