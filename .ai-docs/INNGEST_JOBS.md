# Inngest Background Jobs Reference

> **Location:** `lib/inngest/functions/`
> **Total:** 14 functions
> _Last updated: March 2026_

---

## Overview

Inngest handles all background processing:
- Sync jobs (Google data)
- AI processing (analysis, generation)
- Notifications and reports
- Scheduled tasks (CRON)

---

## Quick Reference

| Function | Trigger | Purpose | Concurrency |
|----------|---------|---------|-------------|
| `cron-scheduler` | CRON (daily) | Orchestrate daily jobs | 1 |
| `sync-orchestrator` | Event | Coordinate full sync | 1 |
| `sync-locations` | Event | Sync location list | 2/account |
| `sync-reviews` | Event | Sync reviews from Google | 2/location |
| `sync-posts` | Event | Sync posts from Google | 2/location |
| `sync-media` | Event | Sync media from Google | 2/location |
| `sync-location-dna` | Event | Sync Business DNA | 1/location |
| `sync-location-kb` | Event | Sync Knowledge Base | 1/location |
| `handle-new-review` | Event | Process new review | 5 |
| `review-analyzer` | Event | Analyze review patterns | 3 |
| `batch-reply` | Event | Generate batch replies | 2 |
| `generate-daily-brief` | Event | Generate daily briefing | 3 |
| `post-publisher` | Event | Publish posts to Google | 5 |
| `memory-processor` | Event | Process business memory | 3 |

---

## Sync Jobs

### cron-scheduler

Daily CRON job to trigger sync for all accounts.

```typescript
// lib/inngest/functions/cron-scheduler.ts
export const cronScheduler = inngest.createFunction(
  { id: "cron-scheduler" },
  { cron: "0 2 * * *" }, // 2 AM daily
  async ({ step }) => {
    const accounts = await step.run("get-accounts", async () => {
      return await db.query.googleAccounts.findMany({
        where: eq(googleAccounts.connectionStatus, "connected"),
      });
    });

    // Fan out to sync-orchestrator for each account
    await step.sendEvent("fan-out", accounts.map(acc => ({
      name: "sync/orchestrator",
      data: { accountId: acc.id },
    })));
  }
);
```

### sync-orchestrator

Coordinates full sync for one account.

```typescript
// Trigger
{ name: "sync/orchestrator", data: { accountId } }

// Flow
1. Refresh OAuth tokens
2. Fetch location list
3. Fan out to sync-locations
4. Wait for all locations
5. Update account.lastSyncedAt
```

### sync-locations

Sync location metadata from Google.

```typescript
// Trigger
{ name: "sync/locations", data: { accountId } }

// Actions
1. Fetch locations from Google API
2. Upsert location records
3. Fan out to sync-reviews, sync-posts, sync-media
```

### sync-reviews

Sync reviews for a location.

```typescript
// Trigger
{ name: "sync/reviews", data: { locationId, accountId } }

// Concurrency
{ limit: 2, key: "event.data.accountId" }

// Actions
1. Fetch reviews from Google API
2. Upsert review records
3. Generate embeddings for new reviews
4. Trigger review-analyzer for new reviews
5. Update location.lastSyncedAt
```

### sync-posts

Sync posts for a location.

```typescript
// Trigger
{ name: "sync/posts", data: { locationId, accountId } }

// Actions
1. Fetch posts from Google API
2. Upsert post records
3. Download media to Supabase storage
```

### sync-media

Sync media for a location.

```typescript
// Trigger
{ name: "sync/media", data: { locationId, accountId } }

// Actions
1. Fetch media list from Google API
2. Upsert media records
3. Download to Supabase storage (backup)
```

### sync-location-dna

Sync Business DNA configuration.

```typescript
// Trigger
{ name: "sync/location-dna", data: { locationId } }

// Actions
1. Generate DNA from business info if missing
2. Version DNA changes
3. Update dnaPerformanceMetrics
```

### sync-location-kb

Sync Knowledge Base entries.

```typescript
// Trigger
{ name: "sync/location-kb", data: { locationId } }

// Actions
1. Generate KB from business info
2. Create embeddings for KB entries
3. Update knowledgeBase table
```

---

## AI Processing Jobs

### handle-new-review

Process newly synced review.

```typescript
// Trigger
{ name: "reviews/new", data: { reviewId, locationId } }

// Concurrency
{ limit: 5 }

// Actions
1. Generate embedding
2. Analyze sentiment
3. Detect patterns
4. Check auto-reply rules
5. Generate draft if auto-reply enabled
6. Send notification if needed
```

### review-analyzer

Analyze review patterns for a location.

