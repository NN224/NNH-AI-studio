# .roo Rule Sets Overview

This document synthesizes the rule documentation across the five agent modes:
**architect**, **ask**, **code**, **debug**, and **orchestrator**.

Each mode has a dedicated `AGENTS.md` file in its respective directory
(`.roo/rules‑<mode>/AGENTS.md`). This overview highlights commonalities,
mode‑specific focuses, and identifies potential gaps.

## Mode Summaries

### 🏗️ Architect (`rules‑architect/AGENTS.md`)

**Primary focus:** high‑level architecture, data‑access patterns, background processing, performance, and security.

**Key sections:**

- Architecture Philosophy – server‑first architecture, no internal REST API.
- Data Access & RLS – ownership chain (`profiles` → `google_accounts` → `locations`), service‑role bypass.
- Background Processing – Inngest events, async offloading of heavy tasks.
- AI & External APIs – Google token expiration, feature flags, geo‑grid and competitor tracking.
- Performance & Scaling – database indexes, caching, AI cost control.
- Testing & Quality – mock database, polyfills, coverage thresholds.
- Security & Compliance – URL sanitization, base‑URL resolution, structured logging.
- Non‑Standard Directories – `app/(dashboard)/`, `lib/ai/`, `lib/services/`, `lib/google/`, `lib/validations/`.

**Unique rules:** architecture‑level decisions (indexes, caching, scaling).

### ❓ Ask (`rules‑ask/AGENTS.md`)

**Primary focus:** project documentation, directory layout, critical patterns for agents that need to understand the codebase.

**Key sections:**

- Architecture Overview – core tech stack (Next.js, Supabase, Drizzle, Inngest, AI SDK).
- Key Directories – same non‑standard directories as architect plus `tests/`.
- Critical Patterns – safe actions, structured logging, URL security, base‑URL resolution.
- Testing & Quality – mock database, polyfills, coverage thresholds.
- External Services – Google API tokens, Inngest events, competitor/geo‑grid tracking.
- Environment Variables – required and optional dev variables.

**Unique rules:** AI‑agent documentation location (`.ai‑docs/`).

### 💻 Code (`rules‑code/AGENTS.md`)

**Primary focus:** day‑to‑day coding practices, server actions, error handling, database access, and build/test workflows.

**Key sections:**

- Server Actions – safe actions, ownership verification, billing gate, Inngest events.
- Logging & Errors – structured logging, no `console.log`, safe‑action error handler.
- Security & URLs – URL sanitization, base‑URL resolution.
- Database – RLS policies, service‑role actions, AI‑usage tracking.
- Testing – mock database, polyfills, Supabase/auth mocks.
- AI & External APIs – Google tokens, AI SDK provider selection, geo‑grid/competitor tracking.
- Build & Code Style – build/lint/test commands, TypeScript `any` prohibition, console restrictions, i18n audit.
- Non‑Standard Directories – same as architect.

**Unique rules:** build commands, code‑style linting, i18n audit.

### 🪲 Debug (`rules‑debug/AGENTS.md`)

**Primary focus:** troubleshooting, logging, database debugging, external‑service diagnostics.

**Key sections:**

- Logging & Tracing – structured logs, request IDs, error metadata.
- Database Debugging – RLS visibility, service‑role client, AI‑usage logs.
- API & External Services – Google token expiration, Inngest events, Inngest dev server, competitor tracking.
- Testing & Mocks – mock database, polyfills, Supabase mocks.
- Performance & Monitoring – geo‑grid tracking, AI cost tracking.
- Environment Variables – same as ask.

**Unique rules:** request‑ID correlation, Inngest dev server port (9288), dead‑letter handling (implied).

### 🪃 Orchestrator (`rules‑orchestrator/AGENTS.md`)

**Primary focus:** coordinating multi‑step workflows, Inngest fan‑out patterns, error recovery, and state management.

**Key sections:**

