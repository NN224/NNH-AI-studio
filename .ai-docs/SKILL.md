---
name: nnh-ai-studio
version: 1.0.0
description: |
  Development skill for NNH AI Studio - a production Local SEO SaaS platform 
  for Google Business Profile management. Triggers on: GMB dashboard, reviews 
  management, Business DNA, autonomous agent, Server Actions, Inngest workflows, 
  Drizzle schema, billing gates, or any NNH-related development tasks.
triggers:
  - "GMB", "Google Business", "reviews", "locations"
  - "Server Action", "createSafeAction", "billing-gate"
  - "Drizzle", "schema", "migration"
  - "Inngest", "background job", "sync"
  - "Business DNA", "AI agent", "embeddings"
  - "overview", "dashboard", "analytics"
---

# NNH AI Studio - Development Skill

## What is NNH AI Studio?

A **B2B SaaS platform** that helps businesses manage their Google Business Profile using AI. Features include:

- 🤖 **AI-Powered Review Replies** - Automatic response generation
- 📊 **Business Analytics** - Performance insights & trends
- 🧬 **Business DNA** - Brand voice & personality profiling
- 🔄 **Auto-Sync** - Real-time Google Business Profile sync
- 📝 **Post Generation** - AI-suggested social posts
- 🎯 **Rank Tracking** - Local SEO position monitoring

---

## Tech Stack

| Layer           | Technology                | Version      |
| --------------- | ------------------------- | ------------ |
| Framework       | Next.js (App Router)      | 14.x         |
| Language        | TypeScript                | 5.x (strict) |
| Database        | PostgreSQL                | 15+          |
| ORM             | Drizzle                   | Latest       |
| Auth            | Supabase Auth             | Latest       |
| Background Jobs | Inngest                   | v3           |
| UI Components   | Shadcn/ui                 | Latest       |
| Styling         | Tailwind CSS              | v4.1         |
| AI Primary      | Gemini 2.0 Flash          | -            |
| AI Fallback     | Claude Haiku 4.5          | -            |
| Embeddings      | Google Text Embedding 004 | 768 dims     |
| i18n            | next-intl                 | Latest       |
| Forms           | React Hook Form + Zod     | -            |
| State           | Zustand (UI only)         | -            |
| Package Manager | pnpm                      | 8+           |
| Node            | Node.js                   | 20+          |

---

## Legacy Package Blacklist (DO NOT USE)

If you need functionality provided by these, use the **Modern Alternative** instead.

| Legacy Package | Modern Alternative | Reason |
| :--- | :--- | :--- |
| `axios` | Native `fetch` | Extra bundle size, `fetch` is now fully featured |
| `moment` | `date-fns` | `moment` is legacy, huge, and mutable |
| `dayjs` | `date-fns` | `date-fns` has better tree-shaking |
| `lodash` | Native ES2024+ methods | Most lodash functions are now native in JS |
| `classnames` | `clsx` or `tailwind-merge` | Faster and lighter |
| `react-query` | `@tanstack/react-query` v5+ | Ensure latest version is used |

### Coding Standards

1. **Native over Libraries**: If a feature is available natively in Node.js 22+ or Chrome 130+, use the native version
2. **Strict ESM**: No CommonJS (`require`). Use only ESM (`import/export`)
3. **AI-First Logic**: Use the latest Vercel AI SDK patterns for all AI operations
4. **Zero-any Policy**: Never use `any`. Use generics or specific types

---

## Architecture Philosophy

### Server-First, Not API-First

This project uses a **monolithic server-first architecture**:

```
┌────────────────────────────────────────────────────────┐
│                 Traditional (We DON'T use)             │
│  Client → REST API → Controller → Service → Database   │
└────────────────────────────────────────────────────────┘

┌────────────────────────────────────────────────────────┐
│                 Our Architecture (Server-First)        │
│  Server Component → Data Layer → Database              │
│  Client Component → Server Action → Database           │
└────────────────────────────────────────────────────────┘
```

### Why No REST API?

1. **Type Safety** - End-to-end TypeScript, no serialization
2. **Simpler** - No API routes, controllers, DTOs
3. **Faster** - No HTTP overhead for mutations
4. **Secure** - Server Actions run server-side only

### When We DO Use /api/ Routes

- Webhooks (Stripe, Google)
- Inngest event handlers
- External service callbacks
- OAuth flows

---

## Core Directories

### `app/actions/` - Server Actions

All mutations (create, update, delete) go here.

```typescript
// app/actions/reviews.ts
"use server";

import { createSafeAction } from "@/lib/safe-action";
import { reviewSchema } from "@/lib/validations/review";

export const approveReviewAction = createSafeAction(
  reviewSchema,
  async (input, ctx) => {
    // ctx.user - authenticated user
    // ctx.db - database client
    // ctx.helpers - ownership verification helpers
    // ctx.requestId - for debugging

    await ctx.helpers.verifyReviewOwnership(input.reviewId);

    return await ctx.db
      .update(reviews)
      .set({ status: "approved" })
      .where(eq(reviews.id, input.reviewId))
      .returning();
  },
);
```

### `app/data/` - Data Layer

All reads go here. Uses React `cache()` for deduplication.

