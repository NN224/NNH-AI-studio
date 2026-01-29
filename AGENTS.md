# AGENTS.md

This file provides guidance to agents when working with code in this repository.

## Build/Lint/Test Commands

- **`pnpm run validate:config`** – Must run before building; validates environment configuration.
- **`pnpm run pre-deploy`** – Full validation script (type check, lint, tests, audit).
- **`pnpm run test:unit`** – Runs unit tests (`tests/unit/`).
- **`pnpm run test:integration`** – Runs integration tests with 120s timeout (`tests/integration/`).
- **`pnpm run test:e2e:golden`** – Runs the golden‑path E2E test (Playwright).
- **`pnpm run dev:full`** – Starts both the Inngest dev server and the Next.js app concurrently.
- **`pnpm run check:all`** – Runs the complete check suite (type, lint, unit, integration, e2e, db).
- **`pnpm run audit`** – Pre‑deploy audit (security, performance, configuration).

## Code Style (Project‑Specific)

- **No `any`** – `@typescript-eslint/no-explicit-any` is set to `error`.
- **Limited `console`** – Only `console.warn` and `console.error` are allowed; `console.log` is a warning.
- **Prefer `const`** – `prefer‑const` warning.
- **Next.js special files** – `app/**/page.tsx`, `layout.tsx`, `error.tsx`, etc. are exempt from default‑export rules.
- **Test files** – Relaxed linting (`no‑explicit‑any` off, `no‑unused‑vars` off) in `tests/` directory.

## Custom Utilities & Patterns

- **Safe Actions** – Use `createSafeAction` (or `createPublicAction`, `createServiceRoleAction`) from `lib/safe‑action.ts` for server actions. Automates Zod validation, authentication, and ownership verification.
- **Ownership helpers** – `ctx.helpers.verifyAccountOwnership`, `verifyLocationOwnership`, `verifyReviewOwnership` enforce RLS‑style ownership chains (profile → google_accounts → locations).
- **Billing gate** – Use `requirePlan` from `lib/billing-gate.ts` to enforce subscription tier restrictions.
- **Structured logging** – Use `logger` from `lib/logger.ts` (JSON in production, colored in dev). Include `action`, `requestId`, `userId`, `locationId` where possible.
- **URL security** – Always use `sanitizeUrl` / `isValidUrl` from `lib/utils.ts` to prevent XSS.
- **Base URL resolution** – Use `getAppUrl` (from `lib/utils.ts`) to get the application base URL consistently across environments.

## Database & RLS

- **Row‑Level Security** – Every table in `lib/db/schema.ts` defines RLS policies that chain through `profiles` → `google_accounts` → `locations`. Never bypass RLS unless using the service‑role client.
- **Service‑role actions** – For admin operations, use `createServiceRoleAction` (requires `SUPABASE_SERVICE_ROLE_KEY`).
- **AI usage tracking** – The `ai_usage_log` table tracks token consumption and cost per user; respect usage limits.

## Testing

- **Mock database** – Unit tests use `mockDb` from `tests/setup.ts`; integration tests may hit a real test database.
- **Polyfills** – `tests/setup.ts` provides polyfills for Next.js 15 Web APIs (`Request`, `Response`, `Headers`, `FormData`).
- **Supabase/auth mocks** – Already configured; use `setupAuthenticatedMock`, `setupUnauthenticatedMock` from `tests/mocks/supabase`.
- **Coverage thresholds** – Branches 30%, functions 70%, lines 60%, statements 60%.

## Critical Gotchas

- **Google API tokens** – Use `ctx.helpers.getFullGoogleAccount` to obtain fresh tokens; tokens expire and must be refreshed.
- **Inngest events** – Trigger background jobs with `ctx.helpers.triggerEvent`. Event types are defined in `lib/inngest/client.ts`.
- **Feature flags via subscription tiers** – The `FeatureNotAvailableError` (handled in safe‑action error handler) includes metadata (`requiredPlan`, `currentPlan`, `feature`).
- **Geo‑grid tracking** – Advanced keyword‑rank tracking across a geographic grid; see `geo_grid_configs` / `geo_grid_results` tables.
- **Competitor tracking** – Competitor snapshots and changes are stored in `competitor_tracking` / `competitor_snapshots`.
- **Server‑first architecture** – The project uses server‑first architecture with Server Actions and Data Layer; there is no REST API for internal operations. Webhooks and external callbacks use `/api/` routes.
- **AI agent documentation** – Comprehensive project documentation is in `.ai‑docs/` directory (single source of truth for AI agents).
- **i18n audit** – Before release, run `pnpm run i18n:audit insights app/(dashboard)/dashboard/locations/[id]/insights` (and optionally other namespaces) to ensure all `t("key")` keys exist in `messages/en.json`. See `scripts/audit-i18n-keys.ts`.

## Non‑Standard Directories

- `app/(dashboard)/` – Route group for the main dashboard.
- `lib/ai/` – AI‑related utilities, provider implementations, and memory system.
- `lib/services/` – Business‑logic services (AI learning, competitor analysis, prediction, etc.).
- `lib/google/` – Google API clients (Business Profile, Performance, etc.).
- `lib/validations/` – Zod schemas for forms and API payloads.

## Environment Variables

- **Required for dev** – `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `GOOGLE_GENERATIVE_AI_API_KEY`, `ANTHROPIC_API_KEY`, `OPENAI_API_KEY`, `DATABASE_URL`.
- **Optional** – `NEXT_PUBLIC_APP_URL` (falls back to Vercel URL or localhost:5050).
