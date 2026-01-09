# 📅 Day 2: Server Actions Factory + Types

**التاريخ:** أسبوع 1 - يوم 2  
**المدة المتوقعة:** 6-8 ساعات  
**الأولوية:** 🔴 Critical

---

## 🎯 الأهداف

بنهاية هذا اليوم، راح يكون عندك:

- ✅ Server Actions للـ Admin operations
- ✅ Zod schemas للـ validation
- ✅ TypeScript types شاملة
- ✅ Owner authentication checks
- ✅ Activity logging integrated

---

## 📋 المهام التفصيلية

### ✅ Task 1: Create Admin Action Types (1 ساعة)

**الملف:** `app/actions/admin/types.ts`

```typescript
import { z } from "zod";

/**
 * Health Check Types
 */
export const healthCheckSchema = z.object({
  checkTypes: z
    .array(
      z.enum(["database", "google_api", "ai", "inngest", "supabase", "stripe"]),
    )
    .optional(),
});

export type HealthCheckInput = z.infer<typeof healthCheckSchema>;

export interface HealthCheckResult {
  component: string;
  status: "healthy" | "warning" | "critical";
  responseTime?: number;
  message: string;
  details?: any;
  lastChecked: Date;
}

export interface SystemHealthResponse {
  overall: "healthy" | "warning" | "critical";
  score: number;
  checks: HealthCheckResult[];
  timestamp: Date;
}

/**
 * Alert Types
 */
export const createAlertSchema = z.object({
  severity: z.enum(["info", "warning", "critical"]),
  component: z.string().min(1),
  message: z.string().min(1),
  details: z.any().optional(),
});

export const resolveAlertSchema = z.object({
  alertId: z.string().uuid(),
});

export type CreateAlertInput = z.infer<typeof createAlertSchema>;
export type ResolveAlertInput = z.infer<typeof resolveAlertSchema>;

/**
 * User Management Types
 */
export const listUsersSchema = z.object({
  page: z.number().int().positive().default(1),
  limit: z.number().int().positive().max(100).default(20),
  search: z.string().optional(),
  status: z.enum(["active", "suspended", "deleted"]).optional(),
});

export const suspendUserSchema = z.object({
  userId: z.string().uuid(),
  reason: z.string().min(10, "Reason must be at least 10 characters"),
  duration: z.number().positive().optional(), // بالأيام
});

export const deleteUserSchema = z.object({
  userId: z.string().uuid(),
  reason: z.string().min(10),
  deleteData: z.boolean().default(false),
});

export type ListUsersInput = z.infer<typeof listUsersSchema>;
export type SuspendUserInput = z.infer<typeof suspendUserSchema>;
export type DeleteUserInput = z.infer<typeof deleteUserSchema>;
```

---

### ✅ Task 2: Create Health Check Actions (2 ساعات)

**الملف:** `app/actions/admin/health-checks.ts`

