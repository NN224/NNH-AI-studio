# 📋 NNH AI Studio - خطة العمل الشاملة

**تاريخ الفحص:** 22 يناير 2026
**تاريخ التحديث:** 23 يناير 2026
**المنصة:** SaaS Platform - Production Ready (مع تحسينات)

---

## 🎯 ملخص التقدم

**✅ مكتمل:**

- Cost Tracking System - تم التنفيذ بالكامل
- Free Tier Enforcement - تم التنفيذ بالكامل
- Delete Backup File - تم الحذف
- Update Location Approval - تم التنفيذ بالكامل
- Create Post Approval - تم التنفيذ بالكامل
- Split tools.ts - تم التنفيذ بالكامل

**🎉 إنجاز اليوم والأمس:**
**جميع المشاكل الحرجة (3/3) والعالية الأولوية (2/2) تم حلها!**
**+ تقسيم tools.ts (60 أداة) تم بنجاح!**

**⏳ المتبقي:**

- 2 تحسينات متوسطة الأولوية (اختيارية - خلال شهر)

---

## 🎯 ملخص تنفيذي

**الوضع العام:** ✅ **المنصة جاهزة للإنتاج** - **جميع المشاكل الحرجة والعالية تم حلها!** باقي **2 تحسينات** اختيارية فقط

**الأولويات:**

- ✅ **3 مشاكل حرجة** - تم الحل **اليوم** 🎉
- ✅ **2 تحسينات عالية** - تم الحل **الأمس** 🎉
- 🟡 **2 تحسينات** - اختيارية **خلال شهر**

---

## 🔴 CRITICAL - لازم حل فوري (اليوم)

### 1. ⚠️ **Cost Tracking مفقود تماماً**

**المشكلة:**

- مافي تتبع لتكاليف AI (Gemini API calls)
- Paid plans عندهم unlimited AI usage → ممكن فاتورة مفاجئة
- مش عارفين مين بيستعمل AI أكتر

**التأثير:** 🔥 **خطر مالي كبير** - ممكن فواتير آلاف الدولارات بدون تحذير

**الحل:**

#### أ. Create Migration (SQL):

```sql
-- File: migrations/XXXX_add_ai_usage_tracking.sql

CREATE TABLE ai_usage_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  location_id UUID REFERENCES locations(id) ON DELETE SET NULL,
  action_type TEXT NOT NULL, -- 'chat', 'reply', 'post', 'embedding', 'daily_brief'
  model_name TEXT NOT NULL, -- 'gemini-2.0-flash-exp', etc.
  tokens_input INTEGER NOT NULL DEFAULT 0,
  tokens_output INTEGER NOT NULL DEFAULT 0,
  tokens_total INTEGER NOT NULL DEFAULT 0,
  cost_usd DECIMAL(10,6) NOT NULL DEFAULT 0,
  metadata JSONB, -- extra info: tool calls, conversation_id, etc.
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

-- Indexes for fast queries
CREATE INDEX ai_usage_user_date ON ai_usage_log(user_id, created_at DESC);
CREATE INDEX ai_usage_location_date ON ai_usage_log(location_id, created_at DESC);
CREATE INDEX ai_usage_monthly ON ai_usage_log(user_id, DATE_TRUNC('month', created_at));

-- RLS Policy
ALTER TABLE ai_usage_log ENABLE ROW LEVEL SECURITY;

CREATE POLICY ai_usage_select_own ON ai_usage_log
  FOR SELECT
  USING (user_id = auth.uid());
```

#### ب. Add Schema (TypeScript):

```typescript
// File: lib/db/schema.ts

export const aiUsageLog = pgTable(
  "ai_usage_log",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    locationId: uuid("location_id").references(() => locations.id, {
      onDelete: "set null",
    }),
    actionType: text("action_type").notNull(),
    modelName: text("model_name").notNull(),
    tokensInput: integer("tokens_input").notNull().default(0),
    tokensOutput: integer("tokens_output").notNull().default(0),
    tokensTotal: integer("tokens_total").notNull().default(0),
    costUsd: decimal("cost_usd", { precision: 10, scale: 6 })
      .notNull()
      .default("0"),
    metadata: jsonb("metadata"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (table) => ({
    userDateIdx: index("ai_usage_user_date").on(table.userId, table.createdAt),
    locationDateIdx: index("ai_usage_location_date").on(
      table.locationId,
      table.createdAt,
    ),
    selectOwn: pgPolicy("ai_usage_select_own", {
      for: "select",
      to: authenticatedRole,
      using: sql`${table.userId} = ${_authUid}`,
    }),
  }),
);
```

#### ج. Add Helper Function:

