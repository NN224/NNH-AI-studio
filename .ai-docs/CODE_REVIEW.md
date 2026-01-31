# Code Review - NNH AI Studio

**Review Date:** January 2025  
**Project:** NNH AI Studio v1.1.0-beta  
**Reviewer:** AI Code Reviewer  
**Scope:** Full codebase analysis

---

## Executive Summary

### Overall Assessment: ⭐⭐⭐⭐ (4/5)

**Strengths:**

- ✅ Well-structured Next.js 16 application with modern architecture
- ✅ Comprehensive database schema with proper RLS policies
- ✅ Strong TypeScript usage with strict mode enabled
- ✅ Good separation of concerns (actions, services, components)
- ✅ Extensive feature set with AI integration
- ✅ Proper error handling in most areas
- ✅ Good testing infrastructure (Jest, Playwright)

**Areas for Improvement:**

- ⚠️ Security: Environment variable exposure and validation
- ⚠️ Code Quality: Console statements in production code
- ⚠️ Performance: Missing query optimization in some areas
- ⚠️ Technical Debt: Several TODO/FIXME comments
- ⚠️ Type Safety: Some `@ts-expect-error` and `any` usage

---

## 1. Security Analysis 🔒

### 1.1 Critical Issues

#### ❌ Environment Variable Exposure

**Location:** Multiple files  
**Severity:** HIGH  
**Issue:** Direct access to `process.env` without validation

```typescript
// ❌ BAD - No validation
const apiKey = process.env.GOOGLE_PLACES_API_KEY;

// ✅ GOOD - Validated and typed
import { z } from "zod";

const envSchema = z.object({
  GOOGLE_PLACES_API_KEY: z.string().min(1),
  DATABASE_URL: z.string().url(),
  // ... other vars
});

const env = envSchema.parse(process.env);
```

**Recommendation:**

1. Create `lib/env.ts` with Zod validation
2. Export typed environment variables
3. Fail fast on startup if required vars are missing

**Files to Update:**

- `lib/services/competitor-service.ts`
- `lib/seo/geo-grid-service.ts`
- `lib/rate-limit.ts`
- `drizzle.config.ts`
- All files accessing `process.env`

---

#### ⚠️ Sensitive Data in Logs

**Location:** Multiple service files  
**Severity:** MEDIUM

```typescript
// ❌ BAD - May log sensitive data
console.error("[Notification Service] Error:", error);

// ✅ GOOD - Sanitized logging
import { logger } from "@/lib/logger";

logger.error("Notification service error", {
  errorCode: error.code,
  // Don't log full error object which may contain tokens/keys
});
```

**Recommendation:**

- Use the existing `lib/logger.ts` consistently
- Never log full error objects in production
- Implement log sanitization for sensitive fields

---

### 1.2 Authentication & Authorization

#### ✅ Strong Points

- Proper RLS policies on all tables
- Supabase authentication integration
- `createSafeAction` wrapper for server actions
- Ownership verification helpers

#### ⚠️ Improvements Needed

**Missing Rate Limiting on Critical Endpoints:**

```typescript
// app/api/chat/route.ts - No rate limiting visible
export async function POST(req: Request) {
  // Add rate limiting here
  const identifier = await getRateLimitIdentifier(req);
  const { success } = await ratelimit.limit(identifier);

  if (!success) {
    return new Response("Too many requests", { status: 429 });
  }
  // ... rest of handler
}
```

---

## 2. Code Quality Analysis 📊

### 2.1 TypeScript Usage

#### ✅ Excellent

- Strict mode enabled in `tsconfig.json`
- Comprehensive type definitions in `lib/db/schema.ts`
- Good use of Zod for runtime validation
- ESLint rule: `@typescript-eslint/no-explicit-any: "error"`

#### ⚠️ Issues Found

**1. Type Safety Violations (36 instances)**

```typescript
// lib/safe-action.ts:120
// @ts-expect-error - Dynamic import typing handling
await inngest.send({ name: event, data });
```

**Recommendation:** Fix the type instead of suppressing:

```typescript
// ✅ Better approach
type InngestEventMap = import("@/lib/inngest/client").InngestEvents;
type EventName = keyof InngestEventMap;

async function triggerEvent<T extends EventName>(
  event: T,
  data: InngestEventMap[T]["data"],
): Promise<void> {
  const { inngest } = await import("@/lib/inngest/client");
  await inngest.send({ name: event, data });
}
```

---

### 2.2 Console Statements in Production

**Found:** 50+ instances of `console.log`, `console.warn`, `console.error`  
**Severity:** MEDIUM  
**Impact:** Performance, security (data leakage), debugging noise

