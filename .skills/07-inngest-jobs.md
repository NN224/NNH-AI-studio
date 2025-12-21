# ⚡ Inngest Background Jobs

## 🎯 **Setup Inngest**

### **1. Install & Configure**

```bash
# Already in package.json ✅
pnpm add inngest
```

### **Create: `lib/inngest/client.ts`**

```typescript
import { Inngest } from 'inngest';

export const inngest = new Inngest({
  id: 'nnh-ai-studio',
  name: 'NNH AI Studio',
});
```

### **Create: `app/api/inngest/route.ts`**

```typescript
import { serve } from 'inngest/next';
import { inngest } from '@/lib/inngest/client';
import { syncReviewsJob } from '@/lib/inngest/jobs/sync-reviews';

export const { GET, POST, PUT } = serve({
  client: inngest,
  functions: [
    syncReviewsJob,
    // Add more jobs here
  ],
});
```

---

## 🔄 **Job: Sync GMB Reviews**

### **Create: `lib/inngest/jobs/sync-reviews.ts`**

```typescript
import { inngest } from '../client';
import { db } from '@/lib/db';
import { gmbAccounts, gmbLocations, gmbReviews } from '@/lib/db/schema';
import { eq } from 'drizzle-orm';

export const syncReviewsJob = inngest.createFunction(
  {
    id: 'sync-gmb-reviews',
    name: 'Sync GMB Reviews',
  },
  { event: 'gmb/sync.reviews' },
  async ({ event, step }) => {
    const { locationId } = event.data;

    // Step 1: Get location & account
    const location = await step.run('get-location', async () => {
      const [loc] = await db
        .select()
        .from(gmbLocations)
        .where(eq(gmbLocations.id, locationId));
      return loc;
    });

    if (!location) {
      throw new Error('Location not found');
    }

    const account = await step.run('get-account', async () => {
      const [acc] = await db
        .select()
        .from(gmbAccounts)
        .where(eq(gmbAccounts.id, location.accountId));
      return acc;
    });

    // Step 2: Fetch from GMB API
    const reviews = await step.run('fetch-reviews', async () => {
      const response = await fetch(
        `https://mybusiness.googleapis.com/v4/${location.locationId}/reviews`,
        {
          headers: {
            Authorization: `Bearer ${account.accessToken}`,
          },
        }
      );
      
      const data = await response.json();
      return data.reviews || [];
    });

    // Step 3: Save to database
    await step.run('save-reviews', async () => {
      for (const review of reviews) {
        await db
          .insert(gmbReviews)
          .values({
            locationId: location.id,
            reviewId: review.reviewId,
            reviewerName: review.reviewer.displayName,
            rating: review.starRating === 'FIVE' ? 5 : 
                    review.starRating === 'FOUR' ? 4 :
                    review.starRating === 'THREE' ? 3 :
                    review.starRating === 'TWO' ? 2 : 1,
            comment: review.comment || null,
            reviewTime: new Date(review.createTime),
          })
          .onConflictDoUpdate({
            target: gmbReviews.reviewId,
            set: {
              comment: review.comment || null,
              updatedAt: new Date(),
            },
          });
      }
    });

    return { synced: reviews.length };
  }
);
```

---

## 🚀 **Trigger Job from API**

```typescript
// app/api/gmb/sync/route.ts
import { inngest } from '@/lib/inngest/client';

export async function POST(request: Request) {
  const { locationId } = await request.json();

  // Trigger job
  await inngest.send({
    name: 'gmb/sync.reviews',
    data: { locationId },
  });

  return Response.json({ success: true });
}
```

---

## ⏰ **Scheduled Jobs (Cron)**

```typescript
export const dailySyncJob = inngest.createFunction(
  {
    id: 'daily-sync-all',
    name: 'Daily Sync All Locations',
  },
  { cron: '0 2 * * *' }, // Every day at 2 AM
  async ({ step }) => {
    const locations = await step.run('get-locations', async () => {
      return await db
        .select()
        .from(gmbLocations)
        .where(eq(gmbLocations.isActive, 'true'));
    });

    for (const location of locations) {
      await inngest.send({
        name: 'gmb/sync.reviews',
        data: { locationId: location.id },
      });
    }
  }
);
```

---

## ✅ **Checklist**

```
□ Inngest client created
□ API route setup (/api/inngest)
□ At least one job created
□ Job tested via API trigger
□ Environment variables:
  □ INNGEST_EVENT_KEY
  □ INNGEST_SIGNING_KEY
```

## 🎯 **Next:** `08-ai-langchain.md`
