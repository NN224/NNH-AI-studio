# Inngest Background Jobs Reference

> **Last verified against code: 2026-10-14**
> **Location:** `lib/inngest/functions/` (exported from `index.ts`)
> **Served by:** `app/api/inngest/route.ts` (`servePath: "/api/inngest"`)
> **Client:** `lib/inngest/client.ts` (id `nnh-ai-studio`, typed event map)
> **Registered:** 16 functions in 15 files (`review-analyzer.ts` exports two)

If this doc and the code disagree, the code wins. Re-check the route's `functions: [...]`
array and the event map in `client.ts` before trusting anything below.

---

## Hourly Sync Chain

```
cron "0 * * * *"  (or event app/cron.sync_all)
        │
        ▼
cron-scheduler ── selectDistinct profileId FROM google_accounts WHERE status='connected'
        │          batches of 50, 2s sleep between batches
        │  app/sync.all { userId, manual:false }      (one per user)
        ▼
sync-orchestrator ── loads the user's connected google_accounts
        │  scopeFilter reviews|media|posts → skips to per-location events directly
        │  otherwise:
        │  app/sync.account_locations { accountId }  (one per account)
        ▼
sync-locations ── pages Google locations API, upserts `locations`
        │  4 events per location, sent in one batch:
        ├── app/sync.location_reviews { locationId, accountId } ─▶ sync-reviews
        │       ├── app/review.created        (per new review)  ─▶ handle-new-review-auto-reply
        │       ├── app/review.batch_analyze  (new review ids)  ─▶ batch-analyze-reviews
        │       └── app/embeddings.generate_reviews (always)    ─▶ generate-review-embeddings
        ├── app/sync.location_media   { locationId, accountId } ─▶ sync-location-media
        ├── app/sync.location_dna     { locationId, googleLocationId, accountId } ─▶ sync-location-dna
        │       └── app/sync.location_kb { locationId, dnaId, googleLocationId, accountId } ─▶ sync-location-kb
        └── resource/posts.sync       { locationId }            ─▶ sync-posts
```

Every location therefore triggers at least 5 function runs per hour (reviews, media, DNA,
posts, embeddings), plus KB when DNA dispatches it.

Other crons (independent of the chain):

- `generate-daily-brief`: `0 3 * * *` (07:00 Dubai, UTC+4)
- `cleanup-search-cache`: `30 3 * * *` (07:30 Dubai)

---

## Registered Functions

