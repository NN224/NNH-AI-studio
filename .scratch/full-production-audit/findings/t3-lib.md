# T3 — lib/ findings

Status: needs-triage (lib/ review complete; gaps listed under "Not verified")
Target: branch `friday/audit-lib-server-logic-security-billing-5b96`, HEAD `cfb4b8e6f740ed72d0e1475b0a79362e63cbddb3`, clean tree.
Method: static, read-only source review on 2026-12-17/18. No tests run, no live Railway/Supabase/Google/Stripe/Resend/Upstash access, no app edits.
Each finding was read in code. "Verified by lead" means the T3 lead re-read the cited lines. Findings from slice reviewers that were not re-read are marked (slice).
Customer Google content is not judged (docs/decisions/2026-10-20-customer-content-not-ours.md).

## Ranked summary

| ID           | Sev                       | Area            | One line                                                                                                                 |
| ------------ | ------------------------- | --------------- | ------------------------------------------------------------------------------------------------------------------------ |
| T3-01        | high                      | auto-reply      | AI outage → canned English template auto-posted publicly to Google                                                       |
| T3-02        | high                      | auto-reply      | batch-reply records a reply already live on Google as a pending draft → double post                                      |
| T3-03        | high                      | crypto          | token encryption fails open: no key → OAuth tokens stored plaintext silently                                             |
| T3-04        | high                      | safe-action     | raw Drizzle error (SQL text + params) returned to the client and logged                                                  |
| T3-05        | high                      | google          | no timeout on any Google HTTP call                                                                                       |
| T3-06        | high                      | google          | phone edit wipes additional phone numbers on Google (updateMask `phoneNumbers`)                                          |
| T3-07        | high                      | inngest         | daily brief processes every location in one step; retry repays all AI cost                                               |
| T3-08        | medium                    | billing         | manual-plan expiry loses rebalance on step retry → locations stay unpaused on Free                                       |
| T3-09        | medium                    | rate-limit      | dead Upstash instance adds ~4.3 s per rate-limited request (default retries)                                             |
| T3-10        | medium                    | AI              | AI adapter text generation has no timeout; up to 8 provider calls per request                                            |
| T3-11        | medium                    | AI              | global reply templates never match (`eq(col, null)`)                                                                     |
| T3-12        | medium                    | AI              | review text unwrapped in analysis prompts; output reaches auto-posted templates                                          |
| T3-13        | medium                    | AI              | failed embedding returns `[]`; retry code dead; writes to vector(768) break                                              |
| T3-14        | medium                    | AI cost         | multi-strategy reply = 3 generations for 1 quota unit; analysis/embeddings untracked                                     |
| T3-15        | medium                    | AI              | semantic context in background jobs always empty (session-bound actions)                                                 |
| T3-16        | medium                    | AI cost         | `get_review_by_id` sends whole row incl. 768-float embedding to the model                                                |
| T3-17        | medium                    | inngest         | transient Google 429/5xx turned into drafts, not retried                                                                 |
| T3-18        | medium                    | inngest         | owner's manual reply can be overwritten by AI reply (no recheck)                                                         |
| T3-19        | medium                    | inngest         | stored auto-reply delay / maxActionsPerDay never applied                                                                 |
| T3-20        | medium                    | inngest/billing | plan location cap can be exceeded on retry or across two Google accounts                                                 |
| T3-21        | medium                    | inngest         | step outputs can exceed 4 MB; lifecycle job stores user PII in Inngest state                                             |
| T3-22        | medium                    | inngest         | batch reply has no size cap (step limit)                                                                                 |
| T3-23        | medium                    | google          | only first Google business account listed                                                                                |
| T3-24        | medium                    | google          | failed comparison fetch reported as success with "stable" trend                                                          |
| T3-25        | medium                    | profile         | partial profile save: Google updated, DB not, user told "rejected"                                                       |
| T3-26        | medium                    | profile         | open/closed wrong for midnight closes and overnight special hours                                                        |
| T3-27        | medium                    | business-dna    | invented default policies/FAQ facts fed to AI as truth                                                                   |
| T3-28        | medium                    | posts           | post can be published twice (no idempotency)                                                                             |
| T3-29        | medium                    | lifecycle       | "inactive" judged by `last_sign_in_at`; active users with long sessions get paused                                       |
| T3-30        | medium                    | deletion        | account deletion leaves location-media files, Stripe customer; revoke result unchecked                                   |
| T3-31        | low                       | email           | missing RESEND key → `sendEmail` reports success in production                                                           |
| T3-32        | low                       | accounts        | suspension/deletion flags exist but nothing sets or enforces them                                                        |
| T3-33        | low                       | logging         | logger has no redaction; PII (owner emails, phones, staff names) logged                                                  |
| T3-34        | low                       | billing         | quota check-then-act race; quota resets via account delete                                                               |
| T3-35        | low                       | google          | token refresh race / stale-refresh writes; `expired` accounts keep refreshing                                            |
| T3-36..T3-44 | low/info                  | various         | see below                                                                                                                |
| T3-45        | high                      | templates       | spintax resolver strips every `{{variable}}` → literal names in (auto-posted) replies                                    |
| T3-46        | high                      | auth            | open redirect after login: `/.//evil.example` passes `sanitizeInternalPath`                                              |
| T3-47        | high (needs verification) | DB/RLS          | widget/agent/audit tables have no RLS in migrations; anon key may read visitor emails/chats                              |
| T3-48        | medium                    | chat            | client can inject system/assistant messages on first turn                                                                |
| T3-49        | medium                    | DB              | no unique (profile_id, google_account_id) → duplicate accounts on double callback                                        |
| T3-50        | medium                    | media           | image cache fetches any URL, no host/size/timeout; SVG stored publicly                                                   |
| T3-51        | medium                    | middleware      | auth skip matches `/dashboard/settings` by substring for any path                                                        |
| T3-52        | medium                    | DB perf         | no index on `google_accounts.profile_id`                                                                                 |
| T3-53..T3-66 | low/info                  | small dirs      | see Slice E                                                                                                              |
| T3-67        | high                      | ownership gate  | `verifyLocationOwnership` ignores `pausedAt`: over-limit paused locations stay writable (from T1-LOC-1)                  |
| T3-68        | high                      | hours           | special hours stored raw (`closed`), read as `isClosed`: closed holidays show open and get re-sent open (from T1-PROF-1) |
| T3-69        | low                       | secrets         | Places API key in URL query string (`api-client.ts:794`) can be recorded by tracing (from T1-API-2)                      |

