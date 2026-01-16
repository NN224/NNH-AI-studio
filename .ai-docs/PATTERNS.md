# Code Patterns

> **Copy-paste ready patterns** used throughout NNH AI Studio.

---

## Table of Contents

1. [Server Action Pattern](#1-server-action-pattern)
2. [Data Layer Pattern](#2-data-layer-pattern)
3. [Component Patterns](#3-component-patterns)
4. [Form Patterns](#4-form-patterns)
5. [Optimistic UI Pattern](#5-optimistic-ui-pattern)
6. [Inngest Job Pattern](#6-inngest-job-pattern)
7. [Billing Gate Pattern](#7-billing-gate-pattern)
8. [Error Handling Pattern](#8-error-handling-pattern)
9. [Translation Pattern](#9-translation-pattern)
10. [Testing Patterns](#10-testing-patterns)

---

## 1. Server Action Pattern

### Basic Action

```typescript
// app/actions/reviews.ts
"use server";

import { z } from "zod";
import { eq } from "drizzle-orm";
import { createSafeAction } from "@/lib/safe-action";
import { reviews } from "@/lib/db/schema";
import { revalidatePath } from "next/cache";

const approveReviewSchema = z.object({
  reviewId: z.string().uuid(),
});

export const approveReviewAction = createSafeAction(
  approveReviewSchema,
  async (input, ctx) => {
    // 1. Verify ownership
    const isOwner = await ctx.helpers.verifyReviewOwnership(input.reviewId);
    if (!isOwner) {
      throw new Error("Unauthorized");
    }

    // 2. Perform mutation
    const [updated] = await ctx.db
      .update(reviews)
      .set({
        status: "approved",
        approvedAt: new Date(),
      })
      .where(eq(reviews.id, input.reviewId))
      .returning();

    // 3. Revalidate cache
    revalidatePath(`/dashboard/locations/${updated.locationId}`);

    return updated;
  },
);
```

### Action with Billing Check

```typescript
// app/actions/ai-reply.ts
"use server";

import { createSafeAction } from "@/lib/safe-action";
import { requirePlan } from "@/lib/billing-gate";
import { generateAIReply } from "@/lib/ai/gemini";

const generateReplySchema = z.object({
  reviewId: z.string().uuid(),
  locationId: z.string().uuid(),
});

export const generateReplyAction = createSafeAction(
  generateReplySchema,
  async (input, ctx) => {
    // 1. Check plan first (fast, before expensive operations)
    await requirePlan(ctx.user.id, "starter", "ai_replies");

    // 2. Verify ownership
    const isOwner = await ctx.helpers.verifyReviewOwnership(input.reviewId);
    if (!isOwner) throw new Error("Unauthorized");

    // 3. Get required data
    const [review, businessDna] = await Promise.all([
      ctx.db.query.reviews.findFirst({
        where: eq(reviews.id, input.reviewId),
      }),
      ctx.db.query.businessDna.findFirst({
        where: eq(businessDna.locationId, input.locationId),
      }),
    ]);

    // 4. Generate AI reply
    const reply = await generateAIReply({
      review,
      businessDna,
    });

    // 5. Save draft
    const [draft] = await ctx.db
      .insert(reviewDrafts)
      .values({
        reviewId: input.reviewId,
        locationId: input.locationId,
        draftReply: reply.text,
        confidence: reply.confidence,
        status: "pending",
      })
      .returning();

    return draft;
  },
);
```

### Action with Inngest Event

```typescript
// app/actions/sync.ts
"use server";

export const triggerSyncAction = createSafeAction(
  z.object({ locationId: z.string().uuid() }),
  async (input, ctx) => {
    const isOwner = await ctx.helpers.verifyLocationOwnership(input.locationId);
    if (!isOwner) throw new Error("Unauthorized");

    // Trigger background job
    await ctx.helpers.triggerEvent("sync/location.reviews", {
      locationId: input.locationId,
      userId: ctx.user.id,
    });

    return { triggered: true };
  },
);
```

---

## 2. Data Layer Pattern

### Basic Data Function

```typescript
// app/data/reviews.ts
import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import { db } from "@/lib/db";
import { eq, desc, and } from "drizzle-orm";
import { reviews, locations, googleAccounts } from "@/lib/db/schema";

const isValidUUID = (id: string) =>
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);

export const getReviewsData = cache(async (locationId: string) => {
  // 1. Validate input
  if (!isValidUUID(locationId)) return null;

  // 2. Check authentication
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  // 3. Verify ownership via JOIN (single query)
  const location = await db.query.locations.findFirst({
    where: eq(locations.id, locationId),
    with: {
      googleAccount: {
        columns: { profileId: true },
      },
    },
  });

  if (!location || location.googleAccount?.profileId !== user.id) {
    return null;
  }

  // 4. Fetch data
  const reviewsList = await db.query.reviews.findMany({
    where: eq(reviews.locationId, locationId),
    orderBy: [desc(reviews.createdAt)],
    limit: 50,
  });

  return reviewsList;
});
```

### Data Function with Parallel Fetching

```typescript
// app/data/overview.ts
import { cache } from "react";

export const getDailyBriefData = cache(async (locationId: string) => {
  if (!isValidUUID(locationId)) return null;

  const user = await getAuthUser();
  if (!user) return null;

  const hasAccess = await verifyLocationAccess(locationId, user.id);
  if (!hasAccess) return null;

  // CRITICAL: Parallel fetching
  const [stats, pendingDrafts, suggestedPosts, recentInsights] =
    await Promise.all([
      getStats24h(locationId),
      getPendingDrafts(locationId),
      getSuggestedPosts(locationId),
      getRecentInsights(locationId),
    ]);

  return {
    stats,
    pendingDrafts,
    suggestedPosts,
    recentInsights,
  };
});

// Helper functions (also cached)
const getStats24h = cache(async (locationId: string) => {
  const since = new Date(Date.now() - 24 * 60 * 60 * 1000);

  const [newReviews, pendingReplies] = await Promise.all([
    db
      .select({ count: sql<number>`count(*)` })
      .from(reviews)
      .where(
        and(eq(reviews.locationId, locationId), gte(reviews.createdAt, since)),
      ),
    db
      .select({ count: sql<number>`count(*)` })
      .from(reviews)
      .where(and(eq(reviews.locationId, locationId), isNull(reviews.reply))),
  ]);

  return {
    newReviews: newReviews[0]?.count ?? 0,
    pendingReplies: pendingReplies[0]?.count ?? 0,
  };
});
```

---

## 3. Component Patterns

### Server Component (Page)

```typescript
// app/(dashboard)/dashboard/locations/[id]/page.tsx
import { getDailyBriefData } from "@/app/data/overview";
import { OverviewClient } from "./overview-client";
import { notFound } from "next/navigation";

interface Props {
  params: Promise<{ id: string }>;
}

export default async function OverviewPage({ params }: Props) {
  const { id } = await params;
  const data = await getDailyBriefData(id);

  if (!data) {
    notFound();
  }

  return <OverviewClient initialData={data} locationId={id} />;
}
```

### Client Component

```typescript
// app/(dashboard)/dashboard/locations/[id]/overview-client.tsx
"use client";

import { useState, useCallback, useTransition } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { getDailyBriefAction } from "@/app/actions/overview";

interface OverviewClientProps {
  initialData: DailyBriefData;
  locationId: string;
}

export function OverviewClient({ initialData, locationId }: OverviewClientProps) {
  const t = useTranslations("daily_brief");
  const [data, setData] = useState(initialData);
  const [isPending, startTransition] = useTransition();

  const handleRefresh = useCallback(() => {
    startTransition(async () => {
      const result = await getDailyBriefAction({ locationId });
      if (result.success && result.data) {
        setData(result.data);
        toast.success(t("refreshed"));
      } else {
        toast.error(result.error ?? t("refresh_failed"));
      }
    });
  }, [locationId, t]);

  return (
    <div className="space-y-6">
      <header className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">{t("title")}</h1>
        <Button onClick={handleRefresh} disabled={isPending}>
          {isPending ? <Spinner /> : t("refresh")}
        </Button>
      </header>

      <StatsOverview stats={data.stats} />
      <ActionItems
        drafts={data.pendingDrafts}
        onRefresh={handleRefresh}
      />
      <SuggestedPosts posts={data.suggestedPosts} />
    </div>
  );
}
```

### Reusable Component with Variants

```typescript
// components/ui/status-badge.tsx
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium",
  {
    variants: {
      status: {
        pending: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400",
        approved: "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400",
        rejected: "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400",
      },
    },
    defaultVariants: {
      status: "pending",
    },
  }
);

interface StatusBadgeProps extends VariantProps<typeof badgeVariants> {
  children: React.ReactNode;
  className?: string;
}

export function StatusBadge({ status, children, className }: StatusBadgeProps) {
  return (
    <span className={cn(badgeVariants({ status }), className)}>
      {children}
    </span>
  );
}
```

---

## 4. Form Patterns

### React Hook Form + Zod + Server Action

```typescript
// components/reviews/reply-form.tsx
"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { updateReplyAction } from "@/app/actions/reviews";

const replySchema = z.object({
  reply: z.string()
    .min(10, "Reply must be at least 10 characters")
    .max(5000, "Reply must be less than 5000 characters"),
});

type ReplyFormData = z.infer<typeof replySchema>;

interface ReplyFormProps {
  reviewId: string;
  initialReply?: string;
  onSuccess?: () => void;
}

export function ReplyForm({ reviewId, initialReply, onSuccess }: ReplyFormProps) {
  const t = useTranslations("reviews");

  const form = useForm<ReplyFormData>({
    resolver: zodResolver(replySchema),
    defaultValues: {
      reply: initialReply ?? "",
    },
  });

  const onSubmit = async (data: ReplyFormData) => {
    const result = await updateReplyAction({
      reviewId,
      reply: data.reply,
    });

    if (result.success) {
      toast.success(t("reply_saved"));
      onSuccess?.();
    } else if (result.fieldErrors) {
      // Set field-level errors
      Object.entries(result.fieldErrors).forEach(([field, errors]) => {
        form.setError(field as keyof ReplyFormData, {
          message: errors[0],
        });
      });
    } else {
      toast.error(result.error ?? t("save_failed"));
    }
  };

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
      <div>
        <Label htmlFor="reply">{t("your_reply")}</Label>
        <Textarea
          id="reply"
          {...form.register("reply")}
          placeholder={t("reply_placeholder")}
          className={cn(form.formState.errors.reply && "border-red-500")}
        />
        {form.formState.errors.reply && (
          <p className="mt-1 text-sm text-red-500">
            {form.formState.errors.reply.message}
          </p>
        )}
      </div>

      <Button
        type="submit"
        disabled={form.formState.isSubmitting}
      >
        {form.formState.isSubmitting ? <Spinner /> : t("save_reply")}
      </Button>
    </form>
  );
}
```

---

## 5. Optimistic UI Pattern

### Full Example with Rollback

```typescript
// components/dashboard/action-items.tsx
"use client";

import { useState, useCallback, useTransition } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { approveReviewAction } from "@/app/actions/reviews";

interface ActionItemsProps {
  drafts: ReviewDraft[];
  onRefresh?: () => void;
}

export function ActionItems({ drafts, onRefresh }: ActionItemsProps) {
  const t = useTranslations("daily_brief");
  const [isPending, startTransition] = useTransition();

  // Track optimistically approved IDs
  const [optimisticIds, setOptimisticIds] = useState<Set<string>>(new Set());
  // Track IDs currently being processed
  const [processingIds, setProcessingIds] = useState<Set<string>>(new Set());

  const handleApprove = useCallback(async (draftId: string) => {
    // Prevent double-clicks
    if (processingIds.has(draftId) || optimisticIds.has(draftId)) return;

    // 1. Mark as processing
    setProcessingIds(prev => new Set([...prev, draftId]));

    // 2. Optimistic update (instant UI feedback)
    setOptimisticIds(prev => new Set([...prev, draftId]));

    startTransition(async () => {
      try {
        const result = await approveReviewAction({ draftId });

        if (!result.success) {
          // 3a. Rollback on error
          setOptimisticIds(prev => {
            const next = new Set(prev);
            next.delete(draftId);
            return next;
          });

          // Handle specific error codes
          if (result.code === "PLAN_REQUIRED") {
            toast.error(t("upgrade_required"), {
              action: {
                label: t("upgrade"),
                onClick: () => router.push("/pricing"),
              },
            });
          } else {
            toast.error(result.error ?? t("approve_failed"));
          }
        } else {
          // 3b. Success
          toast.success(t("approved"));
          onRefresh?.();
        }
      } catch (error) {
        // 3c. Network error - rollback
        setOptimisticIds(prev => {
          const next = new Set(prev);
          next.delete(draftId);
          return next;
        });
        toast.error(t("network_error"));
      } finally {
        // 4. Clear processing state
        setProcessingIds(prev => {
          const next = new Set(prev);
          next.delete(draftId);
          return next;
        });
      }
    });
  }, [processingIds, optimisticIds, onRefresh, t]);

  // Filter out optimistically approved items
  const visibleDrafts = drafts.filter(d => !optimisticIds.has(d.id));

  return (
    <div className="space-y-4">
      {visibleDrafts.map(draft => (
        <DraftCard
          key={draft.id}
          draft={draft}
          onApprove={() => handleApprove(draft.id)}
          isProcessing={processingIds.has(draft.id)}
        />
      ))}
    </div>
  );
}
```

---

## 6. Inngest Job Pattern

### Fan-Out Job

```typescript
// lib/inngest/functions/sync-all.ts
import { inngest } from "../client";
import { db } from "@/lib/db";
import { googleAccounts } from "@/lib/db/schema";
import { eq } from "drizzle-orm";

export const syncAllUsers = inngest.createFunction(
  {
    id: "sync-all-users",
    retries: 3,
  },
  { cron: "0 */6 * * *" }, // Every 6 hours
  async ({ step }) => {
    // 1. Get all active accounts
    const accounts = await step.run("fetch-accounts", async () => {
      return await db.query.googleAccounts.findMany({
        where: eq(googleAccounts.connectionStatus, "connected"),
      });
    });

    // 2. Fan out to per-account jobs
    await step.run("fan-out", async () => {
      const events = accounts.map((account) => ({
        name: "sync/account" as const,
        data: { accountId: account.id },
      }));

      await inngest.send(events);
    });

    return { accountsTriggered: accounts.length };
  },
);
```

### Job with Concurrency Control

```typescript
// lib/inngest/functions/sync-location.ts
export const syncLocationReviews = inngest.createFunction(
  {
    id: "sync-location-reviews",
    concurrency: {
      limit: 2,
      key: "event.data.accountId", // Max 2 per account
    },
    retries: 3,
    throttle: {
      limit: 10,
      period: "1m", // Google API rate limit
    },
  },
  { event: "sync/location.reviews" },
  async ({ event, step }) => {
    const { locationId, accountId } = event.data;

    // Step 1: Fetch from Google
    const googleReviews = await step.run("fetch-google", async () => {
      const account = await getAccountWithTokens(accountId);
      return await fetchGoogleReviews(locationId, account);
    });

    // Step 2: Upsert to database
    const saved = await step.run("save-reviews", async () => {
      return await upsertReviews(locationId, googleReviews);
    });

    // Step 3: Generate AI drafts for new reviews
    const newReviews = saved.filter((r) => r.isNew && !r.reply);

    if (newReviews.length > 0) {
      await step.run("trigger-ai", async () => {
        const events = newReviews.map((review) => ({
          name: "ai/generate.reply" as const,
          data: { reviewId: review.id, locationId },
        }));
        await inngest.send(events);
      });
    }

    return {
      fetched: googleReviews.length,
      saved: saved.length,
      aiTriggered: newReviews.length,
    };
  },
);
```

---

## 7. Billing Gate Pattern

### In Server Action

```typescript
// app/actions/ai-features.ts
import { createSafeAction } from "@/lib/safe-action";
import { requirePlan, checkFeatureAccess } from "@/lib/billing-gate";

// Pattern 1: Throw on missing plan (blocks action)
export const generatePostAction = createSafeAction(
  schema,
  async (input, ctx) => {
    await requirePlan(ctx.user.id, "starter", "post_generation");
    // ... rest of action
  },
);

// Pattern 2: Check and return error (soft block)
export const tryFeatureAction = createSafeAction(schema, async (input, ctx) => {
  const canUse = await checkFeatureAccess(ctx.user.id, "advanced_analytics");

  if (!canUse) {
    return {
      success: false,
      code: "PLAN_REQUIRED",
      requiredPlan: "pro",
      error: "This feature requires Pro plan",
    };
  }

  // ... rest of action
});
```

### In Client Component

```typescript
// components/features/ai-reply-button.tsx
"use client";

import { useUserPlan } from "@/hooks/use-user-plan";

export function AIReplyButton({ reviewId }: Props) {
  const { plan, canUseFeature } = useUserPlan();

  const canUseAI = canUseFeature("ai_replies");

  if (!canUseAI) {
    return (
      <UpgradePrompt
        feature="ai_replies"
        requiredPlan="starter"
        currentPlan={plan}
      />
    );
  }

  return (
    <Button onClick={() => generateReply(reviewId)}>
      Generate AI Reply
    </Button>
  );
}
```

---

## 8. Error Handling Pattern

### Action Error Handling

```typescript
// lib/safe-action.ts
function handleServerError<T>(
  error: unknown,
  requestId: string,
): ActionState<T> {
  // Log for debugging
  console.error(`[${requestId}]`, error);

  // FeatureNotAvailableError (billing)
  if (error instanceof FeatureNotAvailableError) {
    return {
      success: false,
      error: error.message,
      code: error.code,
      requiredPlan: error.requiredPlan,
      requestId,
    };
  }

  // Known error
  if (error instanceof Error) {
    return {
      success: false,
      error: error.message,
      requestId,
    };
  }

  // Unknown error
  return {
    success: false,
    error: "An unexpected error occurred",
    requestId,
  };
}
```

### Client Error Handling

```typescript
// components/error-handler.tsx
const handleActionResult = <T>(result: ActionState<T>) => {
  if (result.success) {
    return result.data;
  }

  // Handle by error code
  switch (result.code) {
    case "PLAN_REQUIRED":
      showUpgradeModal(result.requiredPlan);
      break;
    case "UNAUTHORIZED":
      router.push("/login");
      break;
    case "RATE_LIMITED":
      toast.error(t("too_many_requests"));
      break;
    default:
      toast.error(result.error ?? t("unknown_error"));
  }

  return null;
};
```

---

## 9. Translation Pattern

### Server Component

```typescript
// app/(dashboard)/dashboard/page.tsx
import { getTranslations } from "next-intl/server";

export default async function DashboardPage() {
  const t = await getTranslations("dashboard");

  return (
    <div>
      <h1>{t("title")}</h1>
      <p>{t("description")}</p>
    </div>
  );
}
```

### Client Component

```typescript
// components/reviews/review-card.tsx
"use client";

import { useTranslations } from "next-intl";

export function ReviewCard({ review }: Props) {
  const t = useTranslations("reviews");

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t("review_from", { name: review.author })}</CardTitle>
      </CardHeader>
      <CardContent>
        <p>{review.text}</p>
        <StatusBadge status={review.status}>
          {t(`status.${review.status}`)}
        </StatusBadge>
      </CardContent>
    </Card>
  );
}
```

### Translation File Structure

```json
// messages/en.json
{
  "dashboard": {
    "title": "Dashboard",
    "description": "Welcome to your dashboard"
  },
  "reviews": {
    "review_from": "Review from {name}",
    "status": {
      "pending": "Pending",
      "approved": "Approved",
      "rejected": "Rejected"
    }
  }
}
```

---

## 10. Testing Patterns

### Unit Test (Action)

```typescript
// app/actions/__tests__/reviews.test.ts
import { describe, it, expect, vi } from "vitest";
import { approveReviewAction } from "../reviews";

describe("approveReviewAction", () => {
  it("should approve review when user owns it", async () => {
    // Arrange
    const mockUser = { id: "user-123" };
    const mockReview = { id: "review-123", locationId: "loc-123" };

    vi.mocked(getAuthUser).mockResolvedValue(mockUser);
    vi.mocked(verifyOwnership).mockResolvedValue(true);
    vi.mocked(db.update).mockResolvedValue([
      { ...mockReview, status: "approved" },
    ]);

    // Act
    const result = await approveReviewAction({ reviewId: mockReview.id });

    // Assert
    expect(result.success).toBe(true);
    expect(result.data?.status).toBe("approved");
  });

  it("should reject when user doesn't own review", async () => {
    vi.mocked(verifyOwnership).mockResolvedValue(false);

    const result = await approveReviewAction({ reviewId: "review-123" });

    expect(result.success).toBe(false);
    expect(result.error).toContain("Unauthorized");
  });
});
```

### Integration Test

```typescript
// tests/integration/reviews.test.ts
import { describe, it, expect, beforeEach } from "vitest";
import { db } from "@/lib/db";
import { approveReviewAction } from "@/app/actions/reviews";

describe("Reviews Integration", () => {
  beforeEach(async () => {
    await seedTestData();
  });

  it("should update review status in database", async () => {
    const result = await approveReviewAction({
      reviewId: testReview.id,
    });

    expect(result.success).toBe(true);

    // Verify in database
    const updated = await db.query.reviews.findFirst({
      where: eq(reviews.id, testReview.id),
    });

    expect(updated?.status).toBe("approved");
    expect(updated?.approvedAt).toBeDefined();
  });
});
```

### E2E Test

```typescript
// tests/e2e/reviews.spec.ts
import { test, expect } from "@playwright/test";

test.describe("Reviews", () => {
  test("should approve review from dashboard", async ({ page }) => {
    // Login
    await page.goto("/login");
    await page.fill("[data-testid=email]", "test@example.com");
    await page.click("[data-testid=login-button]");

    // Navigate to reviews
    await page.goto("/dashboard/locations/test-loc/reviews");

    // Find and approve first pending review
    const reviewCard = page.locator("[data-testid=review-card]").first();
    await reviewCard.locator("[data-testid=approve-button]").click();

    // Verify success toast
    await expect(page.locator("[data-testid=toast]")).toContainText(
      "Review approved",
    );

    // Verify status changed
    await expect(
      reviewCard.locator("[data-testid=status-badge]"),
    ).toContainText("Approved");
  });
});
```

---

_These patterns are used throughout NNH AI Studio. When in doubt, follow these examples._
