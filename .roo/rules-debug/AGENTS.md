# Project Debug Rules (Non-Obvious Only)

## Logging & Tracing

- **Structured logs** – Use `logger` with `action`, `requestId`, `userId`, `locationId`. In production, logs are JSON; in dev they are colored.
- **Request IDs** – Every safe action includes a `requestId` in its return state; use this to correlate logs.
- **Error metadata** – The safe‑action error handler adds `code`, `requiredPlan`, `currentPlan`, `feature` for `FeatureNotAvailableError`.

## Database Debugging

- **RLS visibility** – Row‑Level Security policies chain through `profiles` → `google_accounts` → `locations`. If a query returns empty, check ownership chain.
- **Service‑role client** – For admin debugging, use `createServiceRoleAction` to bypass RLS (requires `SUPABASE_SERVICE_ROLE_KEY`).
- **AI usage logs** – Check `ai_usage_log` table for token consumption and cost per user.

## API & External Services

- **Google API token expiration** – Tokens expire; use `ctx.helpers.getFullGoogleAccount` to obtain fresh tokens.
- **Inngest events** – Background jobs are triggered via `ctx.helpers.triggerEvent`. Check `lib/inngest/client.ts` for event definitions.
- **Inngest dev server** – Runs on port 9288; use `pnpm dev:full` to start both Next.js and Inngest dev servers concurrently.
- **Competitor tracking** – Data is stored in `competitor_tracking` / `competitor_snapshots`.

## Testing & Mocks

- **Mock database** – Unit tests use `mockDb` from `tests/setup.ts`. Integration tests may hit a real test database.
- **Polyfills** – `tests/setup.ts` provides polyfills for Next.js 15 Web APIs (`Request`, `Response`, `Headers`, `FormData`).
- **Supabase mocks** – Use `setupAuthenticatedMock`, `setupUnauthenticatedMock` from `tests/mocks/supabase`.

## Performance & Monitoring

- **Geo‑grid tracking** – Heavy keyword‑rank tracking across a geographic grid; see `geo_grid_configs` / `geo_grid_results` tables.
- **AI cost tracking** – Respect `ai_usage_log` table for token/cost tracking per user.

## Development Commands

- **Build/lint/test** – Refer to the Code mode rules for detailed commands (`pnpm run validate:config`, `pnpm run pre‑deploy`, `pnpm run test:unit`, `pnpm run test:integration`, `pnpm run test:e2e:golden`, `pnpm run dev:full`). Debug‑mode agents may need to run tests to reproduce issues.

## Environment Variables

- **Required for dev** – `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `GOOGLE_GENERATIVE_AI_API_KEY`, `ANTHROPIC_API_KEY`, `OPENAI_API_KEY`, `DATABASE_URL`.
- **Optional** – `NEXT_PUBLIC_APP_URL` (falls back to Vercel URL or localhost:5050).