Small-dirs slice (lib/db, supabase, auth, config, utils, validations, overview, notifications, insights, i18n, chat, types, listings, sync, media, venue-check, export, client, agent, images, brand-dna, api, top-level \*-ui.ts, blog.ts, constants, config/changelog.ts): see section "Slice E" at the end.

## Findings

### T3-01 · high · auto-reply posts a canned template during AI outages (verified by lead)

- File: `lib/ai/generate-reply.ts:383-400`; consumer `lib/inngest/functions/handle-new-review.ts:351-395` then `:443+` (post-reply-to-google).
- Evidence: the catch block returns `{ success: true, reply: getGracefulReviewReply(...), confidence: 0.7, usedFallbackTemplate: true }`. handle-new-review checks only `success`/`reply`, keeps `usedFallback` but never reads it, then auto-posts positive reviews. Same in `batch-reply.ts:293-455`.
- Impact: during any Claude+Gemini failure, every positive review gets the same English boilerplate publicly on the customer's Google profile (Arabic reviews included), with no approval. If `reviewerName` is empty: "Thank you so much…, !".
- Fix: in auto-post paths, treat `usedFallbackTemplate` as "save draft for approval"; or return `success:false` from `generateReviewReply` and let manual UI offer the template. Regression test: mock adapter failure → assert no `updateReply` call.

### T3-02 · high · batch reply: live Google reply recorded as draft (verified by lead)

- File: `lib/inngest/functions/batch-reply.ts:411-470`.
- Evidence: `updateReply(...)`, then `db.update(reviews)` and `db.insert(agentActions)` in the same `try`; the `catch` saves "Saved as draft because posting to Google failed".
- Impact: a DB error after Google accepted leaves the review `isReplied=false` with a pending approval; approving re-posts over the live reply.
- Fix: split into a `post-to-google` step and a `record-posted-reply` step (pattern already in `handle-new-review.ts:623-668`); fall back to draft only when `updateReply` throws.

### T3-03 · high · token encryption fails open (verified by lead)

- File: `lib/crypto/token-cipher.ts:78-87`; used by `encryptedText` in `lib/db/schema.ts:84-97,307-308`.
- Evidence: `if (key === null) { console.warn(...once); return plain; }`. No startup env validation exists (grep for env schema found none).
- Impact: if `GOOGLE_TOKEN_ENCRYPTION_KEY` is absent on a deploy, Google refresh tokens (full GBP write access for every customer) are written plaintext with one console line. Later adding the key does not re-encrypt them (needs `scripts/encrypt-google-tokens.ts`). Decryption, by contrast, throws, so a key removal breaks all syncs.
- Also: no AAD (ciphertext can be swapped between rows), single key version (`enc:v1:`) with no rotation path, `console.warn` instead of `logger`.
- Fix: throw in production when the key is missing (`NODE_ENV==="production"`); add an instrumentation-time env check; add key id to the prefix for rotation; bind row id as AAD if feasible.
- Not verified: whether production has the key and whether any plaintext rows remain (needs read-only DB check: `count(*) where refresh_token not like 'enc:v1:%'`).

### T3-04 · high · server-action errors leak SQL and parameters (verified by lead)

- File: `lib/safe-action.ts:376-377` (also `:213`, `:270` logging).
- Evidence: `// Generic Error - return message as-is  return { success:false, error: error.message }`. Drizzle 0.45 wraps failures in `DrizzleQueryError` whose message is `Failed query: <sql>\nparams: <values>` (`node_modules/drizzle-orm/errors.js:10-13`). The Postgres branch at `:382-417` is unreachable for Error instances.
- Impact: any failing query in an action shows the user SQL text and bound values (can include emails, review text, encrypted tokens, other IDs) and writes the same to logs. Also leaks Stripe/Google internal messages.
- Fix: return the message only for `UserFacingError` and billing errors; for everything else return a generic localized "Unexpected error" + `requestId`; unwrap `error.cause.code` for known PG codes; log `error.cause` without params.

### T3-05 · high · no timeout on Google HTTP calls (slice: google; verified by lead for google-fetch)

- File: `lib/google/google-fetch.ts:24`; googleapis clients in `lib/google/business-locations.ts:41-56`, `lib/google/auth.ts:87,113`; `api-client.ts:796` (Places fetch).
- Impact: a hung Google endpoint holds server actions and Inngest steps until platform kill; retries never trigger.
- Fix: `signal: init?.signal ?? AbortSignal.timeout(20_000)`; `{ timeout: 20_000 }` on googleapis clients.

### T3-06 · high · phone edit deletes additional phones on Google (verified by lead)