- Orchestration Philosophy – server‑first orchestration, ownership chain, AI‑agent coordination.
- Inngest & Background Jobs – event‑driven triggers, step functions, dead‑letter handling, retry policies.
- Task Decomposition – fan‑out pattern, scope‑based filtering, idempotency.
- Error Handling & Recovery – graceful degradation, state reset on failure, error propagation.
- State Management – progress tracking, idempotency keys.
- Coordination Across Services – event ordering, race‑condition mitigation.
- Performance & Scaling – concurrency limits, batch sizes, caching.
- Testing Orchestration – mock Inngest, step‑function testing, dead‑letter simulation.
- Non‑Standard Directories – `lib/inngest/`, `lib/inngest/functions/`, `lib/services/`, `lib/ai/`.
- Environment Variables – Inngest keys (`INNGEST_EVENT_KEY`, `INNGEST_SIGNING_KEY`), `DATABASE_URL`.

**Unique rules:** fan‑out patterns, dead‑letter handling, step functions, concurrency limits.

## Common Rules (Present in All or Most Modes)

| Rule                                        | Architect | Ask | Code | Debug | Orchestrator |
| ------------------------------------------- | --------- | --- | ---- | ----- | ------------ |
| Inngest events (`ctx.helpers.triggerEvent`) | ✓         | ✓   | ✓    | ✓     | ✓            |
| Google API token expiration                 | ✓         | ✓   | ✓    | ✓     | –            |
| Competitor / geo‑grid tracking              | ✓         | ✓   | ✓    | ✓     | –            |
| Mock database & polyfills                   | ✓         | ✓   | ✓    | ✓     | –            |
| Security & URLs (sanitizeUrl, getAppUrl)    | ✓         | ✓   | ✓    | –     | –            |
| Structured logging (`logger`)               | ✓         | ✓   | ✓    | ✓     | ✓            |
| Testing (coverage, mocks)                   | ✓         | ✓   | ✓    | ✓     | ✓            |
| Ownership chain (RLS)                       | ✓         | ✓   | ✓    | ✓     | ✓            |
| Non‑Standard Directories                    | ✓         | ✓   | ✓    | –     | ✓            |
| Environment Variables                       | –         | ✓   | –    | ✓     | ✓            |

_Note:_ “–” indicates the rule is not explicitly listed in that mode’s AGENTS.md (it may still be relevant).

## Gaps & Opportunities

### 1. Build/Lint/Test Commands

- **Present in:** Code mode only.
- **Missing in:** Architect, Ask, Debug, Orchestrator.
- **Recommendation:** Consider adding a brief note about `pnpm run dev:full` (Inngest dev server) to Debug and Orchestrator; Architect and Ask may not need them.

### 2. Environment Variables

- **Orchestrator** lists only Inngest‑specific keys but omits `DATABASE_URL` (required for progress tracking) and the Supabase/API keys that appear in Ask/Debug.
- **Recommendation:** Add a “Also required” line referencing the common variables listed in Ask/Debug, or keep as‑is if orchestrator functions rely only on Inngest keys.

### 3. Duplication

- Many rules (Inngest events, Google tokens, competitor tracking, mock database, security/URLs, logging, testing, RLS) are repeated across multiple files.
- **Opportunity:** Create a shared base file (e.g., `.roo/AGENTS.md`) that holds these common rules, then have each mode‑specific file extend it with mode‑unique sections. This would reduce maintenance overhead.

### 4. Non‑Standard Directories Inconsistency

- Architect, Ask, Code list `app/(dashboard)/`, `lib/ai/`, `lib/services/`, `lib/google/`, `lib/validations/`.
- Orchestrator lists `lib/inngest/`, `lib/inngest/functions/`, `lib/services/`, `lib/ai/`.
- **Observation:** The orchestrator list is more focused on orchestration‑related directories, which is appropriate for that mode. No conflict, but worth noting.

### 5. i18n Audit

- **Present in:** Code mode only.
- **Relevance:** Primarily a developer‑workflow concern, so placing it only in Code is reasonable.

## Next Steps

1. **Decide on deduplication strategy** – if the team wants a single source of truth for common rules, implement a shared base file and update each mode to reference it.
2. **Fill the gaps** – add missing build‑command notes to Debug/Orchestrator, and ensure environment variables are complete where needed.
3. **Review mode‑specific uniqueness** – confirm that each mode’s rules adequately cover the intended use‑cases (architect for design, ask for documentation, code for implementation, debug for troubleshooting, orchestrator for workflow coordination).
4. **Validate with real‑world usage** – run a few agent sessions in each mode to see if any important rules are missing or unclear.

Once these steps are completed, the `.roo` rule‑set can be considered **complete** and ready to guide agent behavior across all project phases.
