# WARP.md

This file provides guidance to WARP (warp.dev) when working with code in this repository.

## Commands

All commands below use `npm`. If you prefer `pnpm` or `yarn`, replace `npm run` with the equivalent for your package manager.

### Install & local development
- **Install dependencies**: `npm install`
- **Run dev server (Next.js App Router, port 5050)**: `npm run dev`
- **Health check for running dev server**: `npm run health:check` (expects dev server on port 5050)

### Build & production
- **Validate config only**: `npm run validate:config`
- **Build (runs config validation first)**: `npm run build`
- **Rebuild from clean state**: `npm run rebuild`
- **Start production server (port 5000)**: `npm run start`

### Linting, type-checking, and static analysis
- **ESLint**: `npm run lint`
- **Type-check (no emit)**: `npm run type-check`
- **Full validation (lint + type-check + tests)**: `npm run validate:system`
- **Codebase audit script (custom checks)**: `npm run audit`
- **Strict check (tsc + audit)**: `npm run check-all`

### Tests
This project uses Jest for unit/integration tests and Playwright for E2E.

- **All Jest tests**: `npm test`
- **Unit tests only**: `npm run test:unit`
- **Integration tests**: `npm run test:integration`
- **Watch mode**: `npm run test:watch`
- **Coverage**: `npm run test:coverage`
- **E2E tests (Playwright)**: `npm run test:e2e`
- **Golden-path E2E smoke run**: `npm run test:e2e:golden`
- **Headed E2E run**: `npm run test:e2e:headed`
- **Install Playwright browsers**: `npm run test:e2e:install`
- **CI-style full suite**: `npm run test:ci`

**Run a single Jest test file**
- From the Jest script: `npm test -- tests/unit/<file>.test.ts`
- Or call Jest directly: `npx jest tests/unit/<file>.test.ts`

### Storybook & UI
- **Run Storybook**: `npm run storybook`
- **Build Storybook**: `npm run build-storybook`

### Background workers & scripts
- **Run Inngest dev worker**: `npm run inngest`
- **Update DB docs (Drizzle schema)**: `npm run db:update-docs`
- **Admin maintenance tasks**: `npm run admin:task`
- **AI provider smoke test**: `npm run test:ai`

## High-level architecture

### Framework & routing
- **Next.js 14 App Router** under `app/` with route segments for public pages (e.g. `app/page.tsx`, `app/about/page.tsx`, `app/contact/page.tsx`) and an authenticated dashboard under `app/(dashboard)/`.
- Global layout and providers live in `app/layout.tsx`, `app/(dashboard)/layout.tsx`, and `app/providers.tsx`.
- Error boundaries: `app/error.tsx`, `app/global-error.tsx`, `app/not-found.tsx`.

### Data layer: Supabase + Drizzle
- Supabase clients:
  - **Server-side**: `lib/supabase/server.ts` (`createClient`, `createServiceRoleClient`).
  - **Browser**: `lib/supabase/client.ts`.
- Database schema and RLS policies are defined with Drizzle in `lib/db/schema.ts`.
  - Core tables include `profiles`, `google_accounts`, `locations`, `reviews`, `business_dna`, and `knowledge_base`.
  - `business_dna` and `knowledge_base` use a custom `vector` type for pgvector-based semantic search (768‑dim embeddings for Gemini `text-embedding-004`).
  - RLS policies consistently enforce ownership via joins from `profiles` → `google_accounts` → `locations` → downstream tables.
- DB access is via the Drizzle `db` client in `lib/db/index.ts` and used across `app/actions/*` and `lib/*`.

### Safe Action Factory pattern (server mutations)
This is the central pattern for all server mutations and is heavily documented in `.ai/instructions.md` and `.claude/agents/nnh-local-seo-architect.md`.

- **Factory**: `lib/safe-action.ts` exports:
  - `createSafeAction(schema, handler)` – authenticated, typed server actions.
  - `createPublicAction(schema, handler)` – schema-validated, unauthenticated actions.
  - `createServiceRoleAction(schema, handler)` – like `createSafeAction` but injects a `serviceSupabase` client that bypasses RLS (admin-only scenarios).
- **Action shape**: all actions return an `ActionState<T>` `{ success, data?, error?, fieldErrors?, requestId?, timestamp? }`.
- **Context**: `createSafeAction` injects an `ActionContext` into handlers with:
  - `user`: authenticated Supabase user.
  - `db`, `supabase` client.
  - `requestId` for structured logging.
  - `helpers`: shared utilities, notably:
    - `verifyAccountOwnership(accountId)`.
    - `verifyLocationOwnership(locationId)`.
    - `getUserGoogleAccount()`.
    - `triggerEvent(name, data)` – type-safe Inngest event dispatch.
