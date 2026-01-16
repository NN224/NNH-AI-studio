# Server Actions Reference

> **All mutations go through Server Actions** in `app/actions/`.

---

## Quick Reference

| File               | Purpose           | Key Actions                                                      |
| ------------------ | ----------------- | ---------------------------------------------------------------- |
| `reviews.ts`       | Review management | `approveReviewAction`, `rejectReviewAction`, `updateReplyAction` |
| `overview.ts`      | Dashboard data    | `getDailyBriefAction`, `refreshStatsAction`                      |
| `ai-reply.ts`      | AI generation     | `generateReplyAction`, `regenerateReplyAction`                   |
| `ai-learning.ts`   | AI improvement    | `learnFromEditAction`, `getAILearningStatsAction`                |
| `posts.ts`         | Post management   | `approvePostAction`, `schedulePostAction`                        |
| `locations.ts`     | Location settings | `updateLocationSettingsAction`                                   |
| `sync-enhanced.ts` | Manual sync       | `triggerSyncAction`                                              |
| `subscription.ts`  | Billing           | `createCheckoutAction`, `cancelSubscriptionAction`               |
| `auth.ts`          | Authentication    | `signOutAction`                                                  |

---

## Action Factory

All actions use `createSafeAction` from `lib/safe-action.ts`:

```typescript
import { createSafeAction } from "@/lib/safe-action";

export const myAction = createSafeAction(
  zodSchema, // Input validation
  async (input, ctx) => {
    // ctx provides:
    // - ctx.user: Authenticated user
    // - ctx.db: Database client
    // - ctx.supabase: Supabase client
    // - ctx.requestId: Unique ID for debugging
    // - ctx.helpers: Utility functions

    return result;
  },
);
```

### Context Helpers

```typescript
ctx.helpers.verifyAccountOwnership(accountId); // Check if user owns account
ctx.helpers.verifyLocationOwnership(locationId); // Check if user owns location
ctx.helpers.verifyReviewOwnership(reviewId); // Check if user owns review
ctx.helpers.getUserGoogleAccount(); // Get linked Google account
ctx.helpers.getFullGoogleAccount(); // Get account with tokens
ctx.helpers.triggerEvent(name, data); // Fire Inngest event
```

### Return Type

All actions return `ActionState<T>`:

```typescript
type ActionState<T> = {
  success: boolean;
  data?: T;
  error?: string;
  fieldErrors?: Record<string, string[]>; // Zod field errors
  requestId?: string; // For debugging
  code?: string; // Error code
  requiredPlan?: string; // For billing errors
};
```

---

## Reviews Actions

### approveReviewAction

Approves a pending review draft.

```typescript
// app/actions/reviews.ts
import { z } from "zod";
import { createSafeAction } from "@/lib/safe-action";
import { reviewDrafts } from "@/lib/db/schema";

const approveSchema = z.object({
  draftId: z.string().uuid(),
});

export const approveReviewAction = createSafeAction(
  approveSchema,
  async (input, ctx) => {
    // Verify ownership
    const draft = await ctx.db.query.reviewDrafts.findFirst({
      where: eq(reviewDrafts.id, input.draftId),
    });

    if (!draft) throw new Error("Draft not found");

    const isOwner = await ctx.helpers.verifyLocationOwnership(draft.locationId);
    if (!isOwner) throw new Error("Unauthorized");

    // Update status
    const [updated] = await ctx.db
      .update(reviewDrafts)
      .set({
        status: "approved",
        approvedAt: new Date(),
        approvedBy: ctx.user.id,
      })
      .where(eq(reviewDrafts.id, input.draftId))
      .returning();

    // Trigger posting to Google (background)
    await ctx.helpers.triggerEvent("reviews/post.reply", {
      draftId: updated.id,
      reviewId: updated.reviewId,
    });

    return updated;
  },
);
```

**Usage:**

```typescript
const result = await approveReviewAction({ draftId: "..." });

if (result.success) {
  toast.success("Review approved");
} else {
  toast.error(result.error);
}
```

---

### rejectReviewAction

Rejects a pending review draft.

```typescript
const rejectSchema = z.object({
  draftId: z.string().uuid(),
  reason: z.string().optional(),
});

export const rejectReviewAction = createSafeAction(
  rejectSchema,
  async (input, ctx) => {
    const isOwner = await verifyDraftOwnership(input.draftId, ctx);
    if (!isOwner) throw new Error("Unauthorized");

    const [updated] = await ctx.db
      .update(reviewDrafts)
      .set({
        status: "rejected",
        rejectionReason: input.reason,
      })
      .where(eq(reviewDrafts.id, input.draftId))
      .returning();

    return updated;
  },
);
```

---

### updateReplyAction

Updates the reply text (manual edit).