**Examples:**

```typescript
// hooks/use-server-action.ts:45
console.error("[useServerAction] Unexpected error:", unexpectedError);

// lib/services/notification-service.ts:78
console.error("[Notification Service] Error getting settings:", error);

// lib/safe-action.ts:156
console.error(`[Action Error ${requestId}]:`, error);
```

**Recommendation:**
Replace all console statements with the logger:

```typescript
// ❌ BAD
console.error("[Service] Error:", error);

// ✅ GOOD
import { logger } from "@/lib/logger";

logger.error("Service error occurred", {
  service: "notification",
  errorCode: error.code,
  requestId,
});
```

**Action Items:**

1. Create ESLint rule to ban console statements
2. Run codemod to replace existing instances
3. Update `lib/logger.ts` to handle all log levels

---

### 2.3 Error Handling

#### ✅ Good Practices

- Centralized error handling in `lib/safe-action.ts`
- Custom error types (FeatureNotAvailableError)
- Proper error boundaries in React components

#### ⚠️ Improvements

**1. Inconsistent Error Handling:**

```typescript
// ❌ Inconsistent
try {
  // ...
} catch (error) {
  console.error("Error:", error); // Sometimes
  return null; // Sometimes
  throw error; // Sometimes
}

// ✅ Consistent
try {
  // ...
} catch (error) {
  logger.error("Operation failed", {
    operation: "fetchData",
    error: error instanceof Error ? error.message : "Unknown error",
  });

  return {
    success: false,
    error: error instanceof Error ? error.message : "An error occurred",
  };
}
```

**2. Missing Error Context:**

```typescript
// ❌ BAD - No context
catch (error) {
  console.error("Error:", error);
}

// ✅ GOOD - Rich context
catch (error) {
  logger.error("Failed to sync location", {
    locationId,
    accountId,
    operation: "syncLocationData",
    error: error instanceof Error ? error.message : "Unknown",
    timestamp: new Date().toISOString(),
  });
}
```

---

## 3. Performance Analysis ⚡

### 3.1 Database Queries

#### ✅ Good Practices

- Comprehensive indexes on frequently queried columns
- Composite indexes for common query patterns
- Proper use of `limit()` in queries

#### ⚠️ Potential Issues

**1. N+1 Query Problem:**

```typescript
// Potential N+1 in reviews fetching
const locations = await db.select().from(locations);

for (const location of locations) {
  // ❌ Separate query for each location
  const reviews = await db
    .select()
    .from(reviews)
    .where(eq(reviews.locationId, location.id));
}

// ✅ Better: Use joins or batch queries
const locationsWithReviews = await db
  .select()
  .from(locations)
  .leftJoin(reviews, eq(locations.id, reviews.locationId));
```

**2. Missing Pagination:**

```typescript
// app/actions/reviews.ts
// TODO: Consider migrating to searchParams in URL for better SEO

// ✅ Add cursor-based pagination
export async function getReviews(locationId: string, cursor?: string) {
  const query = db
    .select()
    .from(reviews)
    .where(eq(reviews.locationId, locationId))
    .orderBy(desc(reviews.createdAt))
    .limit(20);

  if (cursor) {
    query.where(lt(reviews.createdAt, cursor));
  }

  return query;
}
```

---

### 3.2 Caching Strategy

#### ✅ Implemented

- `lib/cache.ts` with Redis integration
- Performance cache table: `location_performance_cache`
- Semantic search cache: `semantic_search_cache`

#### ⚠️ Missing

- No cache invalidation strategy documented
- No cache warming for critical paths
- Missing cache hit/miss metrics

**Recommendation:**

```typescript
// lib/cache.ts - Add metrics
export async function getCached<T>(
  key: string,
  fetcher: () => Promise<T>,
  ttl: number,
): Promise<{ data: T; cacheHit: boolean }> {
  const cached = await redis.get(key);

  if (cached) {
    // Track cache hit
    await trackMetric("cache.hit", { key });
    return { data: JSON.parse(cached), cacheHit: true };
  }

  const data = await fetcher();
  await redis.setex(key, ttl, JSON.stringify(data));

  // Track cache miss
  await trackMetric("cache.miss", { key });
  return { data, cacheHit: false };
}
```

---

### 3.3 Bundle Size

**Current Setup:**

- Next.js 16 with automatic code splitting
- Dynamic imports for heavy components
- `output: "standalone"` for Docker deployment

**Recommendations:**

1. Analyze bundle with `pnpm run build:analyze`
2. Consider lazy loading for:
   - Chart.js components
   - PDF generation libraries
   - Excel export functionality