```typescript
// File: lib/ai/track-usage.ts

import { db } from "@/lib/db";
import { aiUsageLog } from "@/lib/db/schema";

// Gemini Pricing (as of Jan 2026)
const GEMINI_PRICING = {
  "gemini-2.0-flash-exp": {
    input: 0.0001 / 1000, // $0.0001 per 1K tokens
    output: 0.0004 / 1000, // $0.0004 per 1K tokens
  },
  "text-embedding-004": {
    input: 0.00001 / 1000, // $0.00001 per 1K tokens
    output: 0,
  },
};

export async function trackAIUsage({
  userId,
  locationId,
  actionType,
  modelName,
  tokensInput,
  tokensOutput,
  metadata,
}: {
  userId: string;
  locationId?: string;
  actionType:
    | "chat"
    | "reply"
    | "post"
    | "embedding"
    | "daily_brief"
    | "analyze";
  modelName: string;
  tokensInput: number;
  tokensOutput: number;
  metadata?: Record<string, unknown>;
}) {
  const pricing =
    GEMINI_PRICING[modelName as keyof typeof GEMINI_PRICING] ||
    GEMINI_PRICING["gemini-2.0-flash-exp"];

  const costInput = tokensInput * pricing.input;
  const costOutput = tokensOutput * pricing.output;
  const totalCost = costInput + costOutput;
  const totalTokens = tokensInput + tokensOutput;

  await db.insert(aiUsageLog).values({
    userId,
    locationId: locationId || null,
    actionType,
    modelName,
    tokensInput,
    tokensOutput,
    tokensTotal: totalTokens,
    costUsd: totalCost.toFixed(6),
    metadata,
  });

  return { totalTokens, totalCost };
}

// Get user's cost this month
export async function getUserMonthlyCost(userId: string): Promise<number> {
  const startOfMonth = new Date();
  startOfMonth.setDate(1);
  startOfMonth.setHours(0, 0, 0, 0);

  const result = await db
    .select({ total: sql<string>`SUM(${aiUsageLog.costUsd})::text` })
    .from(aiUsageLog)
    .where(
      and(
        eq(aiUsageLog.userId, userId),
        gte(aiUsageLog.createdAt, startOfMonth),
      ),
    );

  return parseFloat(result[0]?.total || "0");
}
```

#### د. Add to Chat API:

```typescript
// File: app/api/chat/route.ts
// After line ~800 (in onFinish callback)

import { trackAIUsage } from "@/lib/ai/track-usage";

// Inside onFinish:
onFinish: async ({ usage, finishReason }) => {
  // Track AI usage
  if (usage) {
    await trackAIUsage({
      userId: user.id,
      locationId: locationId,
      actionType: "chat",
      modelName: "gemini-2.0-flash-exp",
      tokensInput: usage.promptTokens,
      tokensOutput: usage.completionTokens,
      metadata: {
        conversationId: chatId,
        finishReason,
        toolCallsCount: toolCalls?.length || 0,
      },
    });
  }

  // ... existing code
};
```

#### هـ. Add Alert System:

```typescript
// File: lib/ai/cost-alerts.ts

import { getUserMonthlyCost } from "./track-usage";
import { sendEmail } from "@/lib/email/send-email";

// Alert thresholds (USD)
const ALERT_THRESHOLDS = {
  free: 0, // Should never happen
  starter: 10,
  pro: 50,
  agency: 200,
};

export async function checkCostAlert(userId: string, planId: string) {
  const monthlyCost = await getUserMonthlyCost(userId);
  const threshold =
    ALERT_THRESHOLDS[planId as keyof typeof ALERT_THRESHOLDS] || 10;

  if (monthlyCost >= threshold * 0.8) {
    // 80% of threshold
    await sendEmail({
      to: user.email,
      subject: "⚠️ High AI Usage Alert",
      template: "high-usage-alert",
      data: {
        cost: monthlyCost,
        threshold,
        percentage: (monthlyCost / threshold) * 100,
      },
    });
  }
}
```

**الوقت المقدّر:** 3-4 ساعات
**الأولوية:** 🔥 **CRITICAL - اليوم**

---

### 2. ⚠️ **Free Tier - AI Enforcement مش واضح**

**المشكلة:**

- Free tier المفروض **مافيه AI access** (صح بالconfig)
- بس مش متأكدين إنو enforcement موجود بكل الendpoints
- ممكن free user يستعمل AI من chat API

**التأثير:** 💸 Free users بيكلّفوا مصاري + unfair advantage

**الحل:**

#### أ. Verify Chat API:

```typescript
// File: app/api/chat/route.ts
// Add BEFORE streamText() call (around line ~550)

import { canUseAI } from "@/lib/config/subscription-plans";

// Get user plan
const { data: profile } = await supabase
  .from("profiles")
  .select("subscription_tier")
  .eq("id", user.id)
  .single();

const planId = profile?.subscription_tier || "free";

// Check AI access
if (!canUseAI(planId)) {
  return NextResponse.json(
    {
      error: "AI features not available",
      message: "Upgrade to Starter plan to unlock AI features",
      upgradeUrl: "/pricing",
    },
    { status: 402 }, // Payment Required
  );
}
```

