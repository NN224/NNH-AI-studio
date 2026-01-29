# Project Coding Rules (Non-Obvious Only)

## Server Actions

- **Always use safe actions** – Use `createSafeAction`, `createPublicAction`, or `createServiceRoleAction` from `lib/safe‑action.ts`. Never write raw server actions without validation and error handling.
- **Ownership verification** – Use the built‑in helpers (`ctx.helpers.verifyAccountOwnership`, `verifyLocationOwnership`, `verifyReviewOwnership`) to enforce RLS‑style ownership chains (profile → google_accounts → locations).
- **Billing gate** – Use `requirePlan` from `lib/billing-gate.ts` to enforce subscription tier restrictions.
- **Background jobs** – Trigger Inngest events with `ctx.helpers.triggerEvent`. Event types are defined in `lib/inngest/client.ts`.

## Logging & Errors

- **Structured logging** – Use `logger` from `lib/logger.ts` (JSON in production, colored in dev). Include `action`, `requestId`, `userId`, `locationId` where possible.
- **No `console.log`** – `console.log` is a lint warning; use `console.warn`/`console.error` sparingly, otherwise use `logger`.
- **Error handling** – The safe‑action error handler automatically converts database errors and `FeatureNotAvailableError` with metadata (`requiredPlan`, `currentPlan`, `feature`).

## Security & URLs

- **URL sanitization** – Always use `sanitizeUrl` / `isValidUrl` from `lib/utils.ts` before rendering or storing user‑provided URLs.
- **Base URL** – Use `getAppUrl` (from `lib/utils.ts`) to get the application base URL consistently across environments.

## Database

- **RLS policies** – Every table defines RLS policies that chain through `profiles` → `google_accounts` → `locations`. Never bypass RLS unless using the service‑role client.
- **Service‑role actions** – For admin operations, use `createServiceRoleAction` (requires `SUPABASE_SERVICE_ROLE_KEY`).
- **AI usage tracking** – Respect the `ai_usage_log` table for token/cost tracking per user.

## Testing

- **Mock database** – Unit tests use `mockDb` from `tests/setup.ts`; integration tests may hit a real test database.
- **Polyfills** – `tests/setup.ts` provides polyfills for Next.js 15 Web APIs (`Request`, `Response`, `Headers`, `FormData`).
- **Supabase/auth mocks** – Use `setupAuthenticatedMock`, `setupUnauthenticatedMock` from `tests/mocks/supabase`.

## AI & External APIs

- **Google API tokens** – Use `ctx.helpers.getFullGoogleAccount` to obtain fresh tokens; tokens expire and must be refreshed.
- **AI SDK provider selection** – Primary provider is Gemini 2.0 Flash; Claude Haiku is used as fallback. AI usage is tracked in `ai_usage_log`.
- **Geo‑grid tracking** – Advanced keyword‑rank tracking across a geographic grid; see `geo_grid_configs` / `geo_grid_results` tables.
- **Competitor tracking** – Competitor snapshots and changes are stored in `competitor_tracking` / `competitor_snapshots`.

## Non‑Standard Directories

- `app/(dashboard)/` – Route group for the main dashboard.
- `lib/ai/` – AI‑related utilities, provider implementations, and memory system.
- `lib/services/` – Business‑logic services (AI learning, competitor analysis, prediction, etc.).
- `lib/google/` – Google API clients (Business Profile, Performance, etc.).
- `lib/validations/` – Zod schemas for forms and API payloads.
