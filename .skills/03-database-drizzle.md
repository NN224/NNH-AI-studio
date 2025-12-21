# 🗄️ Database Operations with Drizzle ORM

## 🎯 **What You'll Learn**

- CRUD operations with Drizzle
- Relations & joins
- Transactions
- Performance optimization
- Common patterns from the 52-day plan

**Time:** 2 hours | **Difficulty:** Medium | **Impact:** Critical

---

## 📚 **Core Patterns**

### **1. Basic Queries**

```typescript
import { db } from '@/lib/db';
import { profiles, gmbAccounts, gmbLocations } from '@/lib/db/schema';
import { eq, and, gte, lte, desc } from 'drizzle-orm';

// SELECT * FROM profiles WHERE email = ?
const user = await db
  .select()
  .from(profiles)
  .where(eq(profiles.email, 'user@example.com'));

// SELECT * FROM gmb_locations WHERE account_id = ? AND is_active = 'true'
const locations = await db
  .select()
  .from(gmbLocations)
  .where(
    and(
      eq(gmbLocations.accountId, accountId),
      eq(gmbLocations.isActive, 'true')
    )
  );

// With relations
const accountWithLocations = await db.query.gmbAccounts.findFirst({
  where: eq(gmbAccounts.id, accountId),
  with: {
    gmbLocations: true,
  },
});
```

### **2. Insert Operations**

```typescript
// Single insert
const newProfile = await db
  .insert(profiles)
  .values({
    email: 'new@example.com',
    fullName: 'John Doe',
  })
  .returning();

// Bulk insert
const newLocations = await db
  .insert(gmbLocations)
  .values([
    { accountId, locationName: 'Location 1', locationId: 'loc1' },
    { accountId, locationName: 'Location 2', locationId: 'loc2' },
  ])
  .returning();
```

### **3. Update Operations**

```typescript
// Update single record
await db
  .update(gmbAccounts)
  .set({
    accessToken: newToken,
    tokenExpiry: new Date(Date.now() + 3600000),
    updatedAt: new Date(),
  })
  .where(eq(gmbAccounts.id, accountId));

// Conditional update
await db
  .update(gmbLocations)
  .set({ isActive: 'false' })
  .where(and(
    eq(gmbLocations.accountId, accountId),
    eq(gmbLocations.isActive, 'true')
  ));
```

### **4. Delete Operations**

```typescript
// Soft delete (recommended)
await db
  .update(gmbReviews)
  .set({ isHidden: 'true' })
  .where(eq(gmbReviews.id, reviewId));

// Hard delete (use carefully!)
await db
  .delete(gmbReviews)
  .where(eq(gmbReviews.id, reviewId));
```

### **5. Transactions**

```typescript
// CRITICAL: Use for multi-table operations!
await db.transaction(async (tx) => {
  // Create account
  const [account] = await tx
    .insert(gmbAccounts)
    .values({
      profileId,
      accountName: 'My Business',
    })
    .returning();

  // Create locations
  await tx.insert(gmbLocations).values([
    { accountId: account.id, locationName: 'Location 1', locationId: 'loc1' },
  ]);

  // If anything fails, EVERYTHING rolls back!
});
```

---

## 🔥 **Common Patterns from Plan**

### **Pattern 1: Fetch Account with All Relations**

```typescript
// Used in: Dashboard, Analytics
export async function getAccountWithDetails(accountId: string) {
  return await db.query.gmbAccounts.findFirst({
    where: eq(gmbAccounts.id, accountId),
    with: {
      profile: true,
      gmbLocations: {
        with: {
          gmbReviews: {
            orderBy: (reviews, { desc }) => [desc(reviews.reviewTime)],
            limit: 10,
          },
          gmbQuestions: {
            where: (questions, { eq }) => eq(questions.isActive, 'true'),
          },
        },
      },
    },
  });
}
```

### **Pattern 2: Sync Reviews from GMB**

```typescript
// Used in: Inngest jobs
export async function syncReviews(locationId: string, reviews: any[]) {
  await db.transaction(async (tx) => {
    for (const review of reviews) {
      // Upsert (insert or update)
      await tx
        .insert(gmbReviews)
        .values({
          locationId,
          reviewId: review.reviewId,
          reviewerName: review.reviewer.displayName,
          rating: review.starRating,
          comment: review.comment,
          reviewTime: new Date(review.createTime),
        })
        .onConflictDoUpdate({
          target: gmbReviews.reviewId,
          set: {
            reviewReply: review.reviewReply?.comment,
            reviewReplyTime: review.reviewReply?.updateTime
              ? new Date(review.reviewReply.updateTime)
              : null,
            updatedAt: new Date(),
          },
        });
    }
  });
}
```

### **Pattern 3: Get Analytics**

```typescript
// Used in: Analytics dashboard
export async function getLocationAnalytics(locationId: string) {
  const [stats] = await db
    .select({
      totalReviews: count(gmbReviews.id),
      averageRating: avg(gmbReviews.rating),
      repliedCount: count(
        sql`CASE WHEN ${gmbReviews.reviewReply} IS NOT NULL THEN 1 END`
      ),
      lastReviewDate: max(gmbReviews.reviewTime),
    })
    .from(gmbReviews)
    .where(eq(gmbReviews.locationId, locationId));

  return stats;
}
```

---

## ✅ **Validation Checklist**

```
□ All queries use proper where clauses
□ Indexes used (check with EXPLAIN)
□ Transactions for multi-table ops
□ Error handling on all queries
□ Type safety (no any types)
□ Relations properly defined
```

### **Test:**

```bash
npx drizzle-kit studio
# Opens web UI to test queries
```

---

## 🚨 **Common Mistakes**

**1. N+1 Query Problem**
```typescript
// ❌ BAD - N+1 queries!
const accounts = await db.select().from(gmbAccounts);
for (const account of accounts) {
  const locations = await db
    .select()
    .from(gmbLocations)
    .where(eq(gmbLocations.accountId, account.id));
}

// ✅ GOOD - One query with relations!
const accounts = await db.query.gmbAccounts.findMany({
  with: {
    gmbLocations: true,
  },
});
```

**2. Forgetting Transactions**
```typescript
// ❌ BAD - If second insert fails, first succeeds!
await db.insert(gmbAccounts).values({...});
await db.insert(gmbLocations).values({...}); // Fails here!

// ✅ GOOD - All or nothing!
await db.transaction(async (tx) => {
  await tx.insert(gmbAccounts).values({...});
  await tx.insert(gmbLocations).values({...});
});
```

---

## 🎯 **Next:** `04-api-routes.md`