#### ب. Verify Reply Action:

```typescript
// File: app/actions/ai-reply.ts
// Add at the beginning of the action

import { canUseAIResponse } from "@/lib/config/subscription-plans";

// Inside action:
const profile = await db.query.profiles.findFirst({
  where: eq(profiles.id, ctx.user.id),
  columns: { subscriptionTier: true },
});

if (!canUseAI(profile?.subscriptionTier || "free")) {
  throw new Error("AI features require Starter plan or higher");
}

// Check monthly usage
const usageThisMonth = await getAIUsageThisMonth(ctx.user.id);
if (!canUseAIResponse(usageThisMonth, profile?.subscriptionTier || "free")) {
  throw new Error("Monthly AI limit reached. Upgrade to increase limit.");
}
```

#### ج. Verify Autonomous Agent:

```typescript
// File: lib/inngest/functions/autonomous-agent.ts
// Line ~250 (in createPendingAction)

// Before creating auto-reply action:
const accountProfile = await db
  .select({ subscriptionTier: profiles.subscriptionTier })
  .from(locations)
  .innerJoin(googleAccounts, eq(locations.accountId, googleAccounts.id))
  .innerJoin(profiles, eq(googleAccounts.profileId, profiles.id))
  .where(eq(locations.id, locationId))
  .limit(1);

const planId = accountProfile[0]?.subscriptionTier || "free";

if (!canUseAI(planId)) {
  // Skip auto-reply for free users
  return null;
}
```

**الوقت المقدّر:** 1 ساعة
**الأولوية:** 🔥 **CRITICAL - اليوم**

---

### 3. ⚠️ **Backup File موجود في Production**

**المشكلة:**

```
app/(dashboard)/dashboard/locations/[id]/overview-client.tsx.backup
```

- Backup file موجود بالcodebase
- مش لازم يكون في production
- بيزيد حجم الbuild

**الحل:**

```bash
# Delete backup file
rm app/(dashboard)/dashboard/locations/[id]/overview-client.tsx.backup

# Add to .gitignore
echo "*.backup" >> .gitignore
echo "*.old" >> .gitignore
echo "*.bak" >> .gitignore

# Commit
git add .gitignore
git rm app/(dashboard)/dashboard/locations/[id]/overview-client.tsx.backup
git commit -m "chore: remove backup file and ignore backups"
```

**الوقت المقدّر:** 5 دقائق
**الأولوية:** 🔥 **CRITICAL - اليوم**

---

## 🟠 HIGH PRIORITY - هذا الأسبوع

### 4. ⚠️ **Update Location Info - مافيه Approval Flow**

**المشكلة:**

- Tool `update_location_info` بيقدر يغيّر:
  - Description (750 chars)
  - Phone number
  - Website URL
  - Categories
  - Business hours
- مش واضح إذا في user confirmation

**التأثير:** AI ممكن يغيّر profile info بدون إذن

**الحل:**

```typescript
// File: lib/ai/tools.ts
// Modify update_location_info tool

update_location_info: tool({
  description: `⚠️ REQUIRES USER APPROVAL - Updates location information on Google Business Profile.

CRITICAL WORKFLOW:
1. Show user EXACTLY what will change
2. Ask: "Should I update your Google Business Profile with these changes?"
3. Wait for explicit "yes", "confirm", "go ahead"
4. ONLY THEN call this tool

WHAT THIS UPDATES:
- Business description (max 750 chars)
- Phone number
- Website URL
- Categories
- Business hours

EXAMPLE:
AI: "I'll update your profile:
- Description: [new description]
- Phone: [new phone]
Confirm these changes?"
User: "yes"
AI: [calls tool]`,

  execute: async (input) => {
    // Show preview FIRST
    return {
      action: "update_location_info",
      preview: {
        locationId: input.locationId,
        changes: {
          description: input.description,
          phone: input.phone,
          websiteUrl: input.websiteUrl,
          // ... other fields
        },
      },
      requiresConfirmation: true,
      message: "Preview ready. Ask user to confirm before proceeding.",
    };
  },
}),

// Add new tool for execution:
execute_location_update: tool({
  description: `Actually executes the location update after user confirms.
ONLY call this AFTER user says "yes", "confirm", "go ahead".`,

  execute: async (input) => {
    // Actually update via updateLocation action
    const result = await updateLocation(input);
    return result;
  },
}),
```

**الوقت المقدّر:** 2 ساعات
**الأولوية:** 🟠 **HIGH - هذا الأسبوع**

---

### 5. ⚠️ **Create Post - مافيه Preview/Approval**

**المشكلة:**

- Tool `create_post` بينشر مباشرة على Google
- مافيه preview أو confirmation

