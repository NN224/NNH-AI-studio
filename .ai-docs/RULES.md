# Rules - Do's and Don'ts

> **Critical rules that must be followed.** Violations cause bugs, security issues, or poor UX.

---

## 🔴 CRITICAL: Never Do These

### 1. Never Use REST API Pattern for CRUD

```typescript
// ❌ WRONG - Don't create API routes for data operations
// app/api/reviews/route.ts
export async function POST(req: Request) {
  const data = await req.json();
  // ...
}

// ❌ WRONG - Don't fetch from API routes
const response = await fetch("/api/reviews", {
  method: "POST",
  body: JSON.stringify(data),
});
```

```typescript
// ✅ CORRECT - Use Server Actions
"use server";
export const createReviewAction = createSafeAction(
  schema,
  async (input, ctx) => {
    return await ctx.db.insert(reviews).values(input).returning();
  },
);

// ✅ CORRECT - Call directly
const result = await createReviewAction(data);
```

### 2. Never Use `any` Type

```typescript
// ❌ WRONG
async function handleData(data: any) { ... }
const result = response as any;

// ✅ CORRECT
async function handleData(data: ReviewInput) { ... }
const result = response as ReviewResponse;
```

### 3. Never Skip Validation

```typescript
// ❌ WRONG - Direct database access without validation
export async function createReview(data: unknown) {
  await db.insert(reviews).values(data); // Dangerous!
}

// ✅ CORRECT - Always validate with Zod
export const createReviewAction = createSafeAction(
  z.object({
    locationId: z.string().uuid(),
    content: z.string().min(1).max(5000),
  }),
  async (input, ctx) => {
    // input is now validated and typed
  },
);
```

### 4. Never Trust Client Input for Authorization

```typescript
// ❌ WRONG - Trusting locationId from client
export const getData = createSafeAction(schema, async (input, ctx) => {
  return await ctx.db.query.reviews.findMany({
    where: eq(reviews.locationId, input.locationId), // Anyone can pass any ID!
  });
});

// ✅ CORRECT - Always verify ownership
export const getData = createSafeAction(schema, async (input, ctx) => {
  const isOwner = await ctx.helpers.verifyLocationOwnership(input.locationId);
  if (!isOwner) throw new Error("Unauthorized");

  return await ctx.db.query.reviews.findMany({
    where: eq(reviews.locationId, input.locationId),
  });
});
```

### 5. Never Use Default Exports

```typescript
// ❌ WRONG
export default function MyComponent() { ... }
export default async function handler() { ... }

// ✅ CORRECT
export function MyComponent() { ... }
export async function myAction() { ... }
```

### 6. Never Hardcode Strings (Use Translations)

```typescript
// ❌ WRONG
<button>Save</button>
<p>No reviews found</p>
toast.success("Review approved!");

// ✅ CORRECT
<button>{t("save")}</button>
<p>{t("reviews.empty")}</p>
toast.success(t("reviews.approved"));
```

### 7. Never Fetch Data in useEffect

```typescript
// ❌ WRONG - Client-side fetching
"use client";
export function Reviews() {
  const [data, setData] = useState(null);

  useEffect(() => {
    fetch("/api/reviews")
      .then(r => r.json())
      .then(setData);
  }, []);
}

// ✅ CORRECT - Server Component fetches, Client Component receives
// page.tsx (Server Component)
export default async function Page() {
  const data = await getReviews(); // Server-side fetch
  return <ReviewsClient initialData={data} />;
}

// reviews-client.tsx (Client Component)
"use client";
export function ReviewsClient({ initialData }: Props) {
  const [data, setData] = useState(initialData);
  // Interactive logic here
}
```

### 8. Never Create Actions Without Factory

```typescript
// ❌ WRONG - Manual action without auth/validation/error handling
"use server";
export async function updateReview(id: string, reply: string) {
  await db.update(reviews).set({ reply }).where(eq(reviews.id, id));
}

// ✅ CORRECT - Use createSafeAction
("use server");
export const updateReviewAction = createSafeAction(
  z.object({ id: z.string().uuid(), reply: z.string() }),
  async (input, ctx) => {
    await ctx.helpers.verifyReviewOwnership(input.id);
    return await ctx.db
      .update(reviews)
      .set({ reply: input.reply })
      .where(eq(reviews.id, input.id))
      .returning();
  },
);
```

---

## 🟡 HIGH: Avoid These

### 1. Avoid Sequential Awaits (Use Promise.all)

