# Copilot Instructions for NNH AI Studio

This guide helps GitHub Copilot assist you effectively when working in this repository.

---

## 🚀 Quick Commands

### Development

```bash
# Start dev server (Next.js only, port 5050)
pnpm dev

# Start full stack (Next.js + Inngest background jobs)
pnpm run dev:full

# Must run before building - validates environment
pnpm run validate:config
```

### Testing

```bash
# Run single unit test file
pnpm test:unit path/to/test.test.ts

# Run all unit tests (fast, isolated)
pnpm test:unit

# Run integration tests (hits real database)
pnpm test:integration

# Run golden-path E2E test (critical user flows)
pnpm test:e2e:golden

# Generate coverage report
pnpm test:coverage
```

### Code Quality

```bash
# Fast validation (types + lint + unit tests)
pnpm run check:fast

# Full validation suite (types + lint + unit + integration + e2e + db)
pnpm run check:all

# Pre-deployment validation
pnpm run pre-deploy

# Security and performance audit
pnpm run audit
```

### Database

```bash
# Push schema changes to database
pnpm db:push

# Open Drizzle Studio (database GUI)
pnpm db:studio

# Generate migrations
pnpm db:generate
```

### Internationalization

```bash
# Audit translation keys for a namespace
pnpm i18n:audit <namespace> <directory>

# Example: audit insights page translations
pnpm i18n:audit insights app/(dashboard)/dashboard/locations/[id]/insights
```

---

## 🏗️ Architecture Overview

### Server-First Architecture

This project follows a **server-first architecture**:

- **Server Components** are the default (no `"use client"` needed)
- **Server Actions** handle all mutations (in `app/actions/`)
- **Data Layer** handles cached reads (in `app/data/`)
- **NO REST API for internal operations** - only webhooks and external callbacks use `/api/` routes

### Key Layers

```
┌─────────────────────────────────────────┐
│  Client Layer (Server + Client RSC)    │
├─────────────────────────────────────────┤
│  Server Actions Layer                   │
│  ├─ app/actions/  (mutations)           │
│  ├─ app/data/     (cached reads)        │
│  └─ app/api/      (webhooks only)       │
├─────────────────────────────────────────┤
│  Safe Action Wrapper                    │
│  (Auth + Validation + Error Handling)   │
├─────────────────────────────────────────┤
│  Drizzle ORM + Row-Level Security       │
├─────────────────────────────────────────┤
│  PostgreSQL (Supabase)                  │
├─────────────────────────────────────────┤
│  Background Jobs (Inngest v3)           │
│  ├─ Sync jobs                           │
│  ├─ AI jobs                             │
│  ├─ Notifications                       │
│  └─ Cleanup tasks                       │
└─────────────────────────────────────────┘
```

### Directory Structure

```
app/
├── (dashboard)/     # Main dashboard routes (route group)
├── actions/         # Server Actions (mutations)
├── data/           # Data layer (cached reads with React cache())
└── api/            # API routes (webhooks, external callbacks ONLY)

lib/
├── ai/             # AI providers (Gemini, Claude) & memory system
├── db/             # Database schema and Drizzle client
├── google/         # Google API clients (Business Profile, Performance)
├── services/       # Business logic (AI learning, competitor analysis, predictions)
├── validations/    # Zod schemas for forms and API payloads
└── safe-action.ts  # Safe action wrapper (auto auth + validation)

tests/
├── unit/           # Fast, isolated tests (mock database)
├── integration/    # Tests with real database
└── e2e/            # Playwright browser tests

.ai-docs/           # Comprehensive documentation for AI agents
```

---

## 🔑 Critical Patterns

### 1. Server Actions (Mutations)

All mutations use `createSafeAction` from `lib/safe-action.ts` which automatically handles:

- Zod validation
- Authentication
- Ownership verification
- Structured error handling
- Request ID tracking

**Example:**

```typescript
// app/actions/reviews.ts
"use server";

import { z } from "zod";
import { createSafeAction } from "@/lib/safe-action";
import { reviews } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";

const approveReviewSchema = z.object({
  reviewId: z.string().uuid(),
});

export const approveReviewAction = createSafeAction(
  approveReviewSchema,
  async (input, ctx) => {
    // 1. Verify ownership (automatic via ctx.helpers)
    const isOwner = await ctx.helpers.verifyReviewOwnership(input.reviewId);
    if (!isOwner) throw new Error("Unauthorized");

    // 2. Perform mutation
    const [updated] = await ctx.db
      .update(reviews)
      .set({ status: "approved", approvedAt: new Date() })
      .where(eq(reviews.id, input.reviewId))
      .returning();

    // 3. Revalidate cache
    revalidatePath(`/dashboard/locations/${updated.locationId}`);

    return updated;
  },
);
```

