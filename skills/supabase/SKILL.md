---
name: supabase
description: Project-specific Supabase guidance for NNH AI Studio. Use when Codex needs to add, debug, or refactor Supabase auth, SSR/browser clients, Row Level Security policies, storage uploads, service-role operations, middleware session handling, or Supabase-backed tests in this codebase. Triggers include Supabase, RLS, auth.uid(), createClient, createServiceRoleClient, storage buckets, anon key, service role key, or DATABASE_URL.
---

# Supabase

Use this skill for Supabase work in NNH AI Studio. Follow the repo's server-first architecture: use Supabase primarily for auth, session, storage, and admin SDK cases; use Drizzle plus ownership checks for most application data access.

## Quick Start

1. Pick the correct execution path:

- Browser UI code: `lib/supabase/client.ts`
- Server component, route handler, or auth-aware server code: `lib/supabase/server.ts`
- Internal mutation: `createSafeAction` or `createPublicAction` in `lib/safe-action.ts`
- Server-only storage or admin task that must bypass RLS: `createServiceRoleClient()`
- Background job that runs without a user JWT: `lib/db/inngest-db.ts`

2. Preserve repo architecture:

- Reads belong in `app/data/*` or server components.
- Internal mutations belong in server actions, not ad hoc `/api/*` endpoints.
- `/api/*` stays for OAuth, webhooks, health checks, external callbacks, or public endpoints.

3. Keep ownership explicit:

- Reuse `ctx.helpers.verifyAccountOwnership`, `verifyLocationOwnership`, and `verifyReviewOwnership`.
- When adding a new table, extend the same `profiles -> google_accounts -> locations -> leaf table` access chain in both schema policies and server code.

4. Validate the smallest relevant surface first:

- `pnpm run validate:config`
- `pnpm run test:unit`
- `pnpm run test:integration` for auth, storage, or database behavior that crosses process boundaries

## Client Selection

### Browser client

Use `lib/supabase/client.ts` only inside client components or browser-only hooks. Keep it for session-aware browser interactions such as upload UI or live auth state.

### Server client

Use `await createClient()` from `lib/supabase/server.ts` in server components, route handlers, and other server code that needs the current user or session via cookies.

### Safe actions

Use `createSafeAction` for authenticated internal mutations and `createPublicAction` for unauthenticated flows. As of the current tree, `lib/safe-action.ts` exposes these two helpers; do not assume a `createServiceRoleAction` wrapper exists unless you add it deliberately.

### Service role and admin paths

Use `createServiceRoleClient()` only in server-only utilities when RLS bypass is intentional and justified, such as storage uploads or admin SDK work. Never send service-role credentials to client code.

### Background jobs

Use `lib/db/inngest-db.ts` for Inngest jobs that run without a user JWT. This connection bypasses RLS via the Postgres superuser, so enforce ownership and scope in business logic before writes.

## Task Playbooks

### Add an authenticated feature

1. Get auth from the server Supabase client or `createSafeAction`.
2. Read or write with Drizzle unless the task specifically needs Supabase SDK features.
3. Verify account, location, or review ownership before mutating shared data.
4. Return typed results and structured errors through the action state pattern.

### Add or change RLS for a table

1. Edit `lib/db/schema.ts`.
2. Add `pgPolicy` entries for every required operation.
3. Follow the existing ownership chain instead of inventing one-off policies.
4. Recheck any background job or service-role path touching the same table, because those bypass normal RLS enforcement.

### Debug auth or session behavior

1. Check `lib/supabase/middleware.ts` for route protection and cookie propagation.
2. Check `lib/supabase/server.ts` for server client creation.
3. Check the calling component, action, or route for an accidental browser/server client mismatch.
4. Validate environment configuration before assuming a code bug.

### Work on storage

1. Start from `lib/supabase/media-storage.ts`.
2. Keep bucket names and path conventions explicit.
3. Use `getPublicUrl()` rather than constructing URLs manually.
4. Handle missing env vars and upload errors with structured logs.

### Write or update tests

1. Reuse `tests/mocks/supabase.ts`.
2. Prefer `setupAuthenticatedMock()` and `setupUnauthenticatedMock()` for auth permutations.
3. Mirror existing `tests/setup.ts` mocks for `@/lib/supabase/client` and `@/lib/supabase/server`.
4. Add targeted unit tests before broader suites.

## Do Not

- Do not introduce a new internal REST API just to reach Supabase from the app.
- Do not use the browser client from server code or the server client from client code.
- Do not bypass RLS with service-role credentials for ordinary user flows.
- Do not add a table without matching ownership verification and policy work.
- Do not use raw external URLs without existing sanitization helpers.

## Reference Map

Read only what the task needs:

- `references/file-map.md` for file entry points and where each Supabase concern lives.
- `references/patterns.md` for concrete repo-specific patterns around clients, RLS, storage, tests, and diagnostics.