3. Use `next/dynamic` for admin-only components

---

## 4. Database Schema Review 🗄️

### 4.1 Schema Design

#### ✅ Excellent Design

- Comprehensive schema with 50+ tables
- Proper foreign key relationships
- Good use of enums for type safety
- Vector embeddings for semantic search
- Proper indexing strategy

#### ⚠️ Potential Issues

**1. Large JSONB Fields:**

```sql
-- locations.settings: LocationSettings (complex nested object)
-- locations.metadata: any
-- posts.mediaItems: array of objects

-- Risk: Hard to query, no schema validation at DB level
```

**Recommendation:**

- Consider normalizing frequently queried JSONB fields
- Add CHECK constraints for JSONB structure validation
- Document JSONB schemas in TypeScript interfaces

**2. Missing Soft Delete Pattern:**

```typescript
// Some tables have soft delete (profiles, locations)
// Others don't (reviews, posts)

// ✅ Standardize across all tables
export const reviews = pgTable("reviews", {
  // ... existing fields
  isDeleted: boolean("is_deleted").default(false).notNull(),
  deletedAt: timestamp("deleted_at"),
  deletedBy: uuid("deleted_by").references(() => profiles.id),
});
```

---

### 4.2 RLS Policies

#### ✅ Comprehensive Coverage

- All tables have RLS policies
- Proper ownership chains
- Service role bypass available

#### ⚠️ Complexity Warning

```sql
-- Some policies are very complex
selectOwn: pgPolicy("reviews_select_own", {
  for: "select",
  to: authenticatedRole,
  using: sql`${table.locationId} IN (
    SELECT l.id FROM locations l
    INNER JOIN google_accounts ga ON l.account_id = ga.id
    WHERE ga.profile_id = auth.uid()
  )`,
})
```

**Recommendation:**

- Create database views for common ownership checks
- Add performance monitoring for RLS queries
- Consider caching ownership checks in Redis

---

## 5. Technical Debt 📝

### 5.1 TODO/FIXME Analysis

**Found:** 36 TODO/FIXME comments

**High Priority:**

```typescript
// lib/ai/prompts/index.ts
// TODO: Add auto-responder mode in Phase 2
// TODO: Add customer agent mode in Phase 3

// app/actions/embeddings.ts
deletedCount: 0, // TODO: Fix rowCount issue

// app/actions/dashboard-bridge.ts
// TODO: Send batch to Inngest
// TODO: Send to Inngest for posting
```

**Recommendation:**

1. Create GitHub issues for all TODOs
2. Prioritize by impact and effort
3. Set deadlines for critical items
4. Remove completed TODOs

---

### 5.2 Deprecated Code

```typescript
// lib/services/ai-learning-service.ts
export async function getUserPreferences(_userId: string) {
  console.warn(
    "[AI Learning] getUserPreferences is deprecated, use getLocationPreferences",
  );
  // ...
}
```

**Recommendation:**

- Remove deprecated functions in next major version
- Add deprecation warnings to TypeScript types
- Update all call sites

---

## 6. Testing Strategy 🧪

### 6.1 Current Coverage

#### ✅ Good Setup

- Jest for unit tests
- Playwright for E2E tests
- Integration tests configured
- MSW for API mocking

#### ⚠️ Gaps

**1. Missing Test Coverage:**

```typescript
// tests/unit/services/daily-brief-service.test.ts
// TODO: Re-enable when generateDailyBrief AI/DB mock chain is stable

// Many service files have no tests
// lib/services/competitor-service.ts - No tests
// lib/services/notification-service.ts - No tests
```

**2. No Performance Tests:**

- Missing load tests for API endpoints
- No database query performance tests
- No bundle size regression tests

**Recommendation:**

```typescript
// Add performance tests
describe("Performance Tests", () => {
  it("should handle 100 concurrent requests", async () => {
    const requests = Array(100)
      .fill(null)
      .map(() => fetch("/api/reviews"));

    const start = Date.now();
    await Promise.all(requests);
    const duration = Date.now() - start;

    expect(duration).toBeLessThan(5000); // 5 seconds max
  });
});
```

---

## 7. Dependencies Analysis 📦

### 7.1 Security Audit

**Run:** `pnpm audit`

**Critical Findings:**

- Check for outdated packages with known vulnerabilities
- Review `pnpm.overrides` in package.json

**Current Overrides:**

```json
{
  "esbuild": "^0.25.0",
  "glob@>=10.2.0 <10.5.0": ">=10.5.0",
  "diff@<8.0.3": ">=8.0.3"
}
```