**Action variants:**

- `createSafeAction` - Standard (requires auth)
- `createPublicAction` - Public (no auth required)
- `createServiceRoleAction` - Admin operations (requires service role key)

### 2. Data Layer (Cached Reads)

Data fetching uses React `cache()` for automatic request deduplication:

```typescript
// app/data/overview.ts
import { cache } from "react";
import { db } from "@/lib/db";

export const getDailyBriefData = cache(async (locationId: string) => {
  // Validation and auth
  const user = await getAuthUser();
  const isOwner = await verifyLocationOwnership(locationId, user.id);
  if (!isOwner) throw new Error("Unauthorized");

  // Parallel fetch
  const [stats, drafts, posts] = await Promise.all([
    getStats(locationId),
    getDrafts(locationId),
    getPosts(locationId),
  ]);

  return { stats, drafts, posts };
});
```

### 3. Row-Level Security (RLS)

**Ownership chain:** `profiles` → `google_accounts` → `locations` → `reviews`

Every table enforces RLS policies. The database handles access control:

- **User data isolation** - Users only see their own data
- **Automatic filtering** - Queries automatically filter by ownership
- **Service role bypass** - Admin operations use service role client

**Verify ownership before mutations:**

```typescript
// Use helpers from ctx in safe actions
const isOwner = await ctx.helpers.verifyLocationOwnership(locationId);
const isReviewOwner = await ctx.helpers.verifyReviewOwnership(reviewId);
const isAccountOwner = await ctx.helpers.verifyAccountOwnership(accountId);
```

### 4. Billing Gates

Enforce subscription tier restrictions:

```typescript
import { requirePlan } from "@/lib/billing-gate";

export const generateReplyAction = createSafeAction(
  generateReplySchema,
  async (input, ctx) => {
    // Check plan FIRST (fast, before expensive operations)
    await requirePlan(ctx.user.id, "starter", "ai_replies");

    // Continue with action logic...
  },
);
```

### 5. Background Jobs (Inngest)

Trigger background jobs using event helpers:

```typescript
export const syncLocationAction = createSafeAction(
  syncSchema,
  async (input, ctx) => {
    // Trigger background sync job
    await ctx.helpers.triggerEvent("google/location.sync.requested", {
      locationId: input.locationId,
      userId: ctx.user.id,
    });

    return { message: "Sync started" };
  },
);
```

**Event types defined in:** `lib/inngest/client.ts`

### 6. Google API Token Management

**CRITICAL:** Google API tokens expire. Always use the helper to get fresh tokens:

```typescript
// ❌ WRONG - token may be expired
const account = await db.query.googleAccounts.findFirst(...);
const token = account.accessToken; // May be expired!

// ✅ CORRECT - automatically refreshes if needed
const account = await ctx.helpers.getFullGoogleAccount();
const token = account.accessToken; // Always fresh
```

### 7. Structured Logging

Use `logger` from `lib/logger.ts` (NOT `console.log`):

```typescript
import { logger } from "@/lib/logger";

logger.info("Processing review", {
  action: "generate-reply",
  requestId: ctx.requestId,
  userId: ctx.user.id,
  locationId,
  reviewId,
});
```

**Include context:**

- `action` - What's happening
- `requestId` - Request tracking
- `userId` - Who initiated it
- `locationId` / `reviewId` - Related entities

### 8. URL Security

**ALWAYS sanitize URLs** to prevent XSS:

```typescript
import { sanitizeUrl, isValidUrl } from "@/lib/utils";

// Sanitize user-provided URLs
const safeUrl = sanitizeUrl(userInput);

// Validate before use
if (!isValidUrl(userInput)) {
  throw new Error("Invalid URL");
}
```

---

## 🎨 Code Style

### TypeScript Rules

- **No `any` types** - `@typescript-eslint/no-explicit-any` is an error
- **No `console.log`** - Use `logger` instead (only `console.warn`/`console.error` allowed)
- **Prefer `const`** - Immutability by default
- **Strict mode enabled** - Full TypeScript strictness

### Next.js Special Files

These files are exempt from default-export rules:

- `app/**/page.tsx`
- `app/**/layout.tsx`
- `app/**/error.tsx`
- `app/**/loading.tsx`
- `app/**/not-found.tsx`

### Test Files

Relaxed linting in `tests/` directory:

- `no-explicit-any` - Off
- `no-unused-vars` - Off