```typescript
const updateReplySchema = z.object({
  draftId: z.string().uuid(),
  reply: z.string().min(10).max(5000),
});

export const updateReplyAction = createSafeAction(
  updateReplySchema,
  async (input, ctx) => {
    const draft = await getDraftWithOwnership(input.draftId, ctx);

    const [updated] = await ctx.db
      .update(reviewDrafts)
      .set({
        draftReply: input.reply,
        originalDraft: draft.draftReply, // Save original
        editedAt: new Date(),
        status: "edited",
      })
      .where(eq(reviewDrafts.id, input.draftId))
      .returning();

    // Learn from the edit
    await ctx.helpers.triggerEvent("ai/learn.from_edit", {
      draftId: updated.id,
      originalText: draft.draftReply,
      editedText: input.reply,
    });

    return updated;
  },
);
```

---

## AI Actions

### generateReplyAction

Generates an AI reply for a review.

```typescript
// app/actions/ai-reply.ts
import { requirePlan } from "@/lib/billing-gate";
import { generateAIReply } from "@/lib/ai/gemini";

const generateSchema = z.object({
  reviewId: z.string().uuid(),
  locationId: z.string().uuid(),
});

export const generateReplyAction = createSafeAction(
  generateSchema,
  async (input, ctx) => {
    // 1. Check plan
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

    if (!review) throw new Error("Review not found");

    // 4. Generate reply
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

---

### learnFromEditAction

Records user edits to improve AI.

```typescript
// app/actions/ai-learning.ts
const learnSchema = z.object({
  draftId: z.string().uuid(),
  originalText: z.string(),
  editedText: z.string(),
  feedbackType: z.enum(["tone", "content", "length", "style"]).optional(),
});

export const learnFromEditAction = createSafeAction(
  learnSchema,
  async (input, ctx) => {
    await requirePlan(ctx.user.id, "pro", "ai_learning");

    // Save learning data
    await ctx.db.insert(aiLearningHistory).values({
      userId: ctx.user.id,
      draftId: input.draftId,
      originalText: input.originalText,
      editedText: input.editedText,
      feedbackType: input.feedbackType,
    });

    return { recorded: true };
  },
);
```

---

## Overview Actions

### getDailyBriefAction

Fetches or generates daily briefing.

```typescript
// app/actions/overview.ts
const briefSchema = z.object({
  locationId: z.string().uuid(),
  forceRefresh: z.boolean().optional(),
});

export const getDailyBriefAction = createSafeAction(
  briefSchema,
  async (input, ctx) => {
    const isOwner = await ctx.helpers.verifyLocationOwnership(input.locationId);
    if (!isOwner) throw new Error("Unauthorized");

    // Check cache first
    if (!input.forceRefresh) {
      const cached = await getCachedBriefing(input.locationId);
      if (cached && !isExpired(cached)) {
        return cached;
      }
    }

    // Generate new briefing
    const [stats, drafts, posts] = await Promise.all([
      getStats24h(input.locationId),
      getPendingDrafts(input.locationId),
      getSuggestedPosts(input.locationId),
    ]);

    const briefing = {
      stats,
      pendingDrafts: drafts,
      suggestedPosts: posts,
      generatedAt: new Date(),
    };

    // Cache for 8 hours
    await cacheBriefing(input.locationId, briefing);

    return briefing;
  },
);
```

---

## Sync Actions

### triggerSyncAction

Manually triggers a location sync.

```typescript
// app/actions/sync-enhanced.ts
const syncSchema = z.object({
  locationId: z.string().uuid(),
});

export const triggerSyncAction = createSafeAction(
  syncSchema,
  async (input, ctx) => {
    const isOwner = await ctx.helpers.verifyLocationOwnership(input.locationId);
    if (!isOwner) throw new Error("Unauthorized");

    // Get account for the location
    const location = await ctx.db.query.locations.findFirst({
      where: eq(locations.id, input.locationId),
      columns: { accountId: true },
    });

    if (!location?.accountId) throw new Error("Location not connected");

    // Trigger background sync
    await ctx.helpers.triggerEvent("sync/location.reviews", {
      locationId: input.locationId,
      accountId: location.accountId,
      triggeredBy: ctx.user.id,
    });

    return { triggered: true };
  },
);
```

---

## Subscription Actions

### createCheckoutAction

Creates Stripe checkout session.

```typescript
// app/actions/subscription.ts
import { stripe } from "@/lib/stripe";

const checkoutSchema = z.object({
  planId: z.enum(["starter", "pro", "agency"]),
  interval: z.enum(["month", "year"]),
});