- File: `lib/google/location-patch.ts:153,343-345`.
- Evidence: `updateMask.push("phoneNumbers"); payload.phoneNumbers = { primaryPhone: e164 }`.
- Impact: field-mask on the parent message replaces it, so `additionalPhones` are wiped. Not confirmed live.
- Fix: mask `phoneNumbers.primaryPhone`, or send stored additional phones back.

### T3-07 · high · daily brief: one step for all locations (slice: inngest)

- File: `lib/inngest/functions/generate-daily-brief.ts:225-259`.
- Impact: run time grows with locations → step/request timeout; any retry regenerates AI for every location (cost ×N). Concurrency `limit:5` without key limits runs, not locations (`:194`).
- Fix: fan out one event per location with `concurrency.key = event.data.locationId`.

### T3-08 · medium · manual plan expiry can skip the location rebalance (verified by lead)

- File: `lib/billing/manual-plan-expiry.ts:10-31`; called in `lib/inngest/functions/account-lifecycle.ts:148-152` inside one `step.run`.
- Evidence: the UPDATE nulls `manualPlanUntil` for all expired profiles, then loops `rebalancePausedLocations(id)` sequentially. If one rebalance throws, the step retries, the UPDATE now matches nothing, returns `[]`, and the remaining profiles are never rebalanced.
- Impact: expired Pro/Agency grants keep all locations active on Free (billing leak) until some other rebalance runs. Also up to 24 h of grace because expiry is a daily 04:00 cron and entitlements (`app/data/subscription.ts`) don't check `manualPlanUntil` at read time.
- Fix: select expired ids first, then per profile in its own step: update + rebalance in one transaction; or have entitlements treat `manualPlanUntil <= now` as Free.

### T3-09 · medium · dead Upstash makes every rate-limited request slow (verified by lead; env not verified)

- File: `lib/rate-limit.ts:19-25,212-223`; `@upstash/redis` default `retries: 5`, backoff `exp(n)*50` ms (`node_modules/@upstash/redis/chunk-NB23BFCV.mjs:129-130`).
- Evidence: the file's own comment says the configured Upstash instance was deleted (NXDOMAIN). If the env vars are still set, each `limiter.limit` waits ~4.3 s of retries before the memory fallback.
- Impact: sign-in, sign-up, chat, widget, search each pay ~4 s per call.
- Also: memory fallback is per process (rolling deploys run two); `getClientIp` trusts `x-real-ip` — spoofable unless Railway overwrites it (not verified).
- Fix: unset the Upstash env or construct `Redis` with `retry: { retries: 1 }`; cache a "backend down" flag for 60 s; verify which header Railway sets.

### T3-10 · medium · AI adapter has no timeout and doubles retries (verified by lead)

- File: `lib/ai/adapter.ts:94-110,117-133`; `lib/ai/config.ts:109-110`.
- Evidence: `runTextGeneration` passes no `timeout` (AI_CONFIG.timeout 45 s is unused); `maxRetries: 3` on Claude then 3 again on Gemini, falling back on every error (including 400s).
- Impact: hung requests; up to 8 billed calls per generation; failed-attempt tokens never tracked. `maxOutputTokens.reply` (600) is used for every `generateAIResponse` caller (analysis, descriptions), which can truncate.
- Fix: pass `timeout: AI_CONFIG.timeout`; fall back only on 429/5xx/timeout; per-action output caps.

### T3-11 · medium · global templates never match (verified by lead)

- File: `lib/ai/review-analysis/template-router.ts:103-110`.
- Evidence: `// @ts-expect-error  eq(reviewTemplates.locationId, null)` → SQL `location_id = $1` with NULL, never true.
- Impact: owner's account-wide templates are ignored in auto-reply; AI path runs instead (cost).
- Fix: `isNull(reviewTemplates.locationId)`.

### T3-12 · medium · untrusted review text in analysis prompts (slice: ai)

- Files: `lib/ai/review-analysis/index.ts:88,160`; `enhanced-analyzer.ts:176-180`; consumer `handle-new-review.ts:296-299`.
- Impact: model output (`reviewSummary`, `staffNames`) fills template variables of auto-posted replies; a reviewer can steer public text if the owner's template uses them. Tool results also return review text unwrapped (`tools/reviews.ts:84-104,207-214,371`; `analytics.ts:120-161`) and the one wrapper doesn't escape `</untrusted_customer_content>`. Same for `lib/services/daily-brief-service.ts:215` (drafts only). Memory values injected unescaped (`memory/memory-injector.ts:236-314`; same tenant only).
- Fix: one shared `wrapUntrustedContent` with escaping in every prompt/tool result; cap `reviewSummary` length; strip URLs before template resolution.

### T3-13 · medium · failed embeddings return `[]` (slice: ai)

- File: `lib/ai/embeddings.ts:34-37,50-64`; callers `app/actions/embeddings.ts:95`, `lib/inngest/functions/sync-location-kb.ts:221`, `lib/ai/memory/index.ts:191,210`, `pattern-detector.ts:246-259`.
- Impact: retry loop never runs; empty vectors reach `vector(768)` columns and fail inserts/batches.
- Fix: return `null` or throw; check `length === 768` before writes.

### T3-14 · medium · AI cost accounting gaps (slice: ai + inngest)