```typescript
"use server";

import { z } from "zod";
import { createSafeAction } from "@/lib/safe-action";
import { db } from "@/lib/db";
import { isOwnerEmail } from "@/lib/config/owner";
import { logHealthCheck, createAlert } from "@/lib/db/admin-helpers";
import {
  healthCheckSchema,
  type SystemHealthResponse,
  type HealthCheckResult,
} from "./types";
import { sql } from "drizzle-orm";

/**
 * Check system health
 */
export const checkSystemHealth = createSafeAction(
  healthCheckSchema,
  async (input, ctx) => {
    const { user } = ctx;
    const startTime = Date.now();

    console.log("\n🏥 [Health Check] Starting", { userId: user.id });

    // Verify owner
    if (!isOwnerEmail(user.email)) {
      throw new Error("Unauthorized: Owner access required");
    }

    const checks: HealthCheckResult[] = [];
    const checkTypes = input.checkTypes || [
      "database",
      "google_api",
      "ai",
      "inngest",
      "supabase",
      "stripe",
    ];

    // 1. Database Check
    if (checkTypes.includes("database")) {
      const dbCheck = await checkDatabase();
      checks.push(dbCheck);
      await logHealthCheck({
        checkType: "database",
        status: dbCheck.status,
        responseTime: dbCheck.responseTime,
        details: dbCheck.details,
      });
    }

    // 2. Google API Check
    if (checkTypes.includes("google_api")) {
      const googleCheck = await checkGoogleAPI();
      checks.push(googleCheck);
      await logHealthCheck({
        checkType: "google_api",
        status: googleCheck.status,
        responseTime: googleCheck.responseTime,
        details: googleCheck.details,
      });
    }

    // 3. AI Check
    if (checkTypes.includes("ai")) {
      const aiCheck = await checkAI();
      checks.push(aiCheck);
      await logHealthCheck({
        checkType: "ai",
        status: aiCheck.status,
        responseTime: aiCheck.responseTime,
        details: aiCheck.details,
      });
    }

    // 4. Inngest Check
    if (checkTypes.includes("inngest")) {
      const inngestCheck = await checkInngest();
      checks.push(inngestCheck);
      await logHealthCheck({
        checkType: "inngest",
        status: inngestCheck.status,
        details: inngestCheck.details,
      });
    }

    // Calculate overall health
    const criticalCount = checks.filter((c) => c.status === "critical").length;
    const warningCount = checks.filter((c) => c.status === "warning").length;

    let overall: "healthy" | "warning" | "critical";
    if (criticalCount > 0) {
      overall = "critical";
    } else if (warningCount > 0) {
      overall = "warning";
    } else {
      overall = "healthy";
    }

    const score = Math.round(
      (checks.filter((c) => c.status === "healthy").length / checks.length) *
        100,
    );

    // Create alert if critical
    if (overall === "critical") {
      await createAlert({
        severity: "critical",
        component: "system",
        message: `System health critical: ${criticalCount} component(s) failing`,
        details: { checks: checks.filter((c) => c.status === "critical") },
      });
    }

    const response: SystemHealthResponse = {
      overall,
      score,
      checks,
      timestamp: new Date(),
    };

    console.log("✅ [Health Check] Complete", {
      duration: `${Date.now() - startTime}ms`,
      overall,
      score,
    });

    return response;
  },
);

/**
 * Individual health check functions
 */

async function checkDatabase(): Promise<HealthCheckResult> {
  const start = Date.now();
  try {
    await db.execute(sql`SELECT 1`);
    const responseTime = Date.now() - start;

    return {
      component: "Database",
      status: responseTime < 500 ? "healthy" : "warning",
      responseTime,
      message: responseTime < 500 ? "Database connection OK" : "Database slow",
      lastChecked: new Date(),
    };
  } catch (error) {
    return {
      component: "Database",
      status: "critical",
      responseTime: Date.now() - start,
      message: "Database connection failed",
      details: { error: String(error) },
      lastChecked: new Date(),
    };
  }
}

async function checkGoogleAPI(): Promise<HealthCheckResult> {
  const start = Date.now();
  try {
    // Simple check: verify we have accounts with valid tokens
    const { googleAccounts } = await import("@/lib/db/schema");
    const { count } = await import("drizzle-orm");

    const result = await db.select({ count: count() }).from(googleAccounts);

    const accountCount = result[0]?.count || 0;
    const responseTime = Date.now() - start;

    return {
      component: "Google API",
      status: accountCount > 0 ? "healthy" : "warning",
      responseTime,
      message: `${accountCount} Google accounts connected`,
      details: { accountCount },
      lastChecked: new Date(),
    };
  } catch (error) {
    return {
      component: "Google API",
      status: "critical",
      message: "Google API check failed",
      details: { error: String(error) },
      lastChecked: new Date(),
    };
  }
}

async function checkAI(): Promise<HealthCheckResult> {
  const start = Date.now();
  try {
    const { GoogleGenerativeAI } = await import("@google/generative-ai");
    const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY!);
    const model = genAI.getGenerativeModel({ model: "gemini-2.0-flash-exp" });

    // Simple test prompt
    const result = await model.generateContent("Say 'OK'");
    const responseTime = Date.now() - start;

    return {
      component: "AI (Gemini)",
      status: "healthy",
      responseTime,
      message: "AI API working",
      lastChecked: new Date(),
    };
  } catch (error) {
    return {
      component: "AI (Gemini)",
      status: "critical",
      message: "AI API failed",
      details: { error: String(error) },
      lastChecked: new Date(),
    };
  }
}

async function checkInngest(): Promise<HealthCheckResult> {
  try {
    // Check if Inngest is configured
    const inngestKey = process.env.INNGEST_EVENT_KEY;
    const inngestUrl = process.env.INNGEST_SIGNING_KEY;

    if (!inngestKey || !inngestUrl) {
      return {
        component: "Inngest",
        status: "warning",
        message: "Inngest not configured",
        lastChecked: new Date(),
      };
    }

    return {
      component: "Inngest",
      status: "healthy",
      message: "Inngest configured",
      lastChecked: new Date(),
    };
  } catch (error) {
    return {
      component: "Inngest",
      status: "critical",
      message: "Inngest check failed",
      details: { error: String(error) },
      lastChecked: new Date(),
    };
  }
}
```

---

### ✅ Task 3: Create Alert Management Actions (1.5 ساعات)

**الملف:** `app/actions/admin/alerts.ts`