| Function id                    | File                                                        | Trigger                                                   | Concurrency / rate limit                                       | Reads / writes                                                                                                                                          |
| ------------------------------ | ----------------------------------------------------------- | --------------------------------------------------------- | -------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `cron-scheduler`               | `cron-scheduler.ts`                                         | cron `0 * * * *` + event `app/cron.sync_all`              | none; retries 2                                                | Reads distinct `google_accounts.profile_id` (connected); sends `app/sync.all`                                                                           |
| `sync-orchestrator`            | `sync-orchestrator.ts`                                      | `app/sync.all`                                            | none; retries 2                                                | Reads `google_accounts`, `locations` (ids only for scoped runs); sends account or per-location events                                                   |
| `sync-locations`               | `sync-locations.ts`                                         | `app/sync.account_locations`                              | 2 per `accountId`; retries 3                                   | Reads `google_accounts`, `profiles` tier, location counts; upserts `locations`, updates account tokens/sync state; fans out 4 events per location       |
| `sync-reviews`                 | `sync-reviews.ts`                                           | `app/sync.location_reviews`                               | 1 per `locationId`; rateLimit 10/1m per `accountId`; retries 3 | Reads `locations`, `google_accounts`, existing `reviews`; upserts `reviews`, deletes stale reviews on full passes, updates `locations` stats/metadata   |
| `sync-location-media`          | `sync-media.ts`                                             | `app/sync.location_media`                                 | 2 per `accountId`; rateLimit 5/1m per `accountId`; retries 2   | Reads `locations` media columns, `google_accounts`; writes `locations` logo/cover URLs, inserts/deletes `media`; uploads logo/cover to Supabase Storage |
| `sync-location-dna`            | `sync-location-dna.ts`                                      | `app/sync.location_dna`                                   | 5 per `accountId`; retries 3                                   | Reads `locations`, `business_dna`, `keywords` count; inserts/updates `business_dna`, inserts `keywords`; sends `app/sync.location_kb`                   |
| `sync-location-kb`             | `sync-location-kb.ts`                                       | `app/sync.location_kb`                                    | 5 per `accountId`; retries 3                                   | Reads `knowledge_base` count, `locations`; inserts/updates (or deletes on `forceRegenerate`) `knowledge_base`                                           |
| `sync-posts`                   | `sync-posts.ts`                                             | `resource/posts.sync`                                     | 3 per `locationId`; retries 2                                  | Reads `locations` + account (explicit `columns`), existing `posts` (id, googlePostId); inserts/updates `posts`, updates `locations` sync state          |
| `process-positive-feedback`    | `memory-processor.ts` (exported as `processMemoryLearning`) | `app/memory.learn_from_feedback`                          | 5 per `locationId`; retries 3                                  | Writes memory via `lib/ai/memory` (`learnFromPositiveFeedback`, `setPreference`, `recordInsight`)                                                       |
| `analyze-review`               | `review-analyzer.ts`                                        | `app/review.analyze`                                      | 5 per `locationId`; retries 3                                  | Reads `profiles` tier via `locations`, one review; updates `reviews` analysis; may insert `internal_tickets`                                            |
| `batch-analyze-reviews`        | `review-analyzer.ts`                                        | `app/review.batch_analyze`                                | 2 per `locationId`; retries 2                                  | Reads tier and the given `reviews`; updates `reviews` analysis; 2s sleep between batches                                                                |
| `batch-generate-replies`       | `batch-reply.ts`                                            | `app/review.batch_reply`                                  | 1 per `locationId`; retries 2                                  | Reads `locations`, `business_dna`, `google_accounts`, `reviews`; updates `reviews`, inserts `agent_actions`; 800ms sleep per review                     |
| `handle-new-review-auto-reply` | `handle-new-review.ts`                                      | `app/review.created`                                      | 2 per `locationId`; throttle 10/1m per `locationId`; retries 2 | Reads `locations`, `business_dna`, `reviews`, `google_accounts`; updates `reviews`, inserts `agent_actions` / reply drafts for approval                 |
| `generate-daily-brief`         | `generate-daily-brief.ts`                                   | cron `0 3 * * *`                                          | limit 5 (global); default retries                              | Reads `locations`, `reviews`, `review_drafts`, `suggested_posts`, `agent_actions`, `media`; inserts `review_drafts`, `suggested_posts`                  |
| `cleanup-search-cache`         | `cleanup-search-cache.ts`                                   | cron `30 3 * * *` + event `app/cron.cleanup_search_cache` | none; retries 2                                                | Deletes expired `semantic_search_cache` rows                                                                                                            |
| `generate-review-embeddings`   | `generate-review-embeddings.ts`                             | `app/embeddings.generate_reviews`                         | 1 per `locationId`; retries 2                                  | Counts/reads `reviews` with null embedding (id, comment), 50 per batch, max 20 batches; updates `reviews.embedding`                                     |
| `account-lifecycle`            | `account-lifecycle.ts`                                      | cron `0 4 * * *` + event `app/cron.account_lifecycle`     | none; retries 2                                                | Evaluates inactive free accounts; pauses after 30d, disconnects after 60d paused. Dry-run unless `ACCOUNT_LIFECYCLE_MODE=enforce`.                      |

### Account Lifecycle Policy (`account-lifecycle.ts`)

Enforces an account lifecycle policy for inactive free accounts (runs daily at 04:00 UTC, dry-run unless `ACCOUNT_LIFECYCLE_MODE=enforce`):

- Only applies to users on the `free` tier with connected Google accounts (`starter`, `pro`, and `agency` plans are never paused or disconnected).
- **Pause**: If the user has not signed in for 30+ days (or never signed in), sets `profiles.sync_paused_at = now` and sends a notification email. Hourly sync skips paused profiles while maintaining the connection.
- **Resume**: If the user signs in after `sync_paused_at`, hourly sync resumes automatically and the daily lifecycle job clears `sync_paused_at`.
- **Disconnect**: If `sync_paused_at` is 60+ days old without any sign in since, revokes OAuth tokens at Google, sets connected `google_accounts` status to `disconnected`, clears `sync_paused_at`, and sends a disconnect email.
- **Safety**: In dry-run mode (default), decisions are computed and logged with masked emails, writing nothing to the database and sending no emails.