- **Error handling**: `handleServerError` in `lib/safe-action.ts` normalizes Postgres/Supabase errors into user-facing messages while preserving `requestId` and timestamp.

**Rules for new server mutations** (from `.ai/instructions.md` / `.claude/agents`):
- Define a **Zod schema** for every action input.
- Implement the action via `createSafeAction(schema, async (input, ctx) => { ... })` rather than manually using Supabase auth.
- Do **ownership checks in the SQL WHERE clause** (often with Drizzle `and(...)`) rather than post-filtering results in JS.
- Add **structured logging** with `requestId`, `userId`, main IDs, timing, and error stack (avoid plain `console.log("Done")`).
- Avoid `any` entirely; rely on schema-inferred types and explicit interfaces.

### Client-side mutation pattern (`useServerAction`)
- All client components should call server actions via `hooks/use-server-action.ts`:
  - `useServerAction(action, options)` wraps a `createSafeAction` action.
  - Provides `{ execute, isPending, data, error, fieldErrors, reset }` and integrates with `sonner` toasts.
  - Options include `onSuccess`, `onError`, `successMessage`, `errorMessage`, and flags for showing success/error toasts.
- Additional variants:
  - `useVoidAction` – specialized for actions that conceptually return `void`.
  - `useOptimisticAction` – for optimistic UI flows (keeps an `optimisticData` shadow copy).
- Client forms in `components/auth/*`, `components/locations/*`, `components/reviews/*`, etc. are expected to:
  - Use `useServerAction` for all server mutations.
  - Avoid manual `useState` for `isPending` / `error` around server actions.
  - Avoid manual try/catch per `.ai/instructions.md`.

### Event-driven sync (Inngest)
- Inngest client and event schemas live in `lib/inngest/client.ts`.
  - Events include:
    - `"app/cron.sync_all"` – global cron trigger.
    - `"app/sync.all"` – per-user orchestrator event, with `userId`, `manual`, optional `scopeFilter`.
    - `"app/sync.account_locations"`, `"app/sync.location_reviews"`, `"app/sync.location_media"` – fan-out events.
- The intended architecture (reinforced in `.claude/agents/nnh-local-seo-architect.md`):
  - Use a **central orchestrator** (`app/sync.all`) that triggers account- and location-level functions.
  - No ad-hoc or per-screen sync jobs; new sync logic should integrate into this orchestrator fan‑out pattern.
  - All new events must be added to `InngestEvents` in `lib/inngest/client.ts` and wired via Inngest functions (see `lib/inngest/*` and `app/actions/sync-enhanced.ts`).

### Google Business Profile integration
- Google API integration is centralized under `lib/google/`:
  - `lib/google/auth.ts` – OAuth client creation (not shown here, but used by the API client).
  - `lib/google/api-client.ts` – wrappers around Google Business Profile APIs:
    - Token management: `refreshAccessToken`, `getValidAccessToken` (updates `google_accounts` in DB).
    - Typed helpers for `GoogleLocation`, `GoogleReview`, `GoogleAccount`.
    - High-level clients:
      - `createBusinessInfoClient(accessToken)` – Business Information API.
      - `createAccountManagementClient(accessToken)` – Account Management API.
      - `createMyBusinessClient(accessToken)` – direct HTTP client for reviews and posts (`accounts.locations.reviews`, `localPosts`).
    - Utilities: `parseStarRating`, address formatting, rate-limit/auth error detection, media fetch & upload helpers.
- Server utilities for AI-driven actions that call Google APIs live in `lib/agent/actions.ts`:
  - `executeReplyToReview({ reviewId, replyText })` – posts a reply via Google and persists it into the `reviews` table.
  - `executeCreatePost({ locationId, content, callToAction, url })` – creates Google local posts for a location; uses the `buildResourceName`/`ensureLocationResource` pattern.
- Higher-level actions under `app/actions/reviews.ts`, `app/actions/media.ts`, `app/actions/locations.ts`, etc. orchestrate syncing and UI-driven mutations, always via `createSafeAction`.

### AI & Business DNA system
The **Business DNA** and AI agent system is documented in detail in `docs/BUSINESS_DNA_ROADMAP.md` and `lib/ai/README.md`.