```typescript
// ❌ SLOW - Each await waits for the previous one
const stats = await getStats(id); // 100ms
const reviews = await getReviews(id); // 150ms
const posts = await getPosts(id); // 100ms
// Total: 350ms

// ✅ FAST - All run in parallel
const [stats, reviews, posts] = await Promise.all([
  getStats(id), // 100ms
  getReviews(id), // 150ms
  getPosts(id), // 100ms
]);
// Total: 150ms (max of all)
```

### 2. Avoid Inline Styles (Use Tailwind)

```typescript
// ❌ WRONG
<div style={{ marginTop: 20, padding: 16 }}>

// ✅ CORRECT
<div className="mt-5 p-4">
```

### 3. Avoid Magic Numbers

```typescript
// ❌ WRONG
if (confidence >= 0.85) { ... }
const items = data.slice(0, 6);

// ✅ CORRECT
const HIGH_CONFIDENCE_THRESHOLD = 0.85;
const MAX_DISPLAYED_ITEMS = 6;

if (confidence >= HIGH_CONFIDENCE_THRESHOLD) { ... }
const items = data.slice(0, MAX_DISPLAYED_ITEMS);
```

### 4. Avoid Unnecessary "use client"

```typescript
// ❌ WRONG - No interactivity, shouldn't be client component
"use client";
export function StaticCard({ title, value }: Props) {
  return (
    <div className="p-4">
      <h3>{title}</h3>
      <p>{value}</p>
    </div>
  );
}

// ✅ CORRECT - Keep as Server Component (default)
export function StaticCard({ title, value }: Props) {
  return (
    <div className="p-4">
      <h3>{title}</h3>
      <p>{value}</p>
    </div>
  );
}
```

### 5. Avoid Prop Drilling (Use Composition)

```typescript
// ❌ WRONG - Passing props through multiple levels
<Parent user={user}>
  <Child user={user}>
    <GrandChild user={user}>
      <GreatGrandChild user={user} />
    </GrandChild>
  </Child>
</Parent>

// ✅ CORRECT - Use composition or context
<Parent>
  <UserProvider user={user}>
    <Child>
      <GrandChild>
        <GreatGrandChild /> {/* Uses useUser() hook */}
      </GrandChild>
    </Child>
  </UserProvider>
</Parent>
```

---

## 🟢 BEST PRACTICES: Always Do These

### 1. Always Validate UUID Before Database Queries

```typescript
// ✅ CORRECT
const isValidUUID = (id: string) =>
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);

export const getData = cache(async (id: string) => {
  if (!isValidUUID(id)) return null; // Prevents SQL injection
  // ...
});
```

### 2. Always Return null for Failures in Data Functions

```typescript
// ✅ CORRECT - Data functions return null on any failure
export const getData = cache(async (id: string) => {
  if (!isValidUUID(id)) return null;

  const user = await getAuthUser();
  if (!user) return null;

  const hasAccess = await verifyAccess(id, user.id);
  if (!hasAccess) return null;

  return await fetchData(id);
});
```

### 3. Always Use Named Imports for Icons

```typescript
// ✅ CORRECT - Tree-shakeable
import { Star, Heart, Settings } from "lucide-react";
```

### 4. Always Include JSDoc for Public Functions

```typescript
// ✅ CORRECT
/**
 * Fetches daily brief data for a location.
 *
 * @param locationId - UUID of the location
 * @returns Brief data or null if unauthorized/not found
 *
 * @example
 * const data = await getDailyBriefData("abc-123-...");
 */
export const getDailyBriefData = cache(async (locationId: string) => {
  // ...
});
```

### 5. Always Use useTransition for Non-Blocking Actions

```typescript
// ✅ CORRECT - UI remains responsive
const [isPending, startTransition] = useTransition();

const handleApprove = () => {
  startTransition(async () => {
    await approveAction({ id });
  });
};

return (
  <Button onClick={handleApprove} disabled={isPending}>
    {isPending ? <Spinner /> : t("approve")}
  </Button>
);
```

### 6. Always Handle Optimistic Updates with Rollback

```typescript
// ✅ CORRECT - Optimistic update with error rollback
const [optimisticIds, setOptimisticIds] = useState<Set<string>>(new Set());

const handleApprove = async (id: string) => {
  // 1. Optimistic update (instant UI feedback)
  setOptimisticIds((prev) => new Set([...prev, id]));

  try {
    // 2. Server action
    const result = await approveAction({ id });

    if (!result.success) {
      throw new Error(result.error);
    }

    // 3. Success - refresh data
    onRefresh?.();
  } catch (error) {
    // 4. Rollback on error
    setOptimisticIds((prev) => {
      const next = new Set(prev);
      next.delete(id);
      return next;
    });
    toast.error(t("failed"));
  }
};
```