```typescript
// Trigger
{ name: "reviews/analyze", data: { locationId } }

// Actions
1. Fetch recent reviews
2. Detect patterns (complaints, praise)
3. Update reviewPatterns table
4. Generate improvement suggestions
```

### batch-reply

Generate replies for multiple reviews.

```typescript
// Trigger
{ name: "reviews/batch-reply", data: { locationId, reviewIds } }

// Concurrency
{ limit: 2, key: "event.data.locationId" }

// Actions
1. Load Business DNA
2. Load review context
3. Generate replies in parallel (batched)
4. Create reviewDrafts records
5. Notify user
```

### generate-daily-brief

Generate daily briefing for a location.

```typescript
// Trigger
{ name: "brief/generate", data: { locationId } }

// Actions
1. Aggregate 24h stats
2. Identify notable changes
3. Generate narrative with AI
4. Save to briefingHistory
5. Set 8-hour cooldown
```

### memory-processor

Process and consolidate business memory.

```typescript
// Trigger
{ name: "memory/process", data: { locationId } }

// Actions
1. Analyze learned patterns
2. Consolidate similar memories
3. Update confidence scores
4. Clean up old low-confidence entries
```

---

## Publishing Jobs

### post-publisher

Publish posts to Google Business Profile.

```typescript
// Trigger
{ name: "posts/publish", data: { postId } }

// Concurrency
{ limit: 5 }

// Retry
{ attempts: 3, backoff: "exponential" }

// Actions
1. Load post content
2. Upload media if present
3. Create post via Google API
4. Update post.googlePostId
5. Update post.postState = "LIVE"
```

---

## Event Flow Diagram

```
┌──────────────────┐
│  CRON (2 AM)     │
└────────┬─────────┘
         │
         ▼
┌──────────────────┐
│ cron-scheduler   │
└────────┬─────────┘
         │ (for each account)
         ▼
┌──────────────────┐
│ sync-orchestrator│
└────────┬─────────┘
         │
         ├─────────────────────────────────┐
         ▼                                 ▼
┌──────────────────┐              ┌──────────────────┐
│ sync-locations   │              │ sync-location-dna│
└────────┬─────────┘              └──────────────────┘
         │
         ├──────────────┬──────────────┐
         ▼              ▼              ▼
┌─────────────┐  ┌─────────────┐  ┌─────────────┐
│sync-reviews │  │ sync-posts  │  │ sync-media  │
└──────┬──────┘  └─────────────┘  └─────────────┘
       │
       │ (for new reviews)
       ▼
┌──────────────────┐
│ handle-new-review│
└────────┬─────────┘
         │
         ├─────────────────────────┐
         ▼                         ▼
┌──────────────────┐      ┌──────────────────┐
│ review-analyzer  │      │ (auto-reply)     │
└──────────────────┘      │ batch-reply      │
                          └──────────────────┘
```

---

## Concurrency Control

```typescript
// Per-account limit (prevents API rate limits)
{
  concurrency: {
    limit: 2,
    key: "event.data.accountId"
  }
}

// Per-location limit
{
  concurrency: {
    limit: 1,
    key: "event.data.locationId"
  }
}

// Global limit
{
  concurrency: { limit: 5 }
}
```

---

## Retry Strategy

```typescript
// Standard retry
{
  retries: 3
}

// Exponential backoff
{
  retries: 3,
  backoff: {
    type: "exponential",
    minDelay: 1000,  // 1s
    maxDelay: 60000, // 1m
  }
}

// No retry (idempotent operations)
{
  retries: 0
}
```

---

## Step Functions

```typescript
// Cached step (won't re-run on retry)
const data = await step.run("fetch-data", async () => {
  return await fetchFromAPI();
});

// Sleep step
await step.sleep("wait-for-rate-limit", "1m");

// Send events step
await step.sendEvent("fan-out", [
  { name: "event1", data: {} },
  { name: "event2", data: {} },
]);

// Wait for event step
const result = await step.waitForEvent("wait-approval", {
  event: "approval/received",
  timeout: "24h",
  match: "data.requestId",
});
```

---

## Triggering Jobs

### From Server Actions

```typescript
// Using ctx.helpers
await ctx.helpers.triggerEvent("sync/reviews", {
  locationId,
  accountId,
});

// Direct
import { inngest } from "@/lib/inngest";
await inngest.send({
  name: "reviews/batch-reply",
  data: { locationId, reviewIds },
});
```

### From Other Jobs

```typescript
// Fan out pattern
await step.sendEvent("fan-out", items.map(item => ({
  name: "process/item",
  data: { itemId: item.id },
})));
```

---

## Monitoring

```bash
# Local development
pnpm inngest  # Opens Inngest Dev Server

# Production
# View at https://app.inngest.com
```

---

_See [ARCHITECTURE.md](./ARCHITECTURE.md) for system design._