---

## 🌍 Internationalization (i18n)

### Supported Languages

- **English (en)** - Default
- **Arabic (ar)** - RTL support

### Usage

```typescript
import { useTranslations } from "next-intl";

function MyComponent() {
  const t = useTranslations("namespace");
  return <h1>{t("title")}</h1>;
}
```

### Server Components

```typescript
import { getTranslations } from "next-intl/server";

async function ServerComponent() {
  const t = await getTranslations("namespace");
  return <h1>{t("title")}</h1>;
}
```

### Before Release

Always audit translation keys:

```bash
pnpm i18n:audit <namespace> <directory>
```

---

## 🧪 Testing Strategy

### Test Coverage Thresholds

- **Branches:** 30%
- **Functions:** 70%
- **Lines:** 60%
- **Statements:** 60%

### Unit Tests

- **Location:** `tests/unit/`
- **Speed:** Fast (< 1s per test)
- **Database:** Mocked via `mockDb` from `tests/setup.ts`
- **Auth:** Use `setupAuthenticatedMock()` / `setupUnauthenticatedMock()`

### Integration Tests

- **Location:** `tests/integration/`
- **Speed:** Slower (may hit real database)
- **Timeout:** 120 seconds
- **Run:** `pnpm test:integration`

### E2E Tests

- **Framework:** Playwright
- **Location:** `tests/e2e/`
- **Golden path:** `tests/e2e/golden-path.spec.ts` (critical user flows)
- **Run:** `pnpm test:e2e:golden`

---

## 🚨 Critical Gotchas

### 1. Google API Token Expiration

**Problem:** Tokens expire after 1 hour.
**Solution:** Use `ctx.helpers.getFullGoogleAccount()` which auto-refreshes.

### 2. Feature Flags via Subscription Tiers

Features are gated by subscription plans. Use `requirePlan()` to check access.
Throws `FeatureNotAvailableError` with metadata (`requiredPlan`, `currentPlan`, `feature`).

### 3. AI Usage Tracking

The `ai_usage_log` table tracks token consumption and cost per user. Respect usage limits.

### 4. Inngest Event Types

Event types are strictly typed. Check `lib/inngest/client.ts` for available events.

### 5. Base URL Resolution

Use `getAppUrl()` from `lib/utils.ts` for consistent base URLs across environments.
Falls back to Vercel URL or `http://localhost:5050`.

### 6. Route Groups

`app/(dashboard)/` is a route group (parentheses don't affect URL structure).

### 7. Advanced Features

- **Geo-grid tracking** - Keyword rank tracking across geographic grids
- **Competitor tracking** - Monitor competitor data and changes
- **Business DNA** - AI learns business personality for better responses

---

## 🔐 Environment Variables

### Required for Development

```env
# Supabase
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
DATABASE_URL=

# AI Providers
GOOGLE_GENERATIVE_AI_API_KEY=
ANTHROPIC_API_KEY=
OPENAI_API_KEY=

# Google OAuth
GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=

# Application
NEXT_PUBLIC_APP_URL=http://localhost:5050
```

### Optional

- `NEXT_PUBLIC_APP_URL` - Falls back to Vercel URL or localhost:5050
- `STRIPE_SECRET_KEY` - For billing features
- `SENTRY_DSN` - For error tracking

---

## 📚 Additional Resources

### Comprehensive Documentation

The `.ai-docs/` directory contains the single source of truth for AI agents:

- **[MEMORY.md](.ai-docs/MEMORY.md)** - Owner preferences
- **[SKILL.md](.ai-docs/SKILL.md)** - Tech stack & workflow
- **[RULES.md](.ai-docs/RULES.md)** - Critical rules
- **[ARCHITECTURE.md](.ai-docs/ARCHITECTURE.md)** - System design
- **[PATTERNS.md](.ai-docs/PATTERNS.md)** - Copy-paste code patterns
- **[SCHEMA.md](.ai-docs/SCHEMA.md)** - Database structure

### Project Files

- **[README.md](../README.md)** - Project overview
- **[AGENTS.md](../AGENTS.md)** - Build, lint, test commands

---

## 🎯 Development Workflow

1. **Start development:**

   ```bash
   pnpm run dev:full  # or pnpm dev for Next.js only
   ```

2. **Make changes** following existing patterns

3. **Run fast validation:**

   ```bash
   pnpm run check:fast
   ```

4. **Before committing:**

   ```bash
   pnpm run check:all
   ```

5. **Before deploying:**
   ```bash
   pnpm run pre-deploy
   ```

---

_Last updated: February 2026_