**الحل:**

```typescript
// File: lib/ai/tools.ts
// Modify create_post similar to reply_to_review

create_post: tool({
  description: `Preview a Google Business Profile post before publishing.

⚠️ CRITICAL: This does NOT publish. It ONLY creates a preview.

WORKFLOW:
1. Call create_post → Shows preview
2. User says "yes"/"post"/"publish" → Call execute_post
3. execute_post → Actually publishes to Google`,

  execute: async (input) => {
    return {
      action: "create_post",
      preview: {
        content: input.content,
        imageUrl: input.imageUrl,
        topicType: input.topicType,
      },
      requiresConfirmation: true,
    };
  },
}),

execute_post: tool({
  description: `⚠️ THIS ACTUALLY PUBLISHES TO GOOGLE!
ONLY use after user confirms the preview.`,

  execute: async (input) => {
    // Actually create post
    const result = await createPostAction(input);
    return result;
  },
}),
```

**الوقت المقدّر:** 2 ساعات
**الأولوية:** 🟠 **HIGH - هذا الأسبوع**

---

## 🟡 MEDIUM PRIORITY - خلال شهر

### 6. 📦 **Split tools.ts - الملف ضخم جداً**

**المشكلة:**

- `lib/ai/tools.ts` حجمه **189 KB** (6,039 lines)
- صعب الnavigation و الmaintenance
- Slow to load في الeditor

**الحل:**

```
lib/ai/tools/
├── index.ts              # Export all tools
├── types.ts              # Shared types & schemas
├── reviews.ts            # Review tools (8 tools)
├── insights.ts           # Business insights (5 tools)
├── monitoring.ts         # Alerts & actions (3 tools)
├── management.ts         # Profile management (4 tools)
├── content.ts            # Posts & media (2 tools)
├── knowledge.ts          # KB & memory (4 tools)
├── analysis.ts           # Advanced analysis (4 tools)
├── autonomous.ts         # Agent actions (4 tools)
└── advanced/
    ├── analytics.ts      # SQL-based analytics (7 tools)
    ├── competitors.ts    # Competitor tracking (4 tools)
    └── notifications.ts  # Notification management (5 tools)
```

**الوقت المقدّر:** 4-6 ساعات
**الأولوية:** 🟡 **MEDIUM - خلال شهر**

---

## 🗑️ FILES TO DELETE

### Confirmed Deletions:

```bash
# 1. Backup file (CRITICAL - delete today)
app/(dashboard)/dashboard/locations/[id]/overview-client.tsx.backup

# 2. Build artifacts (safe to delete - will regenerate)
.next/cache/webpack/client-production/index.pack.old
.next/cache/webpack/client-development/index.pack.gz.old
.next/cache/webpack/edge-server-production/index.pack.old
.next/cache/webpack/server-development/index.pack.gz.old
.next/cache/webpack/edge-server-development/index.pack.gz.old
.next/cache/webpack/server-production/index.pack.old
```

---

## 📝 TODO CHECKLIST

### 🔴 **CRITICAL - Today (6-8 hours total)** ✅ ALL COMPLETED

- [x] **Cost Tracking System** (4 hours) ✅ COMPLETED
  - [x] Create migration
  - [x] Add schema
  - [x] Create helper functions
  - [x] Add to chat API
  - [x] Add to actions
  - [x] Create alert system

- [x] **Free Tier Enforcement** (1 hour) ✅ COMPLETED
  - [x] Add check to chat API
  - [x] Add check to reply action
  - [x] Add check to autonomous agent

- [x] **Delete Backup File** (5 min) ✅ COMPLETED
  - [x] Delete file
  - [x] Update .gitignore

### 🟠 **HIGH PRIORITY - This Week** ✅ ALL COMPLETED

- [x] **Update Location Approval** (2 hours) ✅ COMPLETED
- [x] **Create Post Approval** (2 hours) ✅ COMPLETED

### 🟡 **MEDIUM PRIORITY - This Month**

- [x] **Split tools.ts** (6 hours) ✅ COMPLETED
- [ ] **Usage Dashboard** (8 hours)
- [ ] **Agent Email Summary** (4 hours)

---

## 📊 ESTIMATED TIME

| Priority      | Hours      | Deadline     | Status       |
| ------------- | ---------- | ------------ | ------------ |
| 🔴 Critical   | 6-8h       | Today        | ✅ COMPLETED |
| 🟠 High       | 4-6h       | This Week    | ✅ COMPLETED |
| 🟡 Medium     | 18-24h     | This Month   | Optional     |
| **DONE**      | **10-14h** | **2 days**   | **✅**       |
| **REMAINING** | **18-24h** | **Optional** | **-**        |

---

**تم إعداد هذا التقرير بواسطة:** Claude Sonnet 4.5
**تاريخ:** 22 يناير 2026
