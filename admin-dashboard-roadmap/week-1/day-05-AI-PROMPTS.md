# 🎯 Day 5: AI Agent Prompts - Inngest Auto-Monitoring Jobs

**⚠️ CRITICAL:** These prompts are **100% strict**. Must be implemented **literally**.

**Source:** Based on `admin-dashboard-roadmap/week-1/day-05.md`

---

## 📋 PROMPT 1: Create Health Monitor Inngest Job

**🚨 STRICT TASK:**

Create a new file exactly at: `lib/inngest/functions/monitor-system-health.ts`

**⚠️ NOTE:** Full code in `day-05.md` Task 1. Must:

1. Use `inngest.createFunction()` with cron: `"* * * * *"` (every minute)
2. Use `step.run()` for each health check (database, google_api, ai)
3. Log each check using `logHealthCheck()` from `@/lib/db/admin-helpers`
4. Create alerts automatically for critical issues using `createAlert()`
5. Return checks status object

**Required steps:**

- `check-database` - Check database connection
- `check-google-api` - Check Google API status
- `check-ai` - Check AI (Gemini) API
- `create-alerts` - Create alerts for critical issues

**⚠️ KEY REQUIREMENTS:**

- ✅ Function ID: `"monitor-system-health"`
- ✅ Cron schedule: `"* * * * *"` (every minute)
- ✅ All checks use `step.run()` with descriptive names
- ✅ All checks log results to database
- ✅ Critical issues trigger `createAlert()`

---

## 📋 PROMPT 2: Create Cleanup Job

**🚨 STRICT TASK:**

Create a new file exactly at: `lib/inngest/functions/cleanup-old-logs.ts`

**Complete exact code required:**

```typescript
import { inngest } from "@/lib/inngest/client";
import { db } from "@/lib/db";
import { systemHealthLogs, systemAlerts } from "@/lib/db/schema";
import { lt, and, isNotNull } from "drizzle-orm";

/**
 * Cleanup old health logs (keep last 7 days)
 */
export const cleanupOldLogs = inngest.createFunction(
  {
    id: "cleanup-old-logs",
    name: "Cleanup Old Health Logs",
  },
  { cron: "0 2 * * *" }, // Daily at 2 AM
  async ({ step }) => {
    console.log("\n🧹 [Cleanup] Starting...");

    // Delete logs older than 7 days
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

    const deletedLogs = await step.run("delete-old-logs", async () => {
      const result = await db
        .delete(systemHealthLogs)
        .where(lt(systemHealthLogs.checkedAt, sevenDaysAgo));

      return result.rowCount || 0;
    });

    // Delete resolved alerts older than 30 days
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const deletedAlerts = await step.run("delete-old-alerts", async () => {
      const result = await db
        .delete(systemAlerts)
        .where(
          and(
            isNotNull(systemAlerts.resolved),
            lt(systemAlerts.resolved, thirtyDaysAgo),
          ),
        );

      return result.rowCount || 0;
    });

    console.log(
      `✅ [Cleanup] Complete: ${deletedLogs} logs, ${deletedAlerts} alerts deleted`,
    );

    return { deletedLogs, deletedAlerts };
  },
);
```

---

## 📋 PROMPT 3: Register Functions in Index

**🚨 STRICT TASK:**

Update file: `lib/inngest/functions/index.ts`

**Add these imports and exports:**

```typescript
// ... existing imports ...
import { monitorSystemHealth } from "./monitor-system-health";
import { cleanupOldLogs } from "./cleanup-old-logs";

export const functions = [
  // ... existing functions ...
  monitorSystemHealth,
  cleanupOldLogs,
];
```

---

## 📋 PROMPT 4: Create Jobs Status Page

**🚨 STRICT TASK:**

Create a new file exactly at: `app/(dashboard)/dashboard/admin/jobs/page.tsx`

**⚠️ NOTE:** Full code in `day-05.md` Task 4. Must:

- Server Component that displays job status
- Show: Job name, schedule, last run, status, next run
- Use icons: `Clock`, `CheckCircle`, `XCircle`, `AlertCircle` from `lucide-react`
- Display instructions card explaining how jobs work

---

## 📋 PROMPT 5: Create Test Script

**🚨 STRICT TASK:**

Create a new file exactly at: `scripts/test-health-monitor.ts`

**⚠️ NOTE:** Full code in `day-05.md` Task 5. Must test health monitor job execution.

---

## ✅ FINAL VERIFICATION CHECKLIST

- [ ] **Task 1:** `lib/inngest/functions/monitor-system-health.ts` runs every minute
- [ ] **Task 2:** `lib/inngest/functions/cleanup-old-logs.ts` runs daily at 2 AM
- [ ] **Task 3:** Both functions registered in `lib/inngest/functions/index.ts`
- [ ] **Task 4:** `app/(dashboard)/dashboard/admin/jobs/page.tsx` displays job status
- [ ] **Task 5:** `scripts/test-health-monitor.ts` tests job execution
- [ ] **Cron schedules:** Correct syntax (`"* * * * *"` for every minute, `"0 2 * * *"` for daily at 2 AM)
- [ ] **Step functions:** All use `step.run()` with descriptive names
- [ ] **Logging:** All checks log to database
- [ ] **TypeScript:** No type errors

---

## 🚨 STRICT RULES

1. **DO NOT skip step.run()** - All async operations MUST use `step.run()`
2. **DO NOT hardcode dates** - Calculate dates dynamically (7 days ago, 30 days ago)
3. **DO NOT skip error handling** - Handle database errors gracefully
4. **DO NOT skip logging** - Log all operations with console.log
5. **DO NOT skip function registration** - Must add to `functions` array

**⚠️ ANY deviation is considered an error.**

---

**🎉 Ready for Day 6 → Alert System**
