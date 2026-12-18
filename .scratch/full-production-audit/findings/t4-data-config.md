# T4 — Database, migrations, scripts, build/deploy config

Status: review complete (live database state not verified, see end). Worker: Claude Code (T4). Target: worktree `friday/audit-database-schema-migrations-074f` at `cfb4b8e6`.
Read-only review. No source files edited. Severity per plan.md review standard.

## Ranked summary

| Rank | ID                                                     | Severity   | One line                                                                                                                                             |
| ---: | ------------------------------------------------------ | ---------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
|    1 | T4-32                                                  | high       | Live: any signed-in user can upload to, overwrite and delete from `post-media` (and upload to `posts`); the app never uses these buckets             |
|    2 | T4-01                                                  | high       | 27 of 79 migrations outside the journal; chain not replayable (also T4-18)                                                                           |
|    3 | T4-19                                                  | high       | `drizzle.config.ts` loads `.env.local` (= production); `push`/`generate` from today's schema would drop policies, tables and `fts` generated columns |
|    4 | T4-20                                                  | high       | Journaled `0007` really drops (confirmed live: tables gone) `answers`/`questions` under a "migration disabled" comment                               |
|    5 | T4-05                                                  | high       | No security headers or CSP at all                                                                                                                    |
|    6 | T4-23                                                  | high       | `reset-review-analysis.ts` and `cleanup-storage.ts --apply` can wipe/delete production data with no guard                                            |
|    7 | T4-24                                                  | high       | `.husky/pre-commit` discards edits to protected files with `git checkout HEAD --`                                                                    |
|    8 | T4-25                                                  | high       | Auto-translate writes English into `ar.json` on failure and breaks ICU plurals                                                                       |
|    9 | T4-03 / T4-04 / T4-02                                  | high       | CI not on `DEV`; main red for infra reasons; coverage gate 0.6 %                                                                                     |
|   10 | T4-21, T4-22, T4-30, T4-31, T4-26..T4-29, T4-06..T4-11 | medium     | see below                                                                                                                                            |
|   11 | rest, incl. T4-16 and T4-17 (refuted live 2026-12-18)  | low / info | see below                                                                                                                                            |

No critical findings remain after the 2026-12-18 live checks. T4-20, T4-22 confirmed live; T4-16, T4-17 refuted live; T4-32 found live.

## Cross-references to T3 (lib/)

- T3-47 (widget/agent tables without RLS) → confirmed as **T4-16**: no `ENABLE ROW LEVEL SECURITY` for `widget_*` or `agent_interactions` in any file under `drizzle/` or `supabase/`.
- T3-49 (no unique `(profile_id, google_account_id)`) → confirmed in **T4-22**: `grep google_accounts drizzle/*.sql | grep -iE "index|unique"` returns nothing; `schema.ts` declares none.
- T1-API-1 → confirmed as **T4-30**; T1-DATA-2 → confirmed as **T4-31**.
- T3-52 (no index on `google_accounts.profile_id`) → confirmed in **T4-22** (same evidence).

## Findings

### T4-01 · high · Migration chain is not reproducible: 27 of 79 SQL files are outside the Drizzle journal

- File: `drizzle/meta/_journal.json` (52 entries, idx 0–51, last `0051_drop_dead_rank_columns`); `drizzle/*.sql` (79 files).
- Evidence: the files missing from the journal are `0006_add_special_hours`, `0008_add_chats_and_messages`, `0009_add_location_media`,
  `0012_vector_embeddings_semantic_search`, `0037_add_supabase_url_columns`, `0043_add_ai_usage_tracking`, `0045_reset_review_analysis`
  and every file from `0052_fix_review_clustering_and_fts` to `0071_add_assistant_reports`. Duplicate prefixes: 0006, 0008, 0009, 0012, 0037, 0043, 0045.
  There are no snapshots for 0007 or for 0052 and later. No `package.json` script runs migrations (`check:db` = `drizzle-kit check` only).
  `docs/guides/local-database.md` builds the local DB with `drizzle-kit push` from `lib/db/schema.ts` because replaying the chain "would bring back dead tables".
- Impact: `drizzle-kit migrate` on an empty DB applies only the 52 journaled files and silently skips 27 (schema missing 20 later features).
  Nobody can tell from the repo which hand-written files were applied to production or in which order. Disaster recovery from migrations is not possible.
  The next `drizzle-kit generate` diffs against the stale 0051 snapshot and re-emits DDL for everything added by 0052–0071.
