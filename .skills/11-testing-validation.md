# 🧪 Testing & Validation Framework

## ⚠️ **CRITICAL: Test Everything!**

This is your **safety net**. Use these checklists religiously!

---

## ✅ **After Every Feature**

### **1. Basic Function Test**

```typescript
// Quick test file: test-[feature].ts
import { yourFunction } from '@/lib/your-module';

async function test() {
  console.log('Testing...');

  // Test happy path
  const result = await yourFunction({ valid: 'data' });
  console.log('✅ Happy path:', result);

  // Test error case
  try {
    await yourFunction({ invalid: 'data' });
  } catch (error) {
    console.log('✅ Error caught:', error.message);
  }

  console.log('🎉 All tests passed!');
}

test().catch(console.error);
```

Run: `npx tsx test-[feature].ts`

---

## ✅ **API Route Checklist**

After creating any API route:

```
□ Auth check works
  - Test with valid token: ✅
  - Test without token: returns 401
  - Test with invalid token: returns 401

□ Input validation works
  - Valid input: ✅
  - Invalid input: returns 400 with error details
  - Missing required fields: returns 400

□ Error handling works
  - Database error: returns 500
  - External API error: returns 500
  - Errors logged to console

□ Response format consistent
  - Success: { success: true, data: {...} }
  - Error: { success: false, error: "message" }

□ Type safety
  - No 'any' types
  - Input/output validated with Zod
```

### **Test with Thunder Client/Postman:**

```json
// POST /api/reviews/ai-reply
{
  "reviewId": "uuid-here",
  "tone": "professional"
}

// Expected: 200 with { success: true, data: { reply: "..." } }
```

---

## ✅ **Database Operation Checklist**

```
□ Query works with valid data
□ Returns correct type
□ Handles empty results
□ Throws on invalid input
□ Uses transactions for multi-table ops
□ Indexes used (check with EXPLAIN)
```

### **Test:**

```typescript
// test-db-query.ts
import { db } from '@/lib/db';
import { gmbLocations } from '@/lib/db/schema';
import { eq } from 'drizzle-orm';

async function test() {
  // Valid query
  const locations = await db
    .select()
    .from(gmbLocations)
    .where(eq(gmbLocations.isActive, 'true'));
  
  console.log(`✅ Found ${locations.length} locations`);
}

test();
```

---

## ✅ **AI Feature Checklist**

```
□ API key set correctly
□ Model name correct (gpt-4o-mini)
□ Max tokens reasonable (200-500)
□ Temperature appropriate (0.3-0.9)
□ Error handling for API failures
□ Cost tracking (log token usage)
□ Response quality good
```

### **Test:**

```typescript
// test-ai-reply.ts
import { generateReply } from '@/lib/ai/reply-generator';

async function test() {
  const reply = await generateReply({
    rating: 5,
    comment: 'Amazing service!',
    tone: 'professional',
  });
  
  console.log('✅ Generated reply:', reply);
  
  // Check quality
  if (reply.length > 0 && reply.length < 500) {
    console.log('✅ Reply length OK');
  }
}

test();
```

---

## ✅ **Frontend Component Checklist**

```
□ Renders without errors
□ Props typed correctly
□ Handles loading state
□ Handles error state
□ Handles empty state
□ Responsive (test mobile!)
□ Accessible (keyboard navigation)
```

---

## 🚨 **Red Flags - Stop Immediately!**

```
❌ TypeScript errors
❌ Console errors in browser
❌ API returns 500
❌ Database queries fail
❌ AI costs > $0.10 per call
❌ Response time > 5 seconds
❌ Memory leaks
```

If you see ANY of these: **STOP and FIX!**

---

## 🔍 **Daily Checklist**

```
□ pnpm type-check - No errors
□ pnpm lint - No errors
□ All API tests pass
□ Database migrations applied
□ Environment variables set
□ No console errors
□ Git committed (with meaningful message)
```

---

## 📊 **Weekly Validation**

```
□ All features work end-to-end
□ No broken links
□ Mobile responsive
□ Performance acceptable (<3s load)
□ No security issues
□ Costs within budget
□ Documentation updated
```

---

## 🎯 **Pre-Deployment Checklist**

```
□ All tests pass
□ No TypeScript errors
□ No console warnings
□ Environment variables configured
□ Database backups enabled
□ Error monitoring setup (Sentry)
□ Performance tested (100 concurrent users)
□ Security audit passed
□ Cost projections reviewed
□ User acceptance testing done
```

---

## ✅ **Summary**

Use these checklists **every single time**:

1. After writing function → Test it
2. After creating API route → Check all points
3. After database change → Verify queries
4. Before committing → Run type-check
5. Before deploying → Full validation

**This is how you avoid disasters!** 💪

---

## 🎉 **All Skills Complete!**

You now have everything you need to build NNH AI Studio!

**Next:** Start with `01-setup-validation.md` and follow the 52-day plan!