- `lib/ai/tools/reviews.ts:478-509`: one `assertQuota`, three generations, two thirds of tokens untracked, six semantic searches.
- `lib/ai/review-analysis/index.ts:81,153`, `enhanced-analyzer.ts:169`, `lib/inngest/functions/review-analyzer.ts:176-289`: up to two model calls per review, no plan gate, no usage tracking; first sync analyses all history.
- Embeddings per chat message (`semantic-router.ts:541`, `memory/index.ts:253`) untracked.
- `track-usage.ts:5-8,67-69`: Haiku 5.5 price not verified; unknown models priced as Haiku silently.
- Fix: track every call; count 3 units for multi-strategy; plan-gate bulk analysis.

### T3-15 · medium · semantic context empty in background jobs (slice: ai)

- File: `lib/ai/generate-reply.ts:85-124` calls `createSafeAction` actions that need a cookie session; in Inngest they return Unauthorized and the catch returns empty context.
- Fix: call the underlying data functions with the already-authorized `locationId`.

### T3-16 · medium · whole review row incl. embedding sent to the model (slice: ai)

- File: `lib/ai/tools/reviews.ts:131-134` (`findFirst` without `columns`); also persisted in tool invocations (`lib/chat/persisted-tool-invocations.ts:93`).
- Fix: select explicit columns.

### T3-17 · medium · transient Google errors become drafts (slice: inngest)

- `handle-new-review.ts:450-621`, `batch-reply.ts:457`. Fix: rethrow on `isRetryable`; draft only after retries.

### T3-18 · medium · AI reply can overwrite owner's manual reply (slice: inngest)

- `handle-new-review.ts:246-266` checks `isReplied` before multi-second AI work, not before `updateReply` (`:583`). Fix: re-read inside the post step.

### T3-19 · medium · auto-reply delay and daily cap not applied (slice: inngest)

- `LocationSettings.autoReply.rules.*.delay`, `maxActionsPerDay`, `requireApprovalFor` (`lib/db/schema.ts:223,228`, written by `app/actions/auto-reply.ts:65-66`) have no reader. Fix: enforce or delete the fields and the UI.

### T3-20 · medium · location cap can be exceeded (slice: inngest)

- `sync-locations.ts:285-287,404-421`, `utils/location-plan.ts:76-85`: memoized count vs non-memoized inserts on retry; concurrency keyed by account, not profile; rebalance only on live-status changes. Fix: recount inside insert step, add profile concurrency key, always rebalance after inserts.

### T3-21 · medium · step payload size and PII in Inngest state (slice: inngest)