- Fix: take a read-only dump of the production schema (`pg_dump --schema-only`), compare it to `schema.ts`, then squash into one baseline migration
  plus a fresh snapshot (`drizzle-kit generate` after `introspect`). Mark it applied in `drizzle.__drizzle_migrations` in production.
  From then on only generated migrations go through the journal, and hand-written SQL goes in via `drizzle-kit generate --custom`.
  Rename duplicate-number files when squashing. Add a CI job that runs `drizzle-kit check` and replays migrations on an empty Postgres.

### T4-02 · high · Coverage gate is effectively off (thresholds are fractions of a percent)

- File: `jest.config.ts:68-75` — `branches: 0.3, functions: 0.7, lines: 0.6, statements: 0.6`.
- Evidence: Jest reads `coverageThreshold` values as percentages (0–100), so the gate is 0.3–0.7 %. `README.md` (test section) claims 30/70/60/60 %.
- Impact: coverage can drop to almost nothing and CI (`pnpm test:coverage`) stays green.
- Fix: measure current coverage, then set thresholds just below it (or the documented 30/70/60/60).

### T4-03 · high · CI never runs on the working branch `DEV`

- File: `.github/workflows/ci.yml:12-16` (`branches: [main, develop]`); `.github/workflows/auto-translate.yml:5` (`[main, dev]`).
- Evidence: `git branch -a` shows `DEV` / `origin/DEV`; there is no `develop` and no lowercase `dev`. GitHub branch filters are case-sensitive.
  AGENTS.md §5: all work lands on `DEV`; `main` deploys to nnh.ae.
- Impact: problems surface only on the `DEV`→`main` PR or after merging to the deploying branch.
- Fix: `branches: [main, DEV]` in both workflows.

### T4-04 · high · CI on `main` is red; both causes are infrastructure, so real failures are masked

- Evidence (`gh run view 48885669325`, 2026-12-11, main): quality, security, tests and build succeed; E2E fails at
  `pnpm exec playwright install --with-deps chromium` with `ERROR: Playwright does not support chromium on ubuntu26.04-x64`.
  `Build` workflow (`gh run view 48885669649`): SonarQube fails with `HTTP 403 … check sonar.token or SONAR_TOKEN`.
- File: `.github/workflows/ci.yml` (all jobs `runs-on: ubuntu-latest`), `.github/workflows/build.yml:10` (`macos-latest`).
- Impact: a permanently red pipeline trains everyone to ignore it, so genuine failures go unnoticed.
- Fix: pin `runs-on: ubuntu-24.04` (or bump Playwright to a version that supports the new image); renew `SONAR_TOKEN`
  or disable `build.yml` until it is valid, and move Sonar to `ubuntu-24.04` (macOS minutes cost about 10×).

### T4-05 · high · No security headers or CSP anywhere

- File: `next.config.mjs:11-130` (no `headers()`, no `poweredByHeader: false`).
- Evidence: `grep -rln "Content-Security-Policy|X-Frame-Options|Strict-Transport-Security"` across the repo (excluding node_modules/.next) returns nothing;
  `middleware.ts` sets none either.
- Impact: dashboard pages can be framed (clickjacking on reply/post/billing actions); no CSP limits XSS impact from AI/markdown/review text rendering;
  no HSTS; `X-Powered-By: Next.js` leaks the stack.
- Fix: add `async headers()` in `next.config.mjs` for `/:path*` with `Strict-Transport-Security`, `X-Frame-Options: DENY` (or CSP `frame-ancestors 'none'`),
  `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy`, and a CSP (start with `Content-Security-Policy-Report-Only`,
  nonce-based via middleware, allowing Supabase, Google Maps, Stripe and Inngest origins). Set `poweredByHeader: false`.

### T4-06 · medium · Production install ignores the lockfile, with a different pnpm major than local

- File: `nixpacks.toml:10-11` (`pnpm install --no-frozen-lockfile`, `pnpm-9_x`); `pnpm-workspace.yaml:7-9,32-34`.
- Evidence: local pnpm is 12.11.2; `pnpm-workspace.yaml` says pnpm 12 reads overrides from it while the pnpm 9 lockfile (Railway) still uses `package.json` `pnpm.overrides`,
  and sets `verifyDepsBeforeRun: false` to silence the mismatch. CI uses `--frozen-lockfile` with pnpm 9; Railway does not.
- Impact: Railway can resolve different versions than CI tested (security overrides can silently not apply); builds are not reproducible.
- Fix: `pnpm install --frozen-lockfile` in Nixpacks; pin one pnpm major across local, CI and Railway (`packageManager` field in `package.json`); keep overrides in one place.

### T4-07 · medium · Dependency advisories: 40 high, 1 critical; CI only blocks production criticals