### Behavior as of 2026-10-14

These five files were being changed on 2026-10-14; re-read the code before relying on details.

- **sync-reviews:** incremental every hour (stops paging at the first page with no new or
  changed reviews); a full pass with stale-review cleanup runs at most every 20 hours,
  tracked in `locations.metadata.lastFullReviewSyncAt` (or when `data.fullSync === true`).
- **sync-location-media:** uploads logo/cover to Supabase Storage only when Google's URL changed.
- **generate-review-embeddings:** aborts with `NonRetriableError` on provider auth errors
  (401/403) instead of retrying.
- **sync-posts:** reads explicit column lists instead of whole rows.
- **generate-daily-brief:** reads explicit column lists instead of whole rows.

### Senders worth knowing

- `app/review.analyze` (`analyze-review`): nothing in `app/`, `lib/` or `components/` sends it;
  sync-reviews uses `app/review.batch_analyze` instead.
- `app/memory.learn_from_feedback`: no sender found in `app/`, `lib/` or `components/` on 2026-10-14.
- `app/sync.location_dna`: only sent by `sync-locations`.

---

## Event Map (`lib/inngest/client.ts`)

| Event                             | Payload fields                                                                                                                                      | Consumed by                    |
| --------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------ |
| `app/cron.sync_all`               | none                                                                                                                                                | `cron-scheduler`               |
| `app/cron.cleanup_search_cache`   | none                                                                                                                                                | `cleanup-search-cache`         |
| `app/sync.all`                    | `userId: string`, `manual: boolean`, `scopeFilter?: "locations" \| "reviews" \| "media" \| "posts"`                                                 | `sync-orchestrator`            |
| `app/sync.account_locations`      | `accountId: string`                                                                                                                                 | `sync-locations`               |
| `app/sync.location_reviews`       | `locationId: string`, `accountId: string` `fullSync?: boolean` (optional, forces a full pass)                                                       | `sync-reviews`                 |
| `app/sync.location_media`         | `locationId: string`, `accountId: string`                                                                                                           | `sync-location-media`          |
| `app/sync.location_dna`           | `locationId`, `googleLocationId`, `accountId: string`; `forceRegenerate?: boolean`                                                                  | `sync-location-dna`            |
| `app/sync.location_kb`            | `locationId`, `dnaId`, `googleLocationId`, `accountId: string`; `forceRegenerate?: boolean`                                                         | `sync-location-kb`             |
| `resource/posts.sync`             | `locationId: string`                                                                                                                                | `sync-posts`                   |
| `app/memory.learn_from_feedback`  | `locationId`, `interactionId: string`; `feedbackType: "positive" \| "negative"`; `userMessage`, `assistantResponse: string`; `toolsUsed?: string[]` | `process-positive-feedback`    |
| `app/review.analyze`              | `reviewId`, `locationId: string`                                                                                                                    | `analyze-review`               |
| `app/review.batch_analyze`        | `locationId: string`, `reviewIds: string[]`                                                                                                         | `batch-analyze-reviews`        |
| `app/review.created`              | `reviewId`, `locationId: string`; `starRating: number`; `reviewerName: string`; `comment: string \| null`                                           | `handle-new-review-auto-reply` |
| `app/review.batch_reply`          | `locationId: string`, `reviewIds: string[]`, `userId: string`                                                                                       | `batch-generate-replies`       |
| `app/embeddings.generate_reviews` | `locationId: string`                                                                                                                                | `generate-review-embeddings`   |

`client.ts` defines the map twice: `EventSchemas().fromRecord<...>()` and the exported
`InngestEvents` type. Keep both in sync when adding an event. The comment on
`app/cron.sync_all` there now says hourly, matching the cron.

---

## Known Costs

**Every Inngest step that queries Postgres counts as Supabase egress.** Inngest runs each
function over HTTP against `/api/inngest`, and every `step.run` that touches `db` pulls
rows from Supabase into the app server. Because the chain runs hourly and fans out to
about 5 runs per location, a `select()` of whole rows or a full review pagination is paid
24 times a day per location. Retries re-run failed steps and pay again.