```typescript
// app/data/overview.ts
import { cache } from "react";

export const getOverviewData = cache(async (locationId: string) => {
  // 1. Validate input
  if (!isValidUUID(locationId)) return null;

  // 2. Check auth
  const user = await getAuthUser();
  if (!user) return null;

  // 3. Verify ownership
  const hasAccess = await verifyLocationAccess(locationId, user.id);
  if (!hasAccess) return null;

  // 4. Parallel fetch (CRITICAL)
  const [stats, reviews, posts] = await Promise.all([
    getStats(locationId),
    getRecentReviews(locationId),
    getSuggestedPosts(locationId),
  ]);

  return { stats, reviews, posts };
});
```

### `lib/db/schema.ts` - Database Schema

Single source of truth for all tables.

```typescript
// Key tables
export const profiles = pgTable("profiles", { ... });
export const googleAccounts = pgTable("google_accounts", { ... });
export const locations = pgTable("locations", { ... });
export const reviews = pgTable("reviews", { ... });
export const reviewDrafts = pgTable("review_drafts", { ... });
export const suggestedPosts = pgTable("suggested_posts", { ... });
export const businessDna = pgTable("business_dna", { ... });
```

### `lib/inngest/` - Background Jobs

Fan-out architecture for async processing.

```typescript
// lib/inngest/functions/sync.ts
export const syncLocationReviews = inngest.createFunction(
  {
    id: "sync-location-reviews",
    concurrency: { limit: 2, key: "event.data.accountId" },
  },
  { event: "sync/location.reviews" },
  async ({ event, step }) => {
    await step.run("fetch", async () => { ... });
    await step.run("save", async () => { ... });
  }
);
```

---

## Key Patterns

### 1. createSafeAction Factory

Always use this for Server Actions:

```typescript
import { createSafeAction } from "@/lib/safe-action";

export const myAction = createSafeAction(zodSchema, async (input, ctx) => {
  // Automatic: auth check, validation, error handling, logging
  return result;
});
```

### 2. ActionState Response Type

```typescript
type ActionState<T> = {
  success: boolean;
  data?: T;
  error?: string;
  fieldErrors?: Record<string, string[]>;
  requestId?: string;
  code?: string; // "PLAN_REQUIRED", "UNAUTHORIZED", etc.
  requiredPlan?: string; // For billing errors
};
```

### 3. Ownership Verification

```typescript
// Always verify before any operation
const isOwner = await ctx.helpers.verifyLocationOwnership(locationId);
if (!isOwner) throw new Error("Unauthorized");
```

### 4. Billing Gate

```typescript
import { requirePlan } from "@/lib/billing-gate";

// Throws if user doesn't have required plan
await requirePlan(userId, "starter", "ai_replies");
```

### 5. Translations

```typescript
// Server Component
const t = await getTranslations("dashboard");

// Client Component
const t = useTranslations("dashboard");

// Usage
<h1>{t("title")}</h1>
```

---

## Plan Tiers & Features

| Feature         | Free  | Starter | Pro  | Agency    |
| --------------- | ----- | ------- | ---- | --------- |
| Locations       | 1     | 3       | 10   | Unlimited |
| AI Replies      | ❌    | ✅      | ✅   | ✅        |
| Business DNA    | ❌    | ❌      | ✅   | ✅        |
| Post Generation | ❌    | ✅      | ✅   | ✅        |
| Analytics       | Basic | Full    | Full | Full      |
| API Access      | ❌    | ❌      | ❌   | ✅        |

---

## Commands Reference

```bash
# Development
pnpm dev                    # Start dev server (port 5050)
pnpm dev:full              # Dev + Inngest together
pnpm inngest               # Inngest CLI only

# Build
pnpm build                 # Production build
pnpm start                 # Start production

# Testing
pnpm test                  # All tests
pnpm test:unit             # Unit tests
pnpm test:integration      # Integration tests
pnpm test:e2e              # Playwright E2E

# Quality
pnpm lint                  # ESLint
pnpm type-check            # TypeScript
pnpm check-all             # Full validation

# Database
pnpm drizzle-kit generate  # Generate migration
pnpm drizzle-kit push      # Apply migration
pnpm drizzle-kit studio    # Visual browser
```

---

## Environment Variables

Required in `.env.local`:

```bash
# Supabase
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=

# Database
DATABASE_URL=

# Google
GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=

# AI
GOOGLE_AI_API_KEY=          # Gemini
ANTHROPIC_API_KEY=          # Claude (fallback)

# Inngest
INNGEST_EVENT_KEY=
INNGEST_SIGNING_KEY=

# Stripe
STRIPE_SECRET_KEY=
STRIPE_WEBHOOK_SECRET=

# App
NEXT_PUBLIC_APP_URL=http://localhost:5050
```

---

## See Also

- [ARCHITECTURE.md](./ARCHITECTURE.md) - Detailed system design
- [RULES.md](./RULES.md) - Do's and Don'ts
- [PATTERNS.md](./PATTERNS.md) - Code patterns
- [SCHEMA.md](./SCHEMA.md) - Database reference
- [COMPONENTS.md](./COMPONENTS.md) - UI guide
- [ACTIONS.md](./ACTIONS.md) - Server Actions reference

---

_Last updated: March 2026_