export const createCheckoutAction = createSafeAction(
  checkoutSchema,
  async (input, ctx) => {
    // Get or create Stripe customer
    const customerId = await getOrCreateStripeCustomer(ctx.user);

    // Get price ID for plan
    const priceId = getPriceId(input.planId, input.interval);

    // Create checkout session
    const session = await stripe.checkout.sessions.create({
      customer: customerId,
      mode: "subscription",
      line_items: [{ price: priceId, quantity: 1 }],
      success_url: `${process.env.NEXT_PUBLIC_APP_URL}/dashboard?upgraded=true`,
      cancel_url: `${process.env.NEXT_PUBLIC_APP_URL}/pricing`,
      metadata: {
        userId: ctx.user.id,
        planId: input.planId,
      },
    });

    return { url: session.url };
  },
);
```

**Usage:**

```typescript
const result = await createCheckoutAction({
  planId: "pro",
  interval: "month",
});

if (result.success && result.data?.url) {
  window.location.href = result.data.url;
}
```

---

### cancelSubscriptionAction

Cancels subscription at period end.

```typescript
const cancelSchema = z.object({
  subscriptionId: z.string(),
});

export const cancelSubscriptionAction = createSafeAction(
  cancelSchema,
  async (input, ctx) => {
    // Verify user owns this subscription
    const subscription = await ctx.db.query.subscriptions.findFirst({
      where: and(
        eq(subscriptions.id, input.subscriptionId),
        eq(subscriptions.profileId, ctx.user.id),
      ),
    });

    if (!subscription) throw new Error("Subscription not found");

    // Cancel in Stripe
    await stripe.subscriptions.update(subscription.stripeSubscriptionId, {
      cancel_at_period_end: true,
    });

    // Update local record
    await ctx.db
      .update(subscriptions)
      .set({ cancelAtPeriodEnd: true })
      .where(eq(subscriptions.id, input.subscriptionId));

    return { canceled: true };
  },
);
```

---

## Location Actions

### updateLocationSettingsAction

Updates auto-reply and notification settings.

```typescript
// app/actions/location-settings.ts
const settingsSchema = z.object({
  locationId: z.string().uuid(),
  settings: z.object({
    autoReply: z.object({
      enabled: z.boolean(),
      rules: z.object({
        fiveStar: z.object({
          action: z.enum(["auto", "manual"]),
          tone: z.string().optional(),
        }),
        // ... other rules
      }),
    }),
    notifications: z.object({
      email: z.boolean(),
      newReview: z.boolean(),
      negativeReview: z.boolean(),
    }),
  }),
});

export const updateLocationSettingsAction = createSafeAction(
  settingsSchema,
  async (input, ctx) => {
    const isOwner = await ctx.helpers.verifyLocationOwnership(input.locationId);
    if (!isOwner) throw new Error("Unauthorized");

    const [updated] = await ctx.db
      .update(locations)
      .set({ settings: input.settings })
      .where(eq(locations.id, input.locationId))
      .returning();

    return updated;
  },
);
```

---

## Error Codes

| Code                 | Description            | Client Action         |
| -------------------- | ---------------------- | --------------------- |
| `UNAUTHORIZED`       | Not logged in          | Redirect to `/login`  |
| `FORBIDDEN`          | No access to resource  | Show error message    |
| `PLAN_REQUIRED`      | Feature needs upgrade  | Show upgrade modal    |
| `VALIDATION_ERROR`   | Invalid input          | Highlight form fields |
| `NOT_FOUND`          | Resource doesn't exist | Show not found        |
| `RATE_LIMITED`       | Too many requests      | Show cooldown timer   |
| `EXTERNAL_API_ERROR` | Google/Stripe failed   | Show retry option     |
| `SYNC_IN_PROGRESS`   | Already syncing        | Show progress         |

---

## Client Usage Patterns

### Basic Action Call

```typescript
const result = await myAction(input);

if (result.success) {
  toast.success("Done!");
  // Use result.data
} else {
  toast.error(result.error);
}
```

### With useTransition

```typescript
const [isPending, startTransition] = useTransition();

const handleClick = () => {
  startTransition(async () => {
    const result = await myAction(input);
    // Handle result
  });
};

<Button onClick={handleClick} disabled={isPending}>
  {isPending ? "Loading..." : "Submit"}
</Button>
```

### With Optimistic Updates

```typescript
const [optimisticState, setOptimisticState] = useState(initialState);

const handleAction = async () => {
  // 1. Optimistic update
  setOptimisticState(newState);

  const result = await myAction(input);

  if (!result.success) {
    // 2. Rollback on error
    setOptimisticState(initialState);
    toast.error(result.error);
  }
};
```

### With Error Code Handling

```typescript
const result = await myAction(input);

if (!result.success) {
  switch (result.code) {
    case "PLAN_REQUIRED":
      showUpgradeModal(result.requiredPlan);
      break;
    case "RATE_LIMITED":
      toast.error("Too many requests. Try again later.");
      break;
    default:
      toast.error(result.error ?? "Something went wrong");
  }
}
```

---

_See [PATTERNS.md](./PATTERNS.md) for complete code examples._