Rules of thumb:

- Select explicit columns (`select({ ... })` / `columns: { ... }`), never whole rows,
  especially on `reviews`, `locations.metadata` and `posts`.
- Prefer incremental work; reserve full passes for a long interval.
- Fail fast (`NonRetriableError`) on errors a retry cannot fix, such as auth.
- Avoid re-uploading or re-downloading Storage objects that have not changed.

Fixes on 2026-10-14:

- `sync-reviews`: incremental hourly, full pass at most every 20 hours; only new
  reviews are sent to `app/review.batch_analyze`.
- `sync-location-media`: logo/cover uploaded to Storage only when Google's URL changed.
- `generate-review-embeddings`: stops on provider 401/403 instead of retrying every batch.
- `sync-posts`, `generate-daily-brief`: explicit column lists instead of whole rows.

---

## Manual Triggers

Server Actions send events through `ctx.helpers.triggerEvent(name, data)`
(`lib/safe-action.ts`, which calls `inngest.send`). Owner tools call `inngest.send` directly.

| Caller                                                                                           | Event                       | Payload / notes                                                          |
| ------------------------------------------------------------------------------------------------ | --------------------------- | ------------------------------------------------------------------------ |
| `triggerInitialSync` (`app/actions/sync-enhanced.ts`)                                            | `app/sync.all`              | `manual: true`, `scopeFilter: "locations"` (runs the full account chain) |
| `triggerGlobalSync` (`app/actions/sync-enhanced.ts`)                                             | `app/sync.all`              | `manual` and `scopeFilter` from input (header sync button)               |
| `triggerLocationSync` (`app/actions/sync-enhanced.ts`)                                           | `app/sync.location_reviews` | when `syncReviews` is set; media sync is commented out                   |
| `syncLocationAction` (`app/actions/sync-enhanced.ts`)                                            | `app/sync.location_reviews` | single location                                                          |
| `fetchAndSyncReviews` (`app/actions/reviews.ts`)                                                 | `app/sync.location_reviews` | single location                                                          |
| `triggerBatchReplyAction` (`app/actions/reviews.ts`)                                             | `app/review.batch_reply`    | selected reviews                                                         |
| `regenerateKnowledgeBase` (`app/actions/knowledge-base.ts`)                                      | `app/sync.location_kb`      | direct `inngest.send`                                                    |
| `fixDataIntegrityAction` case `generate-review-embeddings` (`app/actions/owner/owner-health.ts`) | `app/sync.all`              | `manual: true`, `scopeFilter: "reviews"` for the owner's user id         |
| `fixDataIntegrityAction` case `sync-location-reviews`                                            | `app/sync.location_reviews` | one per connected location with no reviews                               |
| `fixDataIntegrityAction` case `sync-stale-locations`                                             | `app/sync.location_reviews` | one per connected location with `lastSyncAt` older than 7 days           |

`app/cron.sync_all` and `app/cron.cleanup_search_cache` can also be sent from the Inngest
dashboard / Dev Server to run those crons on demand.

---

## Patterns

```typescript
// Per-entity concurrency (Google API quota protection)
concurrency: [{ limit: 2, key: "event.data.accountId" }],
rateLimit: { limit: 10, period: "1m", key: "event.data.accountId" },

// Fan-out from a step (one batch send)
await step.sendEvent("fan-out-child-syncs", events);

// Non-retriable failure
throw new NonRetriableError("Embedding provider rejected credentials");
```

Sync functions with `onFailure` (`sync-locations`, `sync-reviews`, `sync-location-media`,
`sync-posts`, `sync-orchestrator`) reset the location/account syncing flags when retries
are exhausted.

---

## Monitoring

- Local: Inngest Dev Server against `http://localhost:5050/api/inngest`. "Unexpected end
  of JSON input" on PUT introspection is a benign Dev Server logging issue (see route header).
- Production: https://app.inngest.com
- Env vars: `INNGEST_EVENT_KEY`, `INNGEST_SIGNING_KEY`.

---

_See [ARCHITECTURE.md](./ARCHITECTURE.md) for system design._