- `sync-posts.ts:153-253`, `sync-media.ts:167-193`, `account-lifecycle.ts:155-187` (every profile's email + name). Fix: upsert inside fetch steps, return ids/counts only.

### T3-22 · medium · batch reply size uncapped (slice: inngest)

- Schema `z.array(...).min(1)` in `app/actions/reviews.ts:731-736` (t1 owner); 2 steps per review. Fix: `.max(100)` or chunk.

### T3-23 · medium · only the first Google account is listed (slice: google)

- `lib/google/business-locations.ts:44` `accounts?.[0]?.name`. Fix: page all accounts.

### T3-24 · medium · failed comparison shown as "no change" (slice: google)

- `lib/google/performance-service.ts:266-344`. Fix: return `success:false`/`partial`.

### T3-25 · medium · partial profile save (slice: profile + google)

- `lib/profile/apply-profile-changes.ts:103-209`: main PATCH succeeds, attributes PATCH fails, DB write skipped, user told "rejected". Also 403 not mapped to reconnect; null `googleLocationId` builds `/v1/null`. Fix: persist after first success, report partial.

### T3-26 · medium · opening-hours status wrong (slice: profile)

- `lib/profile/opening-hours.ts:370-379,389` (`closeTime.hours ?? 24` for omitted midnight); `:335-350` overnight special hours never open; `lib/business-dna/extractors.ts:1025-1033` midnight shown "12:00 PM". Important for nightclub profiles. Fix: treat missing hours as 0 when `closeDay !== openDay`; handle close <= open as overnight.

### T3-27 · medium · invented default facts reach AI output (slice: business-dna)

- `lib/business-dna/extractors.ts:217-817,1090-1255` default refund/booking policies and FAQ answers ("Returns accepted within 14 days", "wheelchair accessible") → `business_dna` → reply prompts (`generate-reply.ts:214-218`) and knowledge base → posting plan. Breaks AGENTS.md "No invented claims". Fix: null defaults; mark template answers unconfirmed and exclude from prompts.

### T3-28 · medium · double publish of posts (slice: posts)

- `lib/posts/publish-post.ts:148-272`: Google create before DB insert, no idempotency key; quota check-then-act in `app/actions/posts.ts:144-160` (t1). Also logs Google `responseBody` (`:203-208`) which can echo post text. Fix: idempotency key or advisory lock.

### T3-29 · medium · inactivity measured by last sign-in (verified by lead; Supabase semantics not verified live)

- File: `lib/account-lifecycle/policy.ts:48-55`; data from `auth.users.last_sign_in_at` (`account-lifecycle.ts:155-170`).
- Impact: GoTrue updates `last_sign_in_at` on sign-in grants, not on refresh-token grants. A free user who stays signed in and uses the app daily is paused after 30 days and emailed "You have not signed in for 30 days", then disconnected at 90. Only active in `ACCOUNT_LIFECYCLE_MODE=enforce`.
- Fix: track app activity (e.g. `profiles.last_seen_at` updated by middleware at most hourly) and use it.

### T3-30 · medium · account deletion is incomplete (verified by lead)

- File: `lib/account/delete-account.ts`.
- `location-media/{locationId}/logo|cover` files (public bucket, `lib/supabase/media-storage.ts:12-23`) are never deleted, on account deletion or location removal (grep: no remover).
- Stripe customer (`stripe.customers.del`) not deleted; billing PII remains at Stripe (policy question).
- Google revoke (`:184-188`) ignores the HTTP status; a 400 is logged as success.
- Order: Google tokens revoked before the DB transaction; if the transaction fails the account stays with revoked tokens. If `auth.admin.deleteUser` fails after DB delete, an auth user remains with no profile.
- `subscriptions.list` reads one page (default 10).
- `aiUsageLog` deleted → re-signup with same email resets quotas (see T3-34).
- Verified fine: all tenant tables reference `profiles`/`locations` with `onDelete: cascade` (checked every `profileId/userId/locationId` FK in `schema.ts`); `semanticSearchCache` (no FK) is deleted explicitly; widget sessions (`set null`) deleted explicitly. Not checked: tables created only by `supabase/migrations` (review embeddings) — owned by the DB thread.
- Fix: remove `location-media/{id}/` prefixes for all user locations (and on location removal); check revoke `response.ok`; decide on Stripe customer deletion; order external revoke after DB commit.

### T3-31 · low · missing email key reports success (verified by lead)

- `lib/email/send-email.ts:36-43`: returns `{ success:true, id:"dev-skip" }` in any environment and logs `to` (PII). Fix: fail in production.
- Templating: `lib/email/layout.ts` provides `escapeHtml`; `account-lifecycle/emails.ts` escapes the name. `layout` interpolates `title`, `paragraphs`, `cta.url` raw by contract (trusted copy). `delete-account.ts:352` interpolates the user's own `email` unescaped (low). Callers in `app/actions/contact.ts`, `public-chat.ts` escape message bodies; their `row()` helper and subject lines are t1's to confirm.

### T3-32 · low · suspension / soft-delete flags are dead (verified by lead)

- `profiles.isSuspended/suspendedAt/suspendedUntil/isDeleted` (`schema.ts:283-291`): nothing sets them; `createSafeAction` (`lib/safe-action.ts:170-182`) and middleware don't check them; only `generate-daily-brief.ts:83-84` filters them. There is no way to suspend an abusive account. Fix: enforce in safe-action/middleware and jobs, or drop the columns.

### T3-33 · low · logging hygiene (verified by lead for logger; slice for call sites)

- `lib/logger.ts`: no redaction or key allow-list; `JSON.stringify(context)` with no circular-safe guard (a circular object throws inside a catch block); `...context` can overwrite `level`/`message`.
- PII call sites: `notify-new-reviews.ts:145`, `weekly-performance-email.ts:236` (owner email), `sync-locations.ts:358-360` (whole location incl. phone), `handle-new-review.ts:282` (staff names), `send-email.ts:41` (`to`), `generate-reply.ts:367` stores reviewerName in `aiUsageLog.metadata`.
- Refuted: Google OAuth tokens in logs — `logError` writes only message/stack; installed gaxios 7.1.3 redacts tokens.
- Fix: redact helper; mask emails (`maskEmail` exists in `account-lifecycle.ts:42`).

### T3-34 · low · quota race and reset (verified by lead)

- `lib/billing-gate.ts:88-106`: count from `ai_usage_log` (`app/data/subscription.ts:104-130`) before the work; parallel requests all pass. Usage rows are deleted on account deletion. Fix: reserve a usage row before generation, or accept and document.

### T3-35 · low · Google token refresh (verified by lead)

- `lib/google/api-client.ts:420-501`: no per-account lock (parallel jobs each refresh); the refreshed access token is written without checking the row still holds the same refresh token (a stale job after reconnect writes a token from the old grant); `status === "expired"` still refreshes (only `disconnected` short-circuits); `tokenExpiresAt === null` returns the stored token forever. `markAccountExpired` compare-and-set is correct.
- `safeGoogleFetch` (`:184-269`): Retry-After HTTP-date form ignored; quota detection good. `fetchCoordinatesFromPlaceId` (`:774-835`) interpolates `placeId` unencoded and falls back to the public Maps key.
- File is 1043 lines (AGENTS.md §4).

### T3-36 · low · subscription quantity update not atomic (verified by lead)

- `lib/billing/subscription-quantity.ts:42-56`: Stripe updated, then DB; a DB failure leaves Stripe charging more until the webhook syncs. `totalCents` from local price table, not Stripe. Fix: rely on webhook as source of truth, return Stripe's amounts.

### T3-37 · low · Stripe module throws at import (verified by lead)

- `lib/stripe.ts:4-6`: any module importing it fails to load without `STRIPE_SECRET_KEY` (fine in prod, breaks tests/dev builds); delete-account imports lazily for this reason. Info.

### T3-38 · low · inngest misc (slice)

- Per-post queries and hourly `updatedAt` churn (`sync-posts.ts:267-457`); shared `lastSyncStatus` across sync kinds; KB sync concurrency per account → duplicate FAQ rows; disconnect leaves tokens stored (`account-lifecycle.ts:80-133`); weekly email ignores paused locations; dead functions `analyzeReviewJob`, `processMemoryLearning` (no producers); `InngestEvents` type missing two cron events.

### T3-39 · low · google misc (slice)

- Dead `createPost`/`convertToGooglePostRequest` (`lib/google/posts.ts:203-376`) build invalid OFFER posts; local-time vs UTC date math (`performance-service.ts:824-849,1325-1369`); clearing social links masks all 8 attributes; categories patch without primary; attribute catalogue not paged; below-threshold keyword counts fixed at 15; event date strings not validated.

### T3-40 · low · AI misc (slice)

- Tool guard knows only five ID field names (`tools/access.ts:160-241`); model-supplied `userId` read on tool input (dead, but Pro check skipped if owner missing: `tools/reviews.ts:155,170,478`); substring keyword routing ("hi" in "this"); memory check-then-insert races; fire-and-forget update without catch (`template-router.ts:295-301`); unbounded queries (`analytics.ts:88-105`, `reviews.ts:325-343`); `intent-embeddings.json` loaded by index pairing without validation.

### T3-41 · low · assistant/profile misc (slice)

- Report number checks drop the sign (`assistant/reports/text-checks.ts:14`); review-analysis model text never number-checked; substring business-type matching ("bar" in "barber"); unique-key races on first insert (`create-default-dna.ts:46`, `notification-service.ts:75`); Dubai vs UTC day/month boundaries; test-only path in `audit/signals.ts:302-315`; unchecked casts.

### T3-42 · info · dead code

- `lib/services/ai-learning-service.ts` (427 lines), `brief-schedule.nextWeeklyBriefDate`, `reviews/rating-math.fiveStarReviewsNeeded`, `reviews/overview-review-drafts.ts`, `reviews/template-selection` sort helpers, `reviews/review-agent-actions.parseReplyReviewActionData`, `ai/reply-confidence.ts`, `google/posts.ts` builders, `crypto/token-cipher.resetTokenCipherWarningForTesting` (tests only, acceptable).

### T3-43 · info · docs that contradict code

- `lib/ai/README.md`, `lib/ai/TROUBLESHOOTING.md` (wrong env names, nonexistent scripts and fallbacks); tool counts in `tools-guide.ts`; "Gemini 2.0 Flash" comment in `generate-reply.ts:139`; `widget-mode.ts:55` hardcodes prices.

### T3-44 · info · size limits (AGENTS.md §4)

- Over 400 lines: `google/performance-service.ts` 1383, `business-dna/extractors.ts` 1374, `google/api-client.ts` 1043, `ai/semantic-router.ts` 1041, `services/daily-brief-service.ts` 835, `inngest/functions/sync-reviews.ts` 798, `handle-new-review.ts` 710, `sync-locations.ts` 709, `tools-data/seo-checklist-items.ts` 703, `ai/tools/reviews.ts` 587, `batch-reply.ts` 534, `sync-posts.ts` 509, `sync-media.ts` 461, `review-generator-ui.ts` 454, `profile/opening-hours.ts` 430, `ai-learning-service.ts` 427, `google/location-patch.ts` 426, `safe-action.ts` 420. Many functions over 50 lines (largest: `generateDailyBrief` ~385, `generateReviewReply` ~260, `publishLocalPost` ~240).

## Slice E — small lib dirs

### T3-45 · high · template variables destroyed by spintax (verified by lead)

- File: `lib/utils/template-resolver.ts:70-90` (spintax `/\{([^{}]+)\}/g` loops until no braces) runs before `VARIABLE_PATTERN` `/\{\{([a-zA-Z_]+)\}\}/g` (`:100`).
- Evidence: the slice reviewer ran the real `resolveTemplate` in jest (a temporary test, since deleted): `"Hi {{first_name}}, {thanks|thanks} for {{rating}} stars"` → `"Hi first_name, thanks for rating stars"`.
- Impact: every template reply contains raw variable names. Callers: `app/actions/review-templates.ts:346`, `lib/ai/review-analysis/template-router.ts:273`, which feeds handle-new-review's template path → auto-posted to Google for positive reviews (template path at `handle-new-review.ts:~340`, then step 6b).
- Fix: resolve variables first, or make the spintax regex skip doubled braces; add a unit test.

### T3-46 · high · open redirect after login (verified by lead)

- File: `lib/auth/redirect-utils.ts:16-26`. The `//` check runs on raw input; `new URL("/.//evil.example", base).pathname` is `//evil.example` (checked in node).
- Consumer: `components/auth/login-form/sign-in-form.tsx:62` `router.push(postLoginPath)` (t2 owner). Server callers prefix `baseUrl` and stay same-origin.
- Fix: after parsing, reject results starting with `//` or `/\`, or require `url.origin === INTERNAL_REDIRECT_BASE` and re-check the output. Add a test.

### T3-47 · high (needs verification) · tables readable with the anon key

- No migration enables RLS on `widget_handoff_requests` (email, name, message), `widget_chat_messages`, `widget_chat_sessions`, `agent_interactions`, `audit_logs`, `subscriptions`, `revenue_metrics`, `agent_chat_sessions`, `agent_chat_messages` (`drizzle/0010,0020,0030-0033,0036`); `0063` revokes writes only.
- Impact if RLS is off live: `GET /rest/v1/widget_handoff_requests` with the public anon key reads visitor PII. Owned by DB thread (2qt233tJ); needs Supabase advisor / live check.
- Fix: enable RLS with no policies, or `REVOKE SELECT FROM anon, authenticated`.

### T3-48 · medium → low for public route · chat role injection (slice)

- Update 2026-12-18 from T1 (T1-XT-4): the public route uses only the last message (must be `user`) and reloads history from DB filtered to user/assistant (`app/api/chat/public/route.ts:198-208,258-266`), so not an injection path there; narrowing the enum is hygiene. The authenticated route is confirmed by the T3 lead (2026-12-18): `app/api/chat/route.ts:937-950` takes `await req.json()` with only a TypeScript type (no zod), and on a turn with no stored history `buildModelMessagesForChatRequest` returns `convertIncomingToModelMessages(safeMessages)` (`lib/chat/chat-request-messages.ts:29-38,67-68`), which keeps each client-sent `role`, including `system` and `assistant`, and puts no length or count limit on them.
- Impact (authenticated route, medium): a signed-in user can plant system/assistant turns and an unbounded transcript on the first turn of a chat. This overrides guardrails in their own chat and spends unbounded tokens against one rate-limit unit. Tools stay owner-scoped, and writes still need approval (slice: ai), so there is no cross-tenant effect.
- Fix: in `convertIncomingToModelMessages`, keep only `role === "user"` (or only the latest user message, as the public route does), cap the message count and length, and validate the body with zod in the route (app/ part belongs to T1).
- Cross-refs: T3-22 = T1-XT-2 (publish action caps at 50, trigger schema has no max); T3-28 = T1-ACTB-2 / T1-XT-3.
- `lib/chat/chat-request-messages.ts:29-38,67-68` passes `role` through when there is no persisted history; public schema allows `system`/`assistant` (`app/api/chat/public/route.ts:90`, t1). Fix: keep only `user` roles from the client.

### T3-49 · medium · duplicate Google account rows (slice)

- `lib/db/schema.ts:300-322` no unique on `(profile_id, google_account_id)`; `lib/google/connected-account.ts:27-55` select-then-insert. Fix: unique index + `onConflictDoUpdate`.

### T3-50 · medium · unbounded image fetch, public SVG (slice)

- `lib/supabase/media-storage.ts:79-111`: `fetch(url)` no allowlist/timeout/size cap; content type guessed from `url.includes(".svg")`; SVG uploaded to public bucket. URLs come from Google media data (not traced to origin). Fix: allowlist Google CDN hosts, `AbortSignal.timeout`, byte cap, refuse SVG.

### T3-51 · medium · middleware substring auth skip (slice)

- `lib/supabase/middleware.ts:55-63` `path.includes("/dashboard/settings")` + `?error=token_expired` skips auth for any path (incl. `/api`). Defence-in-depth today. Fix: exact path match, never under `/api`.

### T3-52 · medium · missing index `google_accounts.profile_id` (slice)

- Every ownership join scans. Fix: add index (DB thread).

### T3-53..T3-66 · low/info (slice)

- T3-53 `lib/config/owner.ts:6-14`: owner check is case-sensitive email list, no `email_confirmed_at` check.
- T3-54 no `import "server-only"` in `lib/supabase/server.ts`, `lib/db/index.ts`, `lib/db/inngest-db.ts`.
- T3-55 `lib/notifications/weekly-performance-email.ts:235,249`: unescaped `href`, double-escaped text version, own copy of `escapeHtml`.
- T3-56 `lib/validations/post.ts:43,61,72`: `z.string().url()` accepts `javascript:`.
- T3-57 `lib/validations/review-templates.ts:212`: greeting uses server hour (UTC, not Dubai); `:191-192` no max length.
- T3-58 `lib/sync/cooldown.ts:71-77`: reconnect nulls `lastLocationsSyncAt` → free user bypasses 6 h cooldown.
- T3-59 `lib/config/subscription-plans.ts:154` free `syncIntervalHours: 24` vs 6 h cooldown (`cooldown.ts:9`); legacy pro with `paidLocations=0` gets 3.
- T3-60 `/preview` both public-localized (`lib/i18n/site-locale.ts:21`) and private (`lib/supabase/route-access.ts:5`).
- T3-61 two Postgres pools per instance (20 + 10), `parseInt` NaN risk, `DATABASE_URL!` at import (`lib/db/index.ts:33-38`, `inngest-db.ts:30`); both bypass RLS, so all scoping is app-level.
- T3-62 dead cookie deletes `sb-access-token`/`sb-refresh-token` (`lib/supabase/middleware.ts:201-202`).
- T3-63 `extractStaffNames` treats "food" as a staff name (`template-resolver.ts:573`).
- T3-64 `getPostBySlug` parses every MDX file per call (`lib/blog.ts`); no traversal.
- T3-65 size: `template-resolver.ts` 611, `updateSession` ~228 lines, `buildWeeklyPerformanceEmail` ~178.
- T3-66 `OWNER_EMAILS` export only used internally; `*-ui.ts` copy outside next-intl (existing pattern).
- Verified fine (slice): CSV export only writes numbers/dates (no formula injection); client files import only types from schema; service key not `NEXT_PUBLIC`.

## Cross-thread additions (reported by T1, re-read by T3 lead)

### T3-67 · high · paused locations bypass the plan cap on writes (T1-LOC-1)

- File: `lib/safe-action.ts:83-101`. Selects `accountId`, `isLiveOnGoogle` only; no reference to `locations.pausedAt` (grep: none in file).
- Impact: locations paused for being over the plan's location limit stay writable through every action (posts, AI replies, listings, profile edits). Only the `[id]` layout UI blocks them; Inngest syncs do honour `pausedAt`. This is a plan-limit bypass.
- Fix: refuse when `pausedAt !== null` unless `options.allowPaused` (needed for remove/resume flows) with a `UserFacingError` explaining the cap.

### T3-68 · high · closed special hours become open (T1-PROF-1)

- Files: `lib/inngest/functions/sync-locations.ts:544-546` stores Google `specialHourPeriods` unmapped (Google field `closed`); `lib/profile/opening-hours.ts:326` checks only `isClosed`; `lib/google/location-patch.ts:217` `if (sh.isClosed)` only (line 77 handles both).
- Impact: a holiday marked closed on Google shows as open in the app, and any later hours save re-sends it to Google as an open period (T1 reports 09–17), changing the customer's live profile.
- Fix: map `closed → isClosed` at sync, and accept both in `location-patch.ts:217` and `opening-hours.ts:326`; regression test with a closed special period.

### T3-69 · low · API key in URL

- `lib/google/api-client.ts:794` puts `key=${apiKey}` in the query string (also falls back to the public Maps key). URLs are recorded by HTTP tracing (T1 reports SigNoz). Fix: `X-Goog-Api-Key` header. Gemini key in URL is in app/ (T1).

T1's T1-ACTA-1 = T3-04, T1-ACTB-2 = T3-34, T1-XT-1 = T3-46 (T1 also reproduced `/%2e//evil.com`).

## Verified fine (core, lead)

- AES-256-GCM implementation: random 96-bit IV, 128-bit tag, tag checked, key length enforced, tamper and wrong-key tests exist (`tests/unit/token-cipher.test.ts`).
- `createSafeAction` authenticates with `supabase.auth.getUser()` (server-verified), validates with zod, ownership helpers join location → account → profile; `verifyReviewOwnership` reuses it.
- Billing errors pass through with metadata; manual grants refuse Stripe customers and re-check in the write (`app/actions/owner/plan-grants.ts`); Stripe webhook clears `manualPlanUntil` on apply.
- `subscriptionSyncAction` re-fetches status, so stale events cannot resurrect a canceled subscription.
- `getClientIp` avoids the leftmost XFF entry.
- `portal-return.ts` sanitizes the return path.
- AI tool tenant guard and approval gate hold (slice: ai).

## Files reviewed

- Lead (every line): `lib/crypto/token-cipher.ts` 156, `lib/stripe.ts` 15, `lib/billing-gate.ts` 106, `lib/billing/*` (manual-plan-expiry 32, manual-plan 71, portal-return 10, subscription-quantity 69, subscription-sync 35), `lib/safe-action.ts` 420, `lib/rate-limit.ts` 316, `lib/logger.ts` 200, `lib/errors.ts` 64, `lib/utils.ts` 302, `lib/email/send-email.ts` 66, `lib/email/layout.ts` 111, `lib/account/delete-account.ts` 376, `lib/account/password.ts` 43, `lib/account/profile-helpers.ts` 56, `lib/account-lifecycle/emails.ts` 70, `lib/account-lifecycle/policy.ts` 75, `lib/ai/adapter.ts` 235, `lib/google/api-client.ts` 1043, `lib/google/google-fetch.ts` 25; partial: `lib/i18n/localize-action-error.ts` 1-80, `lib/db/schema.ts` FK lines, `lib/locations/pause.ts` 70-135.
- Slice ai (every line unless noted): all 37 files in `lib/ai/`; `intent-embeddings.json` shape only; literal keyword lists skimmed.
- Slice inngest: all 31 files in `lib/inngest/` (`README-daily-brief.md` first 30 lines).
- Slice google: all 24 other files in `lib/google/`.
- Slice assistant/etc.: `lib/assistant/` (32 files; `reports/types.ts` scanned for zod shapes), `lib/business-dna/` 4 (extractors 450-815 FAQ data skimmed), `lib/profile/` 6, `lib/services/` 4, `lib/tools-data/` 1 (static copy sampled), `lib/reviews/` 15, `lib/posts/` 7, `lib/locations/` 8, `lib/audit/` 2.

- Slice E (every line unless noted): `lib/supabase/*` 5, `lib/auth/*` 4, `lib/config/*` 2, `lib/db/index.ts`, `lib/db/inngest-db.ts`, `lib/export/`, `lib/media/` 2, `lib/validations/` 3, `lib/utils/` 3, `lib/images/`, `lib/api/`, `lib/brand-dna/`, `lib/agent/`, `lib/sync/` 3, `lib/notifications/` 2, `lib/chat/` 3, `lib/listings/` 2, `lib/venue-check/`, `lib/client/` 2, `lib/i18n/` 5, `lib/overview/` 3, `lib/insights/` 5, `lib/types/` 3, `lib/blog.ts`, `lib/constants.ts`. Partial: `lib/db/schema.ts` (all FKs/indexes/uniques grepped; 255-334, 464-522, 2080-2349 read), `lib/review-generator-ui.ts` (1-60, 330-454). Grep-only (exports, `dangerouslySetInnerHTML`, `eval`, `process.env`): `lib/alternatives-ui.ts`, `blog-ui.ts`, `compare-ui.ts`, `gbp-audit-ui.ts`, `seo-checklist-ui.ts`, `tools-ui.ts`, `config/changelog.ts` — copy not checked line by line for invented claims.

## Not verified

- Live RLS state (T3-47); browser behaviour of `router.push("//evil.example")` (T3-46, reasoned from Next.js router); Supabase "confirm email" setting (T3-53); origin of URLs fetched by the image cache (T3-50).
- Live environment: presence of `GOOGLE_TOKEN_ENCRYPTION_KEY`, plaintext token rows, Upstash env, Railway proxy headers, server TZ, `RESEND_API_KEY` — no read-only live access was granted.
- Google API behaviour for T3-06, T3-23, catalogue paging — no live calls.
- GoTrue `last_sign_in_at` semantics (T3-29) — from documentation knowledge, not reproduced.
- Inngest plan step-count and timeout limits (T3-07, T3-21, T3-22).
- Empty-vector insert failure (T3-13) and session-bound actions failing in Inngest (T3-15) — read, not run.
- Haiku 5.5 pricing (T3-14).
- Tables defined only in `supabase/migrations` and storage policies — DB thread.
- No tests were run; findings are static.