- **AI provider abstraction** (`lib/ai`):
  - `lib/ai/config.ts` defines the AI stack using the Vercel AI SDK providers:
    - Primary chat model: Gemini 2.0 Flash via `@ai-sdk/google`.
    - Secondary/fallback model: Claude Haiku 4.5 via `@ai-sdk/anthropic`.
    - Embeddings: `google.textEmbeddingModel("text-embedding-004")` for semantic search.
  - `lib/ai/adapter.ts` exports:
    - `generateEmbedding(text)` – uses `embed` with the configured embedding model.
    - `generateAIResponse(systemPrompt, userPrompt, modelPreference)` – wraps `generateText` with the configured chat/fast model.
    - `GRACEFUL_FALLBACK_RESPONSES` and helpers like `getGracefulReviewReply` for safe degraded behavior.
  - `lib/ai/generate-reply.ts`, `lib/ai/prompts.ts`, `lib/ai/tools.ts` implement higher-level review reply and tooling behavior.
- **Business DNA & knowledge base**:
  - Schema: `business_dna` and `knowledge_base` tables in `lib/db/schema.ts`.
    - `business_dna` stores voice configuration (tone, emojis, style, signature), business metadata, restrictions (`neverMention`, `allowDiscountOffers`), free‑text knowledge, and versioning flags (`version`, `isActive`, `lastOptimizedAt`).
    - `knowledge_base` stores question/answer pairs, category, usage stats, confidence scores, and a pgvector `embedding` field.
  - Extraction and defaults: `lib/business-dna/extractors.ts` generates initial DNA + knowledge base from Google Business Profile data (functions like `extractBusinessType`, `extractKeyServices`, `createSmartDefaultDNA`, etc.).
  - Server actions: `app/actions/ai-description.ts`, `app/actions/analytics.ts`, `app/actions/embeddings.ts`, `app/actions/knowledge-base.ts`, `app/actions/seo-rankings.ts`, etc. manage DNA editing, embeddings, analytics, and SEO features.
  - UI: `components/business-dna/knowledge-base-manager.tsx`, `components/analytics/analytics-dashboard.tsx`, and related components provide management and analytics around DNA and KB entries.
- **Chat and agent UX**:
  - `lib/api/chat.ts` provides a small typed client for `/api/chat` (fetch chats, history, delete chats).
  - `components/chat/agent-interface.tsx` and `components/agent/agent-interface.tsx` are the main UI shells for the business assistant, using the DNA + knowledge base context.

### UI layer & shared components
- UI primitives are implemented using shadcn/ui patterns under `components/ui/` (buttons, dialogs, forms, inputs, tables, etc.). New UI should generally be composed from these primitives rather than ad-hoc styling.
- Domain-specific UI:
  - Locations: `components/locations/*` (cards, maps, editors, AI description generator, sync banners, etc.).
  - Reviews: `components/reviews/*` (review list, filters, AI reply dialog, auto-reply settings, stats).
  - Analytics & marketing: `components/analytics/*`, `components/marketing/*`, `components/landing/*`.
  - Layout: `components/layout/*` (sidebar, header, global sync button, dashboard chrome).

### Key rule / instruction files
These files codify important patterns and should be referenced before major changes:
- `.ai/instructions.md` – detailed guidance for this codebase’s **Safe Action Factory** pattern and client usage (`useServerAction`). Treat this as the source of truth for how to implement new server actions and their corresponding client components.
- `.claude/agents/nnh-local-seo-architect.md` – reiterates the same core rules with additional architectural framing:
  - All mutations via `createSafeAction`.
  - All client calls via `useServerAction` (no manual loading/error state machines).
  - Ownership checks at the DB level using `and(...)` conditions.
  - Strict type-safety (no `any`) and schema-first design with Zod.
  - Event-driven architecture via Inngest for sync flows.
- `lib/ai/README.md` – focused documentation of the AI provider abstraction, environment variables, error handling, and example usage of `generateReviewReply` and `generateText`.
- `docs/BUSINESS_DNA_ROADMAP.md` – long-form roadmap and implementation notes for the Business DNA and AI assistant system (semantic search, analytics, multi-language support, A/B testing, etc.). Treat this as a design/spec reference rather than current-state documentation; some sections describe planned rather than fully implemented features.

## When implementing new features
- For any **mutation or server-side side-effect**, start by designing a Zod schema and a `createSafeAction`-based server action in `app/actions/*`, then consume it from client components via `useServerAction`.
- For anything that syncs with Google Business Profile or runs on a schedule, integrate with the **Inngest** event schema in `lib/inngest/client.ts` and the existing orchestrator/fan-out pattern, instead of adding bespoke background jobs.
- For anything AI-related (review replies, business descriptions, semantic search), prefer the abstractions in `lib/ai/*` and the Business DNA/knowledge base structure over direct, ad-hoc model calls.
