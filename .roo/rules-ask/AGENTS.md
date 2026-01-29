# Project Documentation Rules (Non-Obvious Only)

## Architecture Overview

- **Core flow** – Next.js app with Supabase auth, Drizzle ORM, Inngest background jobs, AI SDK for generative AI, and Google Business Profile APIs.
- **Ownership chain** – Data access follows `profiles` → `google_accounts` → `locations` → other entities. RLS policies enforce this chain.
- **AI integration** – Uses AI SDK (Anthropic, Google Gemini) for generating replies, posts, insights; token usage tracked in `ai_usage_log`.
- **AI agent documentation** – Comprehensive project documentation is in `.ai‑docs/` directory (single source of truth for AI agents).

## Key Directories

- `app/(dashboard)/` – Route group for the main dashboard.
- `lib/ai/` – AI‑related utilities, provider implementations, and memory system.
- `lib/services/` – Business‑logic services (AI learning, competitor analysis, prediction, etc.).
- `lib/google/` – Google API clients (Business Profile, Performance, etc.).
- `lib/validations/` – Zod schemas for forms and API payloads.
- `tests/` – Unit, integration, and E2E tests (Playwright). Mocks are in `tests/mocks/`.

## Critical Patterns

- **Safe Actions** – All server actions use `createSafeAction`, `createPublicAction`, or `createServiceRoleAction` from `lib/safe‑action.ts`. Automates validation, auth, and error handling.
- **Structured logging** – Use `logger` from `lib/logger.ts` (JSON in production, colored in dev).
- **URL security** – Always sanitize user‑provided URLs with `sanitizeUrl` / `isValidUrl` from `lib/utils.ts`.
- **Base URL resolution** – Use `getAppUrl` (from `lib/utils.ts`) to get the application base URL consistently.

## Testing & Quality

- **Mock database** – Unit tests use `mockDb` from `tests/setup.ts`. Integration tests may hit a real test database.
- **Coverage thresholds** – Branches 30%, functions 70%, lines 60%, statements 60%.
- **Polyfills** – `tests/setup.ts` provides polyfills for Next.js 15 Web APIs (`Request`, `Response`, `Headers`, `FormData`).

## External Services

- **Google API tokens** – Tokens expire; use `ctx.helpers.getFullGoogleAccount` to obtain fresh tokens.
- **Inngest events** – Background jobs are triggered via `ctx.helpers.triggerEvent`. Event types are defined in `lib/inngest/client.ts`.
- **Competitor tracking** – Data is stored in `competitor_tracking` / `competitor_snapshots`.
- **Geo‑grid tracking** – Advanced keyword‑rank tracking across a geographic grid; see `geo_grid_configs` / `geo_grid_results` tables.

## Development Commands

- **Build/lint/test** – Refer to the Code mode rules for detailed commands (`pnpm run validate:config`, `pnpm run pre‑deploy`, `pnpm run test:unit`, `pnpm run test:integration`, `pnpm run test:e2e:golden`, `pnpm run dev:full`). Ask‑mode agents may need to run validation before answering questions about project health.

## Environment Variables

- **Required for dev** – `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `GOOGLE_GENERATIVE_AI_API_KEY`, `ANTHROPIC_API_KEY`, `OPENAI_API_KEY`, `DATABASE_URL`.
- **Optional** – `NEXT_PUBLIC_APP_URL` (falls back to Vercel URL or localhost:5050).