- Evidence: `pnpm audit` (2026-12-17): 102 advisories (1 critical, 40 high, 50 moderate, 11 low). `pnpm audit --prod --audit-level=critical` exits 0.
  Production-path highs: `sharp` (libvips/libheif/librsvg, patched ≥0.35.5; processes remote images via the Next image optimizer), `zod` (memory exhaustion, ≥4.6.6;
  validates every server action), `dompurify` (≥3.5.0, direct and via jspdf), `ws` (via @supabase), `@grpc/grpc-js` / `@opentelemetry/*` (via instrumentation and inngest),
  `browserslist`, `picomatch` via next/next-intl. The critical (`cross-spawn`) is dev-only (eslint chain).
- File: `package.json` dependencies; `.github/workflows/ci.yml:221`.
- Impact: known DoS / sanitizer-bypass bugs in request-path code.
- Fix: bump `sharp`, `zod`, `dompurify`, `@supabase/*`, `@opentelemetry/*`, `inngest`; gate CI on `--audit-level=high --prod` with a reviewed allowlist.

### T4-08 · medium · Image optimizer allows any Supabase project and any GCS bucket as a source

- File: `next.config.mjs:97-117` (`storage.googleapis.com`, `*.storage.googleapis.com`, `googlevideo.com`, `**.supabase.co`).
- Impact: anyone can use `/_next/image` to fetch and resize images from arbitrary third-party Supabase projects or public buckets on Railway compute/egress (open proxy, cost abuse),
  and it feeds untrusted images into vulnerable `sharp` (T4-07).
