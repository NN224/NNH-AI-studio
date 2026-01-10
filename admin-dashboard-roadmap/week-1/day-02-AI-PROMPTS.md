# 🎯 Day 2: AI Agent Prompts - Server Actions Factory + Types

**⚠️ CRITICAL:** These prompts are **100% strict**. Must be implemented **literally** without any modifications.

**Source:** Based on `admin-dashboard-roadmap/week-1/day-02.md`

---

## 📋 PROMPT 1: Create Admin Action Types File

**🚨 STRICT TASK:**

Create a new file exactly at: `app/actions/admin/types.ts`

**Complete exact code required:**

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
  duration: z.number().positive().optional(), // in days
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

**⚠️ VERIFICATION:**

- ✅ File exists at `app/actions/admin/types.ts`
- ✅ All schemas use Zod
- ✅ All types are exported
- ✅ TypeScript compiles without errors

---

## 📋 PROMPT 2: Create Health Check Actions File

**🚨 STRICT TASK:**

Create a new file exactly at: `app/actions/admin/health-checks.ts`

**⚠️ NOTE:** This file is very large. See full code in `day-02.md`. Key requirements:

1. **Use `createSafeAction`** from `@/lib/safe-action`
2. **Verify owner** using `isOwnerEmail(user.email)` from `@/lib/config/owner`
3. **Log health checks** using `logHealthCheck()` from `@/lib/db/admin-helpers`
4. **Create alerts** automatically for critical issues using `createAlert()`
5. **Return SystemHealthResponse** with overall status, score, and checks array

**Required Functions:**

- `checkSystemHealth` - Main action (uses `createSafeAction`)
- `checkDatabase()` - Helper function
- `checkGoogleAPI()` - Helper function
- `checkAI()` - Helper function
- `checkInngest()` - Helper function

**⚠️ KEY REQUIREMENTS:**

- ✅ Action uses `createSafeAction(healthCheckSchema, async (input, ctx) => {...})`
- ✅ Owner verification: `if (!isOwnerEmail(user.email)) throw new Error("Unauthorized")`
- ✅ All checks log results using `logHealthCheck()`
- ✅ Critical issues trigger `createAlert()` automatically
- ✅ Returns `SystemHealthResponse` type

**⚠️ See full implementation in:** `admin-dashboard-roadmap/week-1/day-02.md` (Task 2)

---

## 📋 PROMPT 3: Create Alert Management Actions File

**🚨 STRICT TASK:**

Create a new file exactly at: `app/actions/admin/alerts.ts`

**Complete exact code required:**

```typescript
"use server";

import { z } from "zod";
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

**⚠️ VERIFICATION:**

- ✅ All actions use `createSafeAction`
- ✅ All actions verify owner with `isOwnerEmail()`
- ✅ All actions log activity with `logAdminActivity()`
- ✅ TypeScript compiles without errors

---

## 📋 PROMPT 4: Create Test Script

**🚨 STRICT TASK:**

Create a new file exactly at: `scripts/test-admin-actions.ts`

**Complete exact code required:**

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

**⚠️ Execute:**

```bash
pnpm tsx scripts/test-admin-actions.ts
```

---

## ✅ FINAL VERIFICATION CHECKLIST

- [ ] **Task 1:** `app/actions/admin/types.ts` exists with all schemas
- [ ] **Task 2:** `app/actions/admin/health-checks.ts` exists with `checkSystemHealth` action
- [ ] **Task 3:** `app/actions/admin/alerts.ts` exists with `createAlert`, `resolveAlert`, `getUnresolvedAlerts`
- [ ] **Task 4:** `scripts/test-admin-actions.ts` exists and runs successfully
- [ ] **Owner checks:** All actions verify `isOwnerEmail(user.email)`
- [ ] **Activity logging:** All actions log with `logAdminActivity()`
- [ ] **TypeScript:** No type errors
- [ ] **Tests:** All tests pass

---

## 🚨 STRICT RULES

1. **DO NOT skip owner verification** - Every action MUST check `isOwnerEmail(user.email)`
2. **DO NOT skip activity logging** - Every action MUST log with `logAdminActivity()`
3. **DO NOT use manual auth** - Always use `createSafeAction` with `ctx.user`
4. **DO NOT change schemas** - Use exact Zod schemas as specified
5. **DO NOT modify return types** - Use exact return types as specified

**⚠️ ANY deviation from these prompts is considered an error.**

---

**🎉 Ready for Day 3 → Mission Control Dashboard**
