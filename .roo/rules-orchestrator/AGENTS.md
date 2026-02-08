# Project Orchestration Rules (Non-Obvious Only)

## Orchestration Philosophy

- **Server‑first orchestration** – The project uses Inngest for background job orchestration, with a fan‑out pattern from user‑level syncs down to individual location tasks. All coordination should happen via events (`app/sync.all`, `app/sync.account_locations`, etc.) rather than direct function calls.
- **Ownership chain** – Orchestration follows the same ownership chain as data access: `profiles` → `google_accounts` → `locations`. Events must include the appropriate IDs (`userId`, `accountId`, `locationId`) to enforce RLS‑style permissions in downstream steps.
- **AI‑agent coordination** – For multi‑step AI workflows (e.g., competitor analysis, geo‑grid tracking), use the Inngest step‑function pattern to break the work into discrete, retryable steps. Each step should be idempotent and store intermediate results in the database.

## Inngest & Background Jobs

- **Event‑driven triggers** – All background jobs are triggered via `ctx.helpers.triggerEvent`. Event types are defined in `lib/inngest/client.ts`. Never call Inngest functions directly; always dispatch an event.
- **Step functions** – Use Inngest’s `step.run` for sequential logic and `step.sendEvent` for parallel fan‑out. Steps are automatically retried; keep them idempotent and free of side‑effects that cannot be rolled back.
- **Dead‑letter handling** – Permanent failures are caught by the `onFailure` hook (see `sync‑orchestrator.ts`). Dead‑letter handlers must reset any stuck sync states (`isSyncing = false`, `lastSyncStatus = "failed"`) and log the error for later inspection.
- **Retry policies** – The default retry policy is 2 retries with exponential backoff. Override only when necessary (e.g., for Google API rate‑limit errors). Use `retries` option in `createFunction`.
- **Local development** – Use `pnpm run dev:full` to start both the Next.js app and the Inngest dev server concurrently. The Inngest UI will be available at `http://localhost:9288`.

## Task Decomposition

- **Fan‑out pattern** – Large user‑level syncs should fan out to account‑level syncs, which in turn fan out to location‑level syncs. Each level is an independent Inngest function that can fail without blocking siblings.
- **Scope‑based filtering** – Support scoped syncs (`reviews`, `media`, `posts`, `locations`) by inspecting the `scopeFilter` event data and dispatching only the relevant downstream events.
- **Idempotency** – Every orchestrated task must be idempotent. Use database flags (`isSyncing`, `lastSyncStatus`) to prevent duplicate work and detect stuck processes.

## Error Handling & Recovery

- **Graceful degradation** – If one account sync fails, the orchestrator should continue with the remaining accounts. Failures are logged and reported in the final summary but do not abort the entire orchestration.
- **State reset on failure** – When a sync fails permanently (after all retries), the dead‑letter handler must reset the sync state of all affected locations to avoid leaving them stuck in `isSyncing = true`.
- **Error propagation** – Errors should include enough context (`userId`, `accountId`, `locationId`) to be traced back to the source. Use structured logging with `logger` from `lib/logger.ts`.

## State Management

- **Progress tracking** – Long‑running orchestrations should store intermediate progress in a dedicated table (`sync_progress`) or use Inngest’s built‑in step state. Never rely only on in‑memory state.
- **Idempotency keys** – For operations that must not be repeated (e.g., charging a user), use a unique idempotency key stored in the database and checked before performing the action.

## Coordination Across Services

- **Event ordering** – Inngest guarantees at‑least‑once delivery but does not guarantee ordering. Design your steps to be order‑agnostic, or use a sequence number stored in the database if ordering is critical.
- **Race conditions** – When multiple events could affect the same resource (e.g., two syncs for the same location), use database locks (`SELECT … FOR UPDATE`) or optimistic concurrency control (`updatedAt` versioning).

## Performance & Scaling

- **Concurrency limits** – Use Inngest’s `concurrency` option to limit how many instances of a function run simultaneously. Especially important for Google API calls to avoid rate‑limit breaches.
- **Batch sizes** – When fanning out to hundreds of locations, consider batching the events (Inngest supports up to 500 events per `sendEvent` call). Larger batches reduce the number of individual function invocations.
- **Caching** – Google Performance API results are cached in `location_performance_cache`. Respect the cache expiry; do not trigger a fresh API fetch unless the cache is stale.

## Testing Orchestration

- **Mock Inngest** – In unit tests, use the mocked Inngest client from `tests/mocks/inngest`. Verify that the expected events are triggered with the correct payload.
- **Step‑function testing** – Test each `step.run` block in isolation by mocking the database and external APIs. Use `tests/integration/` for end‑to‑end orchestration tests.
- **Dead‑letter simulation** – Write integration tests that simulate permanent failures and verify that the dead‑letter handler correctly resets the sync state.

## Non‑Standard Directories

- `lib/inngest/` – Inngest client configuration and function definitions.
- `lib/inngest/functions/` – Individual orchestration functions (sync‑orchestrator, sync‑locations, sync‑media, etc.).
- `lib/services/` – Business‑logic services that are called by orchestration steps.
- `lib/ai/` – AI‑related utilities used in multi‑step AI workflows.

## Environment Variables

- **Required for dev** – `INNGEST_EVENT_KEY`, `INNGEST_SIGNING_KEY` (for Inngest webhooks). Also `DATABASE_URL` for progress tracking.
- **Optional** – `INNGEST_BASE_URL` (defaults to Inngest Cloud).
