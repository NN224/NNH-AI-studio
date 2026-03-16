# Supabase Patterns

Use this file for repo-specific rules and nuances that are easy to miss when working from generic Supabase knowledge.

## Client Choice Matrix

| Situation                                                 | Use                                                  | Avoid                                 |
| --------------------------------------------------------- | ---------------------------------------------------- | ------------------------------------- |
| Client component or browser-only hook                     | `lib/supabase/client.ts`                             | Server client or service-role client  |
| Server component, route handler, auth-aware server helper | `await createClient()` from `lib/supabase/server.ts` | Browser client                        |
| Authenticated internal mutation                           | `createSafeAction(...)`                              | Ad hoc `/api/*` route                 |
| Unauthenticated server flow                               | `createPublicAction(...)`                            | Fake auth checks in client code       |
| Storage upload or admin SDK work                          | `createServiceRoleClient()` in server-only code      | Any client-side use                   |
| Inngest job without a user JWT                            | `lib/db/inngest-db.ts`                               | Assuming RLS still protects the query |

## Current Repo Nuances

- `lib/safe-action.ts` currently exposes `createSafeAction` and `createPublicAction`. If a task seems to require `createServiceRoleAction`, confirm whether you should add that abstraction or use `createServiceRoleClient()` directly.
- `lib/db/inngest-db.ts` connects through `DATABASE_URL` as the Supabase Postgres superuser. That bypasses RLS by design.
- `lib/supabase/middleware.ts` has an explicit bypass list for selected `/api/*` routes. If you add a new externally-called route, decide whether it belongs on that list.
- `lib/supabase/media-storage.ts` uses the `location-media` bucket and returns URLs from `getPublicUrl()`. Reuse that pattern instead of hand-building storage URLs.

## RLS Guidance

When you add or modify policies in `lib/db/schema.ts`:

1. Mirror the existing ownership chain built around `auth.uid()`.
2. Cover all operations you need: `select`, `insert`, `update`, and `delete`.
3. Review server-only callers that bypass RLS, because those paths still need explicit business validation.
4. Keep policy logic and safe-action helper logic consistent so tests and runtime behavior agree.

## Testing Guidance

When testing Supabase behavior:

1. Use `setupAuthenticatedMock()` for the normal signed-in path.
2. Use `setupUnauthenticatedMock()` for redirects, 401s, and guardrails.
3. Use `setupMockWithData(...)` when query shape matters more than auth.
4. Add integration coverage for storage, middleware, or database paths that cannot be trusted from unit mocks alone.

## Diagnostics Workflow

1. Run `pnpm run validate:config` before broader debugging.
2. Inspect whether the failure is auth, env, RLS, storage, or background-job scope.
3. If the failure smells like key mismatch or expired credentials, inspect `scripts/verify-supabase-keys.ts`.
4. If the failure only appears in jobs, review `lib/db/inngest-db.ts` and the calling ownership checks instead of only looking at RLS.