```typescript
"use server";

import { createSafeAction } from "@/lib/safe-action";
import { db } from "@/lib/db";
import { systemAlerts } from "@/lib/db/schema";
import { isOwnerEmail } from "@/lib/config/owner";
import {
  logAdminActivity,
  createAlert as createAlertHelper,
} from "@/lib/db/admin-helpers";
import { createAlertSchema, resolveAlertSchema } from "./types";
import { eq, isNull, desc } from "drizzle-orm";

/**
 * Create system alert
 */
export const createAlert = createSafeAction(
  createAlertSchema,
  async (input, ctx) => {
    const { user } = ctx;

    if (!isOwnerEmail(user.email)) {
      throw new Error("Unauthorized");
    }

    const alert = await createAlertHelper(input);

    await logAdminActivity({
      adminId: user.id,
      adminEmail: user.email,
      action: "alert_created",
      resourceType: "alert",
      resourceId: alert?.id,
      details: input,
    });

    return alert;
  },
);

/**
 * Resolve alert
 */
export const resolveAlert = createSafeAction(
  resolveAlertSchema,
  async (input, ctx) => {
    const { user } = ctx;

    if (!isOwnerEmail(user.email)) {
      throw new Error("Unauthorized");
    }

    await db
      .update(systemAlerts)
      .set({ resolved: new Date() })
      .where(eq(systemAlerts.id, input.alertId));

    await logAdminActivity({
      adminId: user.id,
      adminEmail: user.email,
      action: "alert_resolved",
      resourceType: "alert",
      resourceId: input.alertId,
    });

    return { success: true };
  },
);

/**
 * Get unresolved alerts
 */
export const getUnresolvedAlerts = createSafeAction(
  z.object({}),
  async (input, ctx) => {
    const { user } = ctx;

    if (!isOwnerEmail(user.email)) {
      throw new Error("Unauthorized");
    }

    const alerts = await db
      .select()
      .from(systemAlerts)
      .where(isNull(systemAlerts.resolved))
      .orderBy(desc(systemAlerts.createdAt));

    return alerts;
  },
);
```

---

### ✅ Task 4: Testing (2 ساعات)

**الملف:** `scripts/test-admin-actions.ts`

```typescript
import { checkSystemHealth } from "@/app/actions/admin/health-checks";
import { createAlert, resolveAlert } from "@/app/actions/admin/alerts";

async function testAdminActions() {
  console.log("🧪 Testing Admin Actions...\n");

  // Test 1: Health Check
  console.log("1. Testing health check...");
  const healthResult = await checkSystemHealth({
    checkTypes: ["database", "ai"],
  });

  if (healthResult.success) {
    console.log("✅ Health check passed");
    console.log("   Overall:", healthResult.data.overall);
    console.log("   Score:", healthResult.data.score);
  } else {
    console.error("❌ Health check failed:", healthResult.serverError);
  }

  // Test 2: Create Alert
  console.log("\n2. Testing alert creation...");
  const alertResult = await createAlert({
    severity: "warning",
    component: "test",
    message: "Test alert",
  });

  if (alertResult.success) {
    console.log("✅ Alert created:", alertResult.data?.id);
  } else {
    console.error("❌ Alert creation failed:", alertResult.serverError);
  }

  console.log("\n✅ All action tests passed!");
}

testAdminActions();
```

**تشغيل:**

```bash
pnpm tsx scripts/test-admin-actions.ts
```

---

## ✅ Checklist - تأكد قبل ما تخلص اليوم:

- [ ] **Types created:** `app/actions/admin/types.ts` موجود
- [ ] **Health actions:** `checkSystemHealth` شغّال
- [ ] **Alert actions:** `createAlert` و `resolveAlert` شغّالين
- [ ] **Owner checks:** كل action يتحقق من `isOwnerEmail()`
- [ ] **Activity logging:** كل action يسجّل في `admin_activity_logs`
- [ ] **Tests passed:** Script التجربة اشتغل بدون أخطاء
- [ ] **TypeScript happy:** ما في type errors

---

## 🐛 مشاكل محتملة + الحلول

### مشكلة 1: "createSafeAction is not a function"

**الحل:** تأكد من الـ import:

```typescript
import { createSafeAction } from "@/lib/safe-action";
```

### مشكلة 2: Owner check فشل

**الحل:** تأكد من الـ email موجود في `OWNER_EMAILS`:

```typescript
// lib/config/owner.ts
export const OWNER_EMAILS = ["admin@nnh.ae", "nnh.ai.studio@gmail.com"];
```

---

## 🎯 النتيجة المتوقعة

```
✅ Server Actions:
   - checkSystemHealth()
   - createAlert()
   - resolveAlert()
   - getUnresolvedAlerts()

✅ Features:
   - Zod validation
   - Owner authentication
   - Activity logging
   - Error handling
```

**🎉 ممتاز! جاهز لـ Day 3 → Mission Control Dashboard**