**Recommendation:**

- Run `pnpm audit --fix` regularly
- Set up Dependabot for automated updates
- Review security advisories weekly

---

### 7.2 Version Management

#### ⚠️ Beta/RC Versions

```json
{
  "next": "^16.1.6", // Stable
  "react": "^19.0.0", // Recently stable
  "zod": "^4.2.1" // Check if stable
}
```

**Recommendation:**

- Pin exact versions for production
- Test thoroughly before upgrading major versions
- Keep changelog of breaking changes

---

## 8. AI Integration Review 🤖

### 8.1 Multi-Provider Setup

#### ✅ Good Architecture

- Support for multiple AI providers (Anthropic, Google, OpenAI)
- Token usage tracking in `ai_usage_log` table
- Cost tracking per action

#### ⚠️ Improvements

**1. Missing Fallback Strategy:**

```typescript
// ❌ No fallback if primary provider fails
const response = await generateText({
  model: anthropic("claude-3-5-sonnet-20241022"),
  // ...
});

// ✅ Add fallback
async function generateWithFallback(prompt: string) {
  try {
    return await generateText({
      model: anthropic("claude-3-5-sonnet-20241022"),
      prompt,
    });
  } catch (error) {
    logger.warn("Primary AI provider failed, using fallback");
    return await generateText({
      model: google("gemini-2.0-flash-exp"),
      prompt,
    });
  }
}
```

**2. No Rate Limiting for AI Calls:**

```typescript
// Add AI-specific rate limiting
const aiRateLimit = new Ratelimit({
  redis,
  limiter: Ratelimit.slidingWindow(100, "1 h"), // 100 calls per hour
  prefix: "ai-calls",
});
```

---

### 8.2 Cost Management

#### ✅ Implemented

- Token tracking in database
- Cost calculation per request

#### ⚠️ Missing

- No budget alerts
- No cost optimization strategies
- No A/B testing for model selection

**Recommendation:**

```typescript
// lib/ai/cost-monitor.ts
export async function checkBudget(userId: string): Promise<boolean> {
  const monthlyUsage = await db
    .select({ total: sum(aiUsageLog.costUsd) })
    .from(aiUsageLog)
    .where(
      and(
        eq(aiUsageLog.userId, userId),
        gte(aiUsageLog.createdAt, startOfMonth(new Date())),
      ),
    );

  const budget = await getUserBudget(userId);

  if (monthlyUsage.total >= budget) {
    await sendBudgetAlert(userId);
    return false;
  }

  return true;
}
```

---

## 9. Recommendations Summary 🎯

### 9.1 Critical (Fix Immediately)

1. **Environment Variable Validation**
   - Create `lib/env.ts` with Zod validation
   - Fail fast on missing required variables
   - Estimated effort: 2 hours

2. **Remove Console Statements**
   - Replace with logger throughout codebase
   - Add ESLint rule to prevent future usage
   - Estimated effort: 4 hours

3. **Fix Type Safety Issues**
   - Remove all `@ts-expect-error` suppressions
   - Fix underlying type issues
   - Estimated effort: 8 hours

---

### 9.2 High Priority (Fix This Sprint)

4. **Add Rate Limiting**
   - Implement on all public API routes
   - Add AI-specific rate limits
   - Estimated effort: 4 hours

5. **Improve Error Handling**
   - Standardize error handling patterns
   - Add error context everywhere
   - Estimated effort: 6 hours

6. **Database Query Optimization**
   - Fix N+1 queries
   - Add pagination everywhere
   - Estimated effort: 8 hours

---

### 9.3 Medium Priority (Next Sprint)

7. **Increase Test Coverage**
   - Add tests for all services
   - Re-enable disabled tests
   - Target: 80% coverage
   - Estimated effort: 16 hours

8. **Performance Monitoring**
   - Add APM (Application Performance Monitoring)
   - Track slow queries
   - Monitor bundle size
   - Estimated effort: 8 hours

9. **Documentation**
   - Document all JSONB schemas
   - Add API documentation
   - Create architecture diagrams
   - Estimated effort: 12 hours

---

### 9.4 Low Priority (Backlog)

10. **Refactor Technical Debt**
    - Address all TODO comments
    - Remove deprecated code
    - Estimated effort: 20 hours

11. **AI Cost Optimization**
    - Implement budget alerts
    - Add model A/B testing
    - Optimize prompts
    - Estimated effort: 12 hours

---

## 10. Code Examples & Patterns 💡

### 10.1 Recommended Patterns

#### Environment Variables

