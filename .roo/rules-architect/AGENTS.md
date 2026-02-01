# Project Architecture Rules (Non-Obvious Only)

## Architecture Philosophy

- **Server‑first architecture** – The project uses server‑first architecture with Server Actions and Data Layer; there is no REST API for internal operations. Webhooks and external callbacks use `/api/` routes.

## Data Access & RLS

- **Ownership chain** – Every table defines RLS policies that chain through `profiles` → `google_accounts` → `locations`. This chain must be respected in all queries.
- **Service‑role bypass** – Admin operations require `createServiceRoleAction` (needs `SUPABASE_SERVICE_ROLE_KEY`). Never bypass RLS in user‑facing code.
- **AI usage tracking** – The `ai_usage_log` table tracks token consumption and cost per user; respect usage limits.

## Background Processing

- **Inngest events** – All background jobs are triggered via `ctx.helpers.triggerEvent`. Event types are defined in `lib/inngest/client.ts`.
- **Async processing** – Heavy tasks (geo‑grid tracking, competitor analysis) are offloaded to background jobs; avoid blocking server actions.

## AI & External APIs

- **Google API tokens** – Tokens expire; use `ctx.helpers.getFullGoogleAccount` to obtain fresh tokens.
- **Feature flags via subscription tiers** – The `FeatureNotAvailableError` (handled in safe‑action error handler) includes metadata (`requiredPlan`, `currentPlan`, `feature`).
- **Geo‑grid tracking** – Advanced keyword‑rank tracking across a geographic grid; see `geo_grid_configs` / `geo_grid_results` tables.
- **Competitor tracking** – Competitor snapshots and changes are stored in `competitor_tracking` / `competitor_snapshots`.

## Performance & Scaling

- **Database indexes** – The schema includes composite indexes for common query patterns (e.g., `locationId + status`). Review `lib/db/schema.ts` before adding new queries.
- **Caching** – Google Performance API results are cached in `location_performance_cache`; respect expiration times.
- **AI cost control** – Token usage is tracked per user; implement usage limits for costly AI operations.

## Testing & Quality

- **Mock database** – Unit tests use `mockDb` from `tests/setup.ts`; integration tests may hit a real test database.
- **Polyfills** – `tests/setup.ts` provides polyfills for Next.js 15 Web APIs (`Request`, `Response`, `Headers`, `FormData`).
- **Coverage thresholds** – Branches 30%, functions 70%, lines 60%, statements 60%.

## Security & Compliance

- **URL sanitization** – Always use `sanitizeUrl` / `isValidUrl` from `lib/utils.ts` before rendering or storing user‑provided URLs.
- **Base URL resolution** – Use `getAppUrl` (from `lib/utils.ts`) to get the application base URL consistently across environments.
- **Logging** – Use `logger` from `lib/logger.ts` with structured context (`action`, `requestId`, `userId`, `locationId`).

## Development Commands

- **Build/lint/test** – Refer to the Code mode rules for detailed commands (`pnpm run validate:config`, `pnpm run pre‑deploy`, `pnpm run test:unit`, `pnpm run test:integration`, `pnpm run test:e2e:golden`, `pnpm run dev:full`). Architects should ensure the project passes validation before proposing architectural changes.

## Non‑Standard Directories

- `app/(dashboard)/` – Route group for the main dashboard.
- `lib/ai/` – AI‑related utilities, provider implementations, and memory system.
- `lib/services/` – Business‑logic services (AI learning, competitor analysis, prediction, etc.).
- `lib/google/` – Google API clients (Business Profile, Performance, etc.).
- `lib/validations/` – Zod schemas for forms and API payloads.
