# Supabase File Map

Use this file when you need to locate the authoritative implementation for a Supabase concern in this repo.

## Core Entry Points

| File                            | Role                                                                   |
| ------------------------------- | ---------------------------------------------------------------------- |
| `lib/supabase/client.ts`        | Browser-only Supabase client via `createBrowserClient()`               |
| `lib/supabase/server.ts`        | Cookie-aware server client plus `createServiceRoleClient()`            |
| `lib/supabase/middleware.ts`    | Session refresh, route protection, and API bypass list                 |
| `lib/safe-action.ts`            | Authenticated and public server-action wrappers plus ownership helpers |
| `lib/db/schema.ts`              | Drizzle schema plus all `pgPolicy(...)` RLS definitions                |
| `lib/db/inngest-db.ts`          | Background-job database client that bypasses RLS                       |
| `lib/supabase/media-storage.ts` | Storage upload helpers using the service-role client                   |

## Representative Usage Sites

| File                         | Why it matters                                    |
| ---------------------------- | ------------------------------------------------- |
| `app/(dashboard)/layout.tsx` | Server-side auth gate with the server client      |
| `app/auth/callback/route.ts` | OAuth callback flow using the server client       |
| `app/api/reviews/route.ts`   | Route handler pattern with Supabase auth check    |
| `app/data/posts.ts`          | Data-layer read path that starts from server auth |
| `app/api/health/route.ts`    | Direct SDK health check pattern for diagnostics   |

## Testing and Diagnostics

| File                              | Role                                                       |
| --------------------------------- | ---------------------------------------------------------- |
| `tests/mocks/supabase.ts`         | Mock client factory and auth-state helpers                 |
| `tests/setup.ts`                  | Jest module mocks for Supabase browser/server clients      |
| `scripts/verify-supabase-keys.ts` | Manual diagnostics for URL, anon key, and service-role key |

## Data Ownership Chain

Start RLS and ownership reasoning here:

1. `profiles`
2. `google_accounts`
3. `locations`
4. Dependent tables such as `reviews`, `media`, `business_dna`, `geo_grid_configs`, and other location-scoped records

When adding a new table, keep both of these aligned:

- Schema policies in `lib/db/schema.ts`
- Runtime ownership checks in `lib/safe-action.ts` or the calling server code