```typescript
// lib/env.ts
import { z } from "zod";

const envSchema = z.object({
  // Database
  DATABASE_URL: z.string().url(),

  // APIs
  GOOGLE_PLACES_API_KEY: z.string().min(1),
  RESEND_API_KEY: z.string().min(1),

  // AI Providers
  ANTHROPIC_API_KEY: z.string().min(1),
  GOOGLE_AI_API_KEY: z.string().min(1),

  // Redis
  UPSTASH_REDIS_REST_URL: z.string().url(),
  UPSTASH_REDIS_REST_TOKEN: z.string().min(1),

  // Feature Flags
  NODE_ENV: z.enum(["development", "production", "test"]),
  NEXT_PUBLIC_APP_URL: z.string().url(),
});

export const env = envSchema.parse(process.env);

// Usage:
import { env } from "@/lib/env";
const apiKey = env.GOOGLE_PLACES_API_KEY; // Type-safe!
```

---

#### Logging Pattern

```typescript
// lib/logger.ts - Enhanced
import { createLogger, format, transports } from "winston";

export const logger = createLogger({
  level: process.env.LOG_LEVEL || "info",
  format: format.combine(
    format.timestamp(),
    format.errors({ stack: true }),
    format.json(),
  ),
  defaultMeta: { service: "nnh-ai-studio" },
  transports: [
    new transports.Console(),
    // Add external logging service in production
    ...(process.env.NODE_ENV === "production"
      ? [new transports.Http({ host: "logs.example.com" })]
      : []),
  ],
});

// Usage:
logger.info("User logged in", { userId, timestamp });
logger.error("Database query failed", {
  query: "SELECT * FROM users",
  error: error.message,
  stack: error.stack,
});
```

---

#### Error Handling Pattern

```typescript
// lib/errors.ts
export class AppError extends Error {
  constructor(
    message: string,
    public code: string,
    public statusCode: number = 500,
    public metadata?: Record<string, unknown>,
  ) {
    super(message);
    this.name = "AppError";
  }
}

export class ValidationError extends AppError {
  constructor(message: string, metadata?: Record<string, unknown>) {
    super(message, "VALIDATION_ERROR", 400, metadata);
  }
}

export class NotFoundError extends AppError {
  constructor(resource: string, id: string) {
    super(`${resource} not found`, "NOT_FOUND", 404, { resource, id });
  }
}

// Usage:
if (!location) {
  throw new NotFoundError("Location", locationId);
}
```

---

#### Database Query Pattern

```typescript
// lib/db/queries/reviews.ts
import { db } from "@/lib/db";
import { reviews, locations } from "@/lib/db/schema";
import { eq, desc, and, gte } from "drizzle-orm";

export async function getReviewsWithLocation(
  userId: string,
  options: {
    limit?: number;
    cursor?: Date;
    locationId?: string;
  } = {},
) {
  const { limit = 20, cursor, locationId } = options;

  const query = db
    .select({
      review: reviews,
      location: {
        id: locations.id,
        name: locations.locationName,
      },
    })
    .from(reviews)
    .innerJoin(locations, eq(reviews.locationId, locations.id))
    .innerJoin(googleAccounts, eq(locations.accountId, googleAccounts.id))
    .where(
      and(
        eq(googleAccounts.profileId, userId),
        locationId ? eq(reviews.locationId, locationId) : undefined,
        cursor ? gte(reviews.createdAt, cursor) : undefined,
      ),
    )
    .orderBy(desc(reviews.createdAt))
    .limit(limit);

  return query;
}
```

---

## 11. Conclusion

### Overall Score: 4/5 ⭐⭐⭐⭐

**This is a well-architected, production-ready application with:**

- Strong foundation (Next.js 16, TypeScript, Drizzle ORM)
- Comprehensive feature set
- Good security practices (RLS, authentication)
- Scalable architecture

**Key areas for improvement:**

1. Environment variable validation (Critical)
2. Remove console statements (Critical)
3. Fix type safety issues (Critical)
4. Add rate limiting (High)
5. Improve test coverage (High)

**Estimated Total Effort for Critical + High Priority Items:** 32 hours

**Recommended Timeline:**

- Week 1: Critical issues (14 hours)
- Week 2: High priority issues (18 hours)
- Week 3+: Medium/Low priority items

---

## 12. Next Steps

1. **Create GitHub Issues** for all recommendations
2. **Prioritize** based on business impact
3. **Assign** to team members
4. **Track Progress** in project board
5. **Schedule** follow-up review in 1 month

---

**Review Completed:** January 2025  
**Reviewed By:** AI Code Reviewer  
**Status:** Ready for Team Discussion