### 7. Always Check Plan Before AI Features

```typescript
// ✅ CORRECT - Check billing before expensive operations
export const generateReplyAction = createSafeAction(
  schema,
  async (input, ctx) => {
    // Check plan first (fast, cached)
    await requirePlan(ctx.user.id, "starter", "ai_replies");

    // Then do expensive AI call
    const reply = await generateAIReply(input);
    return reply;
  },
);
```

### 8. Always Use Zod Schemas in Shared Location

```typescript
// ✅ CORRECT - Schemas in lib/validations/
// lib/validations/review.ts
export const reviewSchema = z.object({
  id: z.string().uuid(),
  reply: z.string().min(1).max(5000),
});

export type ReviewInput = z.infer<typeof reviewSchema>;

// Used in both action and component
import { reviewSchema, type ReviewInput } from "@/lib/validations/review";
```

---

## 📁 File Organization Rules

### Naming Conventions

| Type           | Convention            | Example               |
| -------------- | --------------------- | --------------------- |
| Components     | PascalCase            | `ReviewCard.tsx`      |
| Files          | kebab-case            | `review-card.tsx`     |
| Server Actions | camelCase + Action    | `approveReviewAction` |
| Data Functions | get/fetch + camelCase | `getReviewData`       |
| Hooks          | use + camelCase       | `useReviewActions`    |
| Types          | PascalCase            | `ReviewData`          |
| Zod Schemas    | camelCase + Schema    | `reviewSchema`        |
| Constants      | SCREAMING_SNAKE       | `MAX_ITEMS`           |

### Import Order

```typescript
// 1. React/Next
import { useState, useCallback } from "react";
import { useRouter } from "next/navigation";

// 2. External libraries
import { z } from "zod";
import { toast } from "sonner";

// 3. Internal - absolute imports
import { Button } from "@/components/ui/button";
import { createSafeAction } from "@/lib/safe-action";
import { reviewSchema } from "@/lib/validations/review";

// 4. Internal - relative imports
import { ReviewCard } from "./review-card";

// 5. Types
import type { Review } from "@/lib/types";
```

---

## 🔒 Security Rules

### Authentication

- ✅ Always call `getAuthUser()` at start of Server Actions
- ✅ Use `createSafeAction` which does this automatically
- ❌ Never assume user is authenticated in API routes

### Authorization

- ✅ Always verify ownership chain before data access
- ✅ Use `ctx.helpers.verifyOwnership()` functions
- ❌ Never trust IDs from client without verification

### Input Validation

- ✅ Always use Zod schemas
- ✅ Validate on both client (UX) and server (security)
- ❌ Never pass raw user input to database queries

### Data Exposure

- ✅ Return only necessary fields
- ✅ Use `.select()` to limit database columns
- ❌ Never expose internal IDs or system data

---

## 🌍 i18n Rules

### Translation Keys

```typescript
// ✅ CORRECT - Semantic, nested keys
"reviews": {
  "title": "Reviews",
  "empty": "No reviews yet",
  "actions": {
    "approve": "Approve",
    "reject": "Reject"
  }
}

// ❌ WRONG - Flat, non-semantic keys
"reviewsTitle": "Reviews"
"noReviews": "No reviews yet"
```

### Usage

```typescript
// Server Component
import { getTranslations } from "next-intl/server";
const t = await getTranslations("reviews");

// Client Component
import { useTranslations } from "next-intl";
const t = useTranslations("reviews");

// Usage (same for both)
<h1>{t("title")}</h1>
<p>{t("empty")}</p>
<button>{t("actions.approve")}</button>
```

### Adding New Keys

1. Add to `messages/en.json`
2. Add to `messages/ar.json`
3. Run `pnpm lint` to check for missing keys

---

## 🧪 Testing Rules

### Unit Tests

- ✅ Test pure functions and utilities
- ✅ Mock external dependencies
- ❌ Don't test implementation details

### Integration Tests

- ✅ Test Server Actions with real database
- ✅ Use test fixtures for consistent data
- ❌ Don't test third-party APIs directly

### E2E Tests

- ✅ Test critical user flows
- ✅ Use data-testid attributes
- ❌ Don't test every edge case in E2E

---

_See [PATTERNS.md](./PATTERNS.md) for implementation examples._