- Fix: restrict to this project's Supabase host (`<ref>.supabase.co` with `pathname: '/storage/v1/object/public/**'`) and the specific Google hosts actually used.
  Remove the duplicate `lh3.googleusercontent.com` entry (lines 43 and 62).

### T4-09 · medium · Ownership guard and other repo gates run only locally, not in CI

- Files: `package.json` `test` = `jest --passWithNoTests && ./scripts/ultimate-check.sh`; `.github/workflows/ci.yml:82` runs `pnpm test:coverage` (jest only).
- Evidence: AGENTS.md §7 says "the pre-push check rejects actions without [ownership check]"; that check lives in `ultimate-check.sh`, which runs only via `pnpm test` and husky
  (skippable with `--no-verify`). `scripts/` is also excluded from `tsconfig.json:43` and ignored by `eslint.config.mjs:138`, so scripts are never type-checked or linted.
- Fix: add `bash scripts/ultimate-check.sh` and `pnpm run lint:baseline` steps to CI; type-check scripts with a small `tsconfig.scripts.json`.

### T4-10 · medium · Test suites overstate what they cover

- Files: `tests/integration/ai-tools.test.ts`, `tests/integration/inngest.test.ts` (assert on their own mocks; ~31 of 42 integration tests import no app code);
  `tests/e2e/golden-path.spec.ts:13-59` (never signs in; checks public pages, a redirect and the static `/api/health`); `tests/unit/example.test.ts` (`expect(true).toBe(true)`).
- Gaps: no test imports `app/api/webhooks/stripe/route.ts`, `lib/stripe.ts`, `app/actions/stripe.ts` or `app/actions/subscription.ts`; tests touch 7 of ~38 action modules;
  2 of 20 Inngest functions. Token encryption is covered (`tests/unit/token-cipher.test.ts`).
- Impact: billing, ownership on writes and background jobs are unverified; README claims of DB/API integration testing are false.
- Fix: rewrite the two integration files against real modules with edge mocks; add Stripe webhook (signature, duplicate, out-of-order) tests and one ownership test per writing action module;
  rename the golden path to a smoke test or give it a seeded non-production account.

### T4-11 · medium · Hard-coded E2E credentials and fixed IDs

- Files: `tests/e2e/{analytics-dashboard,google-api-errors,multi-location,payment-upgrade,review-reply,signup-onboarding}.spec.ts` fall back to a hard-coded test email/password
  and a fixed location UUID when env vars are unset (values not repeated here).
- Impact: if that account exists in production the password is public; `pnpm test:e2e` locally runs against `pnpm dev`, whose `.env.local` points at production (local-database.md),
  so signup/reply/payment specs can change real data.
- Fix: remove fallbacks and fail fast without env; refuse to run when `DATABASE_URL`/Supabase URL is the production host; rotate the password if the account is real.

### T4-12 · low · Workflow hygiene

- `.github/workflows/ci.yml:225` `trufflesecurity/trufflehog@main` (unpinned third-party action, supply chain) — pin to a commit SHA (medium on its own).
- `pnpm/action-setup@v2` (deprecated runtime) — v4 pinned. `NODE_VERSION: '20'` (EOL April 2026) — 22, and match `nixpacks.toml` `nodejs_20`.
- No top-level `permissions:` in `ci.yml` — add `contents: read`. Codecov `fail_ci_if_error: false` — coverage can silently stop.
- E2E readiness wait ends in `|| echo "Warning…"` (`ci.yml` wait step) — startup failures are hidden.
- `build` and `e2e` jobs each run `pnpm build`. `test:ci` runs all 5 Playwright projects but CI installs only chromium.
- Root `jest.config.ts:33-38` includes `tests/integration/**` under jsdom, while `test:integration` runs them again under node — exclude them from the root config.

### T4-13 · low · Lint configuration weaker than its header claims

- File: `eslint.config.mjs:1-13,80-81,129-150`.
- Evidence: header says "PRODUCTION MODE: Strict rules … NO suppressions"; `no-floating-promises`, `no-misused-promises`, `no-explicit-any` are `warn`; the "TODO by 2025-06-30" lapsed;
  `import/no-default-export` disabled; `scripts/**` and `*.config.*` are ignored, so the later `scripts/**/*` block (lines 187-199) is dead.
- Impact: unawaited promises in server code (lost errors, unfinished writes) pass lint. AGENTS.md "no `any`" relies on a warning.
- Fix: promote `no-floating-promises` and `no-misused-promises` to `error` for `app/` and `lib/` (with the existing baseline script); update or remove the stale header and TODO.

### T4-14 · low · Deploy config details

- `nixpacks.toml:17` `chmod -R 777 .next/standalone/.next/cache` — world-writable cache; `755` plus correct owner is enough.
- `railway.toml` `startCommand` and `nixpacks.toml [start]` both define the start command (Railway's wins) — keep one.
- `/api/health` without `?detailed=true` returns a static OK (`app/api/health/route.ts:13-18`), so the Railway health check proves liveness only, not DB readiness (overlaps T1).

### T4-15 · info · Two Postgres drivers

- `pg` (+ `@types/pg`) is imported only by `app/actions/owner/owner-health.ts`; everything else uses `postgres` (`lib/db/index.ts`, `lib/db/inngest-db.ts`).
  `knip` reports no unused dependencies. Consider moving owner-health to the shared `postgres` client and dropping `pg`.

### T4-16 · low (was critical; exposure refuted live) · Tables without RLS (protected only by missing grants)

- **Live check 2026-12-18 (Captain, owner-approved, catalog queries only, no row data, production Supabase project): exposure REFUTED.** RLS is off on `widget_chat_messages`, `widget_chat_sessions`, `widget_handoff_requests`, `agent_chat_messages`, `agent_chat_sessions`, `audit_logs`, `revenue_metrics`, `subscriptions`, `semantic_search_cache`, but `anon` and `authenticated` have no SELECT/INSERT/UPDATE privilege on any of them (service role only). `agent_interactions` has RLS on and no anon/authenticated privilege. Severity lowered to **low** (defence in depth): enable RLS so a future GRANT cannot expose them; drop the dead tables after backup.
- Files: `drizzle/0032_eager_mulholland_black.sql:1-37` (`widget_chat_sessions` with `ip_hash`, `widget_chat_messages`, `widget_handoff_requests` with `email`, `name`, `message`);
  `drizzle/0010_agent_interactions.sql:2-25`; dead tables `subscriptions`, `revenue_metrics` (0030), `audit_logs` (0033), `agent_chat_*` (0036).
- Evidence: `grep "ROW LEVEL"` finds no `ENABLE ROW LEVEL SECURITY` for any of these in `drizzle/` or `supabase/`. `agent_interactions` policies exist only in `meta/0051_snapshot.json`.
  `drizzle/0063_revoke_client_table_writes.sql:7-8` revokes only `INSERT, UPDATE, DELETE, TRUNCATE`; Supabase's default SELECT grant to `anon`/`authenticated` remains.
  `semantic_search_cache` gets RLS only in unjournaled `0012_vector_embeddings_semantic_search.sql:38`.
- Impact: anyone with the public anon key (shipped to every browser) can read every website-chat transcript and handoff email/name via PostgREST, plus Stripe IDs/MRR if the dead tables still exist.
- Fix: new migration: `ALTER TABLE … ENABLE ROW LEVEL SECURITY` on each (no policies; only the server uses them, via `app/actions/public-chat.ts`) and
  `REVOKE SELECT ON … FROM anon, authenticated`; drop the dead tables after backup. (Original text kept for history; live check above supersedes it.)

### T4-17 · low (was high; refuted live) · 0063 is unjournaled; its default-privilege revoke is narrow

- **Live check 2026-12-18: REFUTED.** `profiles` has RLS on; `authenticated` has no UPDATE privilege (0063 applied). Policies `profiles_select_own`, `profiles_update_own`, `profiles_insert_own` apply to `authenticated` only; `anon` has a table SELECT grant but no anon policy, so it sees zero rows. Remaining action: journal 0063 so a rebuild keeps it, and add `FOR ROLE` to the default-privilege revoke.
- File: `drizzle/0063_revoke_client_table_writes.sql:7-8`; old policy `drizzle/0003_cloudy_scourge.sql:173-178` `profiles_update_own`, `supabase/rls-policies.sql:21-23`.
- Impact: if 0063 never ran in production, a signed-in user can set their own `subscription_tier`, clear `is_suspended` or `locations.paused_at` from the browser console (the file's own comment).
  `ALTER DEFAULT PRIVILEGES` without `FOR ROLE` only covers tables later created by the role that ran it.
- Fix: verify grants in production; journal the revoke; add `FOR ROLE postgres` (and the role drizzle uses).

### T4-18 · high · Journaled chain fails on an empty database

- `drizzle/0008_daffy_absorbing_man.sql:94` uses `vector(768)`; `CREATE EXTENSION vector` exists only in unjournaled `0012_vector…:5` and `supabase/migrations/20241228000000…:6`.
- `0016_great_alice.sql:1,35` re-creates `keyword_task_status` and `keywords_last_task_id_idx` (from `0015:1,4`); `0016:56` drops never-created type `task_status`;
  `0042_red_pride.sql:1` re-creates policy from `0040:240`.
- Filename-order collisions: `0037_add_supabase_url_columns` before `0037_fresh_talos:2-4` (plain `ADD COLUMN` fails); `0043_add_ai_usage_tracking` before `0043_closed_hex:1` (`CREATE TABLE` fails);
  `0008_add_chats_and_messages:7-8` + `0008_daffy:107,115` create duplicate FKs; `0012_vector:25` constraint vs `0012_broken_nocturne:14` index of the same name, then `0014:16` `DROP INDEX`.
- Fix: as T4-01 (baseline from production `pg_dump --schema-only`); move superseded hand-written files to `drizzle/archive/`.

### T4-19 · high · `drizzle-kit` points at production and would emit drops

- Files: `drizzle.config.ts:5,12-14` (`config({ path: ".env.local" })`; `.env.local` → production per `docs/guides/local-database.md:5`); `lib/db/schema.ts` (no `pgPolicy`/`.enableRLS()`;
  `fts` declared as plain `tsvector` at `:405,575,1244` while `0052` made it GENERATED); `meta/0051_snapshot.json` (policies on ~40 tables; 15 tables absent from `schema.ts`).
- Impact: `pnpm drizzle-kit push` run from a normal shell targets production and would propose `DROP POLICY` everywhere, drop tables and alter `fts`; `generate` produces the same destructive migration.
- Fix: guard in `drizzle.config.ts` that throws unless `ALLOW_PROD_DB=1` when the host is the production one; declare RLS/policies in `schema.ts`; fresh baseline snapshot.

### T4-20 · high · `0007_drop_qna_tables.sql` drops tables its comment says are retained

- **Live check 2026-12-18 (Captain, owner-approved, catalog only): CONFIRMED.** No question/answer/qna tables exist in `public`; the drop ran in production. The Q&A data is gone (the comment's "retained for data safety" is false). Remaining fix: correct the file/comment; check whether a pre-drop backup exists.
- `drizzle/0007_drop_qna_tables.sql:6,9` `DROP TABLE IF EXISTS "answers"/"questions" CASCADE;` under lines 11-15 "Migration disabled intentionally … retained in production". Journaled at idx 7.
- Fix: make the file a no-op (comment the statements) or correct the comment; confirm in production whether the tables still exist.

### T4-21 · medium · Unscoped data resets and non-idempotent updates in migrations

- `0045_reset_review_analysis.sql:6,9` (`UPDATE reviews SET analyzed_at = NULL;`, `DELETE FROM review_patterns;`); `0058_dna_customized_and_kb_source.sql:3` (`UPDATE knowledge_base SET source = 'manual';`);
  `supabase/migrations/20241229100000…:13` (`UPDATE reviews SET embedding = NULL`); `0066:4`. Irreversible drops without `IF EXISTS`: `0041:5`, `0047:1-3`, `0048:5-24`, `0049`, `0050`, `0051:2-7`;
  `0046:8-27` renames/drops; `0052:95-119` rewrites big tables under ACCESS EXCLUSIVE; `0031:1` `ADD COLUMN amount real NOT NULL` without default.
- Impact: any re-run (manual apply, replay) wipes analysis, embeddings, or knowledge-base provenance for all customers and re-triggers paid AI work.
- Fix: scope updates (`WHERE … AND created_at < <date>`), never re-apply these files; take a backup before any squash.

### T4-22 · medium · RLS policy and index gaps

- **Live check 2026-12-18: CONFIRMED.** `google_accounts` has only the PK (`id`) and the `profile_id` FK: no index on `profile_id`, no unique `(profile_id, google_account_id)`.
- `0043_add_ai_usage_tracking.sql:20` `CREATE POLICY "ai_usage_select_own" … USING (…)` with no `FOR` = FOR ALL → before 0063 a user could delete own usage rows and reset AI quota. Recreate `FOR SELECT`.
- `supabase/migrations/20241228100000_storage_buckets.sql:21-23` public SELECT on `avatars` allows listing (user UUIDs); `location-media` bucket has no policy SQL in the repo.
- `supabase/migrations/20260109231101_admin_tables_rls.sql:19,39` `WITH CHECK (true)` without `TO`; targets tables dropped in `0047`. Archive it.
- No index on `google_accounts.profile_id` (`0000:5,60`; `schema.ts:302`), used by nearly every RLS policy subquery; no `UNIQUE (profile_id, google_account_id)`
  while `lib/google/connected-account.ts:27-55` does select-then-insert (duplicate accounts on concurrent OAuth callbacks); no index on `profiles.stripe_customer_id`
  (webhook lookups `app/api/webhooks/stripe/route.ts:201,503`); unindexed FKs: `notifications.related_review_id/related_action_id`, `assistant_reports.user_id`,
  `learned_patterns.source_chat_id`, `internal_tickets.pattern_id`, `agent_actions.decided_by`, `business_memory.source_interaction_id`, `widget_handoff_requests.session_id`, `dna_versions.changed_by`.
  `semantic_search_cache.location_id` FK only in unjournaled SQL. All 16 `onConflict` targets do match a unique key (verified).
- Low: `0012_vector…:139` `semantic_search_reviews` selects nonexistent `r.rating` (no callers); `0052:23` `cluster_reviews_by_topic` has no caller; orphaned enums `schema.ts:1562-1619`.
  ivfflat/GIN indexes exist only outside `schema.ts`. `handle_new_user` (SECURITY DEFINER) and triggers live in `~/nnh-backups/db-objects`, outside git.

### T4-23 · high · Scripts that write production data without guards

- `scripts/reset-review-analysis.ts:34-45`: `update(reviews).set({analyzedAt:null})` and `delete(reviewPatterns)` with no WHERE, no dry-run, no confirmation; loads `.env.local` (production).
- `scripts/cleanup-storage.ts:105-131,315-343` (`--apply`): references read once before a slow listing, no minimum object age, only 4 reference columns → deletes uploads that a concurrent sync has not yet recorded.
- `scripts/backfill-review-names.ts`: writes with no dry-run, N+1, exits 0 on failures (low). `scripts/egress-check.ts:188-190` `--reset` resets production `pg_stat_statements` (low).
- `scripts/encrypt-google-tokens.ts:161-229`: update by `id` only can overwrite a token refreshed in between; logs `google_email`; exits 0 on errors (dry-run default is good) (medium).
- Fix: shared guard (`--apply` + `CONFIRM_PROD=yes` + host check), minimum age and re-read before delete, compare-and-swap on token columns, non-zero exit on errors; delete one-off scripts.
- Good: `seed-demo-account.ts`, `stripe-setup-pro.ts`, `backfill-review-analysis.ts` have proper guards / dry-run. No hard-coded secrets found in `scripts/`.

### T4-24 · high · Pre-commit hook throws away the developer's changes

- `.husky/pre-commit:6-16` runs `git checkout HEAD -- "${file}"` when a protected file is staged, losing staged and unstaged edits (including the owner's); `--no-verify` bypasses it anyway.
- Fix: print an error and `exit 1` without touching files; protect with CODEOWNERS / branch protection.

### T4-25 · high · Auto-translate can commit English and broken plurals into `ar.json`

- `scripts/translate-i18n.mjs:373-378` pushes the untranslated batch on error and still exits 0; `:54-59` placeholder regex `/\{[^}]+\}/` breaks ICU plurals (138 in `messages/en.json`);
  changed English values are never re-translated. `.github/workflows/auto-translate.yml:96-117` passes free-text `languages` unquoted (`$ARGS`, flag injection, not shell);
  trigger `dev` never matches `DEV`; manual dispatch never reaches the PR step.
- Fix: fail on batch error; skip or parse ICU strings; retranslate changed keys; validate inputs `^[a-z,]+$`; run `scripts/i18n-quality-check.ts` before the PR.

### T4-26 · medium · Repo gates that pass while hiding failures

- `scripts/ultimate-check.sh:93` pipes knip through `grep` without `pipefail` (knip crash = "none"); `:37-41` drizzle check failure is a warning; `:46-56` ownership check is a per-file grep with 10+ excluded files;
  `:104` REST exclusion regex matches substrings. `scripts/check-eslint-baseline.sh:8-11` regex misses singular "1 error", and a lint crash counts as 0; `update-eslint-baseline.sh:16-44` writes invalid JSON on a clean run.
  `scripts/pre-deploy-audit.ts:51` `process.exit(result.status ?? 0)` passes when audit is killed.
- Fix: `set -o pipefail`, `eslint -f json | jq`, `?? 1`, make drizzle failures fatal, AST/ESLint rule for per-action ownership.

### T4-27 · medium · `validate:config` checks no environment variables; `SKIP_ENV_VALIDATION` is read nowhere

- `scripts/validate-config.ts:27-72` only checks that 5 config files exist; `SKIP_ENV_VALIDATION` (set in `ci.yml:113,173`) has no reader in the repo.
- Impact: `pnpm build` implies config validation that does not happen; a deploy missing `DATABASE_URL`/Stripe/encryption keys builds and fails at runtime.
- Fix: zod env schema run at build/start (server and public vars), honouring `SKIP_ENV_VALIDATION` in CI.

### T4-28 · medium · Scripts print partial secrets or create a risky bucket

- `scripts/verify-supabase-keys.ts:26,29` prints 30 chars of the anon and service-role keys; `scripts/test-resend-smtp.ts:22` prints 10 chars of `RESEND_API_KEY` and sends a real email.
- `scripts/setup-storage-bucket.ts:73-83,101-108` creates public `location-media` allowing `image/svg+xml` (stored XSS) and writes `test/test.png` to production.
- Fix: print only set/missing; drop SVG; unique test path then delete it.

### T4-29 · low · Obsolete scripts

- `scripts/seo-setup.sh:8-13,30-39,83` hard-codes `/Users/nabel/Projects/NNH-AI-studio`, `rm -f public/robots.txt`, then `unzip -o` any `blog-covers.zip` from `~/Downloads`, `~/Desktop` or `/tmp`; no `set -e`. Unreferenced.
- Unreferenced anywhere: `test-resend-smtp`, `reset-review-analysis`, `backfill-review-names`, `stripe-setup-pro`, `encrypt-google-tokens`, `diagnose-auto-reply`, `i18n-quality-check`, `seo-setup`
  (knip treats `scripts/**/*.ts` as entries so it never flags them). `diagnose-auto-reply.ts:92,219,363` prints reviewer names and a copy-paste UPDATE.
- Fix: delete one-off scripts; keep the rest documented in one place.

### T4-30 · medium · `google_categories` keyed on `name` only, so language syncs overwrite each other (confirms T1-API-1)

- File: `lib/db/schema.ts:104-112` (`name: text("name").primaryKey()`, `languageCode` not part of the key); upsert `app/api/internal/sync-google-categories/route.ts:166` (`target: googleCategories.name`).
- Impact: syncing `ar` replaces the English `display_name` for the same category `name` (and vice versa) for every tenant; the category picker shows whichever language synced last.
- Fix: migration to a composite primary key `(name, language_code)` (or `region_code, language_code, name`), change the upsert target to match, and filter reads by locale. Back up the table first; re-sync both languages after.

### T4-31 · medium · `location_performance_cache` is never purged (confirms T1-DATA-2)

- File: `lib/db/schema.ts:1918-1958` (has `expires_at` and index `idx_perf_cache_expires`, unique `(location_id, period_start, period_end)`).
- Evidence: the only deletes are in `lib/account/delete-account.ts`; `lib/google/performance-service.ts:81-95` treats expired rows as a cache miss but never removes them. Every new period window adds a row per location.
- Impact: unbounded table growth (rows ~ locations × distinct periods), more storage and backup size, and slower unbounded reads (per T1).
- Fix: daily Inngest cron `DELETE FROM location_performance_cache WHERE expires_at < now() - interval '7 days'` (batched), plus a `LIMIT`/period filter on reads.

### T4-32 · high · Storage buckets `post-media` and `posts` let any signed-in user write, overwrite and delete anywhere

- Source: live catalog check 2026-12-18 (Captain, owner-approved, no row data). The policies are not in the repo (no SQL under `drizzle/` or `supabase/` creates them).
- Evidence: `post-media` UPDATE and DELETE policies are `USING (bucket_id = 'post-media')` only, with no owner or folder check; INSERT on `post-media` and `posts` checks only `bucket_id`.
  `avatars` and `location-media` are correctly scoped to `auth.uid()`; `avatars` public read is expected.
- App usage (verified in code): nothing in `app/`, `lib/`, `components/` or `hooks/` uploads to or deletes from `post-media` or `posts`. Uploads go server-side to `avatars`
  (`app/actions/account-profile.ts:169-187`) and `location-media` (`lib/supabase/media-storage.ts:23,49-64`). `post-media` is only listed by `scripts/cleanup-storage.ts:19,222`.
  So the policies serve no app feature; they only open the Storage API to every session.
- Impact: anyone can sign up, take their session JWT plus the public anon key, and call the Storage API directly: delete or overwrite every customer's post image in `post-media`
  (broken or replaced images on posts, possibly re-published to Google), and upload arbitrary files to `post-media`/`posts` (free hosting of phishing or malware on the project's Supabase domain,
  storage and egress cost). Write paths do not depend on the browser client, so removing them breaks nothing.
- Fix: drop the INSERT/UPDATE/DELETE policies on `storage.objects` for `post-media` and `posts` (server uses the service role). If either bucket is still needed, scope policies to
  `(storage.foldername(name))[1] = auth.uid()::text`, set `allowed_mime_types` (no SVG/HTML) and a size limit. Check whether any live post or `suggested_posts.image_url` still references
  `post-media` before deleting the bucket. Commit the storage policies as SQL so the repo matches production.

## Files reviewed

`drizzle.config.ts`, `drizzle/meta/_journal.json`, `package.json`, `pnpm-workspace.yaml`, `next.config.mjs`, `tsconfig.json`, `eslint.config.mjs`, `jest.config.ts`,
`playwright.config.ts`, `knip.json`, `postcss.config.mjs`, `global.d.ts`, `docker-compose.local.yml`, `nixpacks.toml`, `railway.toml`, `sonar-project.properties`,
`.github/workflows/{ci,build,auto-translate}.yml`, `.husky/pre-commit`, `.husky/pre-push`, `node_modules/husky/husky` (hooks run with `sh -e`),
`docs/guides/local-database.md`, `lib/db/index.ts` (pool config, read only for context), tests (via helper: setup, mocks, integration, e2e golden path, unit counts).

## Checks run

- `npx tsc --noEmit --skipLibCheck` → exit 0.
- `pnpm audit` / `pnpm audit --prod --audit-level=critical` → see T4-07 (exit 0 for the CI gate).
- `npx knip --include dependencies,unlisted,binaries` → no unused deps; config hints only.
- `npx jest --listTests` (helper) → 160 files (156 unit, 4 integration).

## Additional files reviewed

- All 79 `drizzle/*.sql` (in full), `drizzle/meta/_journal.json`, `drizzle/meta/0051_snapshot.json` (queried), `supabase/rls-policies.sql`, all 6 `supabase/migrations/*.sql`.
- `lib/db/schema.ts` (table/enum/unique/policy/fts/vector definitions, by grep and targeted reads), all `onConflict` call sites, `lib/google/connected-account.ts`,
  `app/actions/account-profile.ts`, `lib/supabase/media-storage.ts`, `app/actions/public-chat.ts` (imports).
- All 23 files in `scripts/` in full, `scripts/eslint-baseline.json`, `scripts/demo-data/*` (structure, URLs, phones; review copy skimmed).
- `tests/setup.ts`, `tests/mocks/supabase.ts`, `tests/integration/*` (4), `tests/e2e/golden-path.spec.ts` in full; other e2e and unit files by grep (counts, skips, credentials).
- Not read: `tests/utils/test-helpers.ts` (65 lines).

## Not verified and why

- Live RLS/grants for the T4-16 tables and `profiles` were checked on 2026-12-18 (see T4-16, T4-17). T4-20, T4-22 and storage policies (T4-32) were checked on 2026-12-18 too. Still unverified live: `drizzle.__drizzle_migrations` contents, the `post-media` object count and references. Read-only query to run once approved:
  `SELECT c.relname, c.relrowsecurity, has_table_privilege('anon', c.oid, 'SELECT'), has_table_privilege('authenticated', c.oid, 'UPDATE') FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace WHERE n.nspname = 'public' AND c.relkind = 'r';`
  plus `pg_policies`, `storage.objects` policies and `drizzle.__drizzle_migrations`.
- `handle_new_user`, triggers and `functions.sql` (outside git, `~/nnh-backups/db-objects`).
- `drizzle-kit generate/push/check` output (not run: config loads production `.env.local`).
- Integration/E2E suites and the full `pnpm test` (left for the combined run); actual coverage numbers.
- GitHub secrets (`SONAR_TOKEN`, `CODECOV_TOKEN`, `OPENAI_API_KEY`, `DEEPL_API_KEY`), branch protection, whether CI's `NEXT_PUBLIC_SUPABASE_*` point at production,
  whether the hard-coded E2E account exists in production, whether any script was ever run against production.
- Railway's real install/build logs and deployed SHA (no Railway read approval).
