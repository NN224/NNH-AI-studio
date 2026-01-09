# 📅 Day 5: Inngest Auto-Monitoring Jobs

**التاريخ:** أسبوع 1 - يوم 5  
**المدة المتوقعة:** 6-8 ساعات  
**الأولوية:** 🔴 Critical

---

## 🎯 الأهداف

بنهاية هذا اليوم، راح يكون عندك:

- ✅ Inngest job يفحص النظام كل دقيقة
- ✅ Auto-alert creation للمشاكل الحرجة
- ✅ Historical data logging
- ✅ Job status monitoring
- ✅ **ما تحتاج تفتح Dashboard** - النظام يراقب نفسه

---

## 📋 المهام التفصيلية

### ✅ Task 1: Create Health Monitor Job (2 ساعات)

**الملف:** `lib/inngest/functions/monitor-system-health.ts`

```typescript
import { inngest } from "@/lib/inngest/client";
import { db } from "@/lib/db";
import { systemHealthLogs, systemAlerts } from "@/lib/db/schema";
import { logHealthCheck, createAlert } from "@/lib/db/admin-helpers";
import { sql } from "drizzle-orm";

/**
 * Monitor System Health - runs every minute
 */
export const monitorSystemHealth = inngest.createFunction(
  {
    id: "monitor-system-health",
    name: "Monitor System Health",
  },
  { cron: "* * * * *" }, // Every minute
  async ({ step }) => {
    console.log("\n🏥 [Health Monitor] Starting...");

    // Step 1: Check Database
    const dbHealth = await step.run("check-database", async () => {
      const start = Date.now();
      try {
        await db.execute(sql`SELECT 1`);
        const responseTime = Date.now() - start;

        await logHealthCheck({
          checkType: "database",
          status: responseTime < 500 ? "healthy" : "warning",
          responseTime,
        });

        return {
          status: responseTime < 500 ? "healthy" : "warning",
          responseTime,
        };
      } catch (error) {
        await logHealthCheck({
          checkType: "database",
          status: "critical",
          errorMessage: String(error),
        });
        return { status: "critical", error: String(error) };
      }
    });

    // Step 2: Check Google API
    const googleHealth = await step.run("check-google-api", async () => {
      try {
        const { googleAccounts } = await import("@/lib/db/schema");
        const { count } = await import("drizzle-orm");

        const result = await db.select({ count: count() }).from(googleAccounts);
        const accountCount = result[0]?.count || 0;

        const status = accountCount > 0 ? "healthy" : "warning";

        await logHealthCheck({
          checkType: "google_api",
          status,
          details: { accountCount },
        });

        return { status, accountCount };
      } catch (error) {
        await logHealthCheck({
          checkType: "google_api",
          status: "critical",
          errorMessage: String(error),
        });
        return { status: "critical", error: String(error) };
      }
    });

    // Step 3: Check AI
    const aiHealth = await step.run("check-ai", async () => {
      const start = Date.now();
      try {
        const { GoogleGenerativeAI } = await import("@google/generative-ai");
        const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY!);
        const model = genAI.getGenerativeModel({
          model: "gemini-2.0-flash-exp",
        });

        await model.generateContent("test");
        const responseTime = Date.now() - start;

        await logHealthCheck({
          checkType: "ai",
          status: "healthy",
          responseTime,
        });

        return { status: "healthy", responseTime };
      } catch (error) {
        await logHealthCheck({
          checkType: "ai",
          status: "critical",
          errorMessage: String(error),
        });
        return { status: "critical", error: String(error) };
      }
    });

    // Step 4: Check for critical issues and create alerts
    await step.run("create-alerts", async () => {
      const criticalComponents = [];

      if (dbHealth.status === "critical") {
        criticalComponents.push("Database");
      }
      if (googleHealth.status === "critical") {
        criticalComponents.push("Google API");
      }
      if (aiHealth.status === "critical") {
        criticalComponents.push("AI");
      }

      if (criticalComponents.length > 0) {
        await createAlert({
          severity: "critical",
          component: "system",
          message: `Critical failure detected: ${criticalComponents.join(", ")}`,
          details: { dbHealth, googleHealth, aiHealth },
        });

        console.log("🚨 [Health Monitor] Critical alert created");
      }
    });

    console.log("✅ [Health Monitor] Complete");

    return {
      timestamp: new Date(),
      checks: {
        database: dbHealth.status,
        google_api: googleHealth.status,
        ai: aiHealth.status,
      },
    };
  },
);
```

---

### ✅ Task 2: Create Cleanup Job (1 ساعة)

**الملف:** `lib/inngest/functions/cleanup-old-logs.ts`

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

### ✅ Task 3: Register Functions (0.5 ساعة)

**الملف:** `lib/inngest/functions/index.ts`

تأكد من إضافة الـ functions الجديدة:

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

### ✅ Task 4: Job Status Monitor Page (2 ساعات)

**الملف:** `app/(dashboard)/dashboard/admin/jobs/page.tsx`

```typescript
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Clock, CheckCircle, XCircle, AlertCircle } from "lucide-react";

export const dynamic = "force-dynamic";

interface InngestJob {
  id: string;
  name: string;
  schedule: string;
  lastRun: Date | null;
  status: "success" | "failed" | "running" | "pending";
  nextRun: Date | null;
}

export default async function JobsPage() {
  // In a real app, you'd fetch this from Inngest API
  // For now, we'll use static data
  const jobs: InngestJob[] = [
    {
      id: "monitor-system-health",
      name: "Monitor System Health",
      schedule: "Every minute",
      lastRun: new Date(Date.now() - 60000),
      status: "success",
      nextRun: new Date(Date.now() + 60000),
    },
    {
      id: "cleanup-old-logs",
      name: "Cleanup Old Logs",
      schedule: "Daily at 2 AM",
      lastRun: new Date(Date.now() - 3600000),
      status: "success",
      nextRun: new Date(Date.now() + 86400000),
    },
  ];

  return (
    <div className="space-y-6 p-6">
      <div>
        <h1 className="text-3xl font-bold">Background Jobs</h1>
        <p className="text-muted-foreground">Inngest monitoring jobs status</p>
      </div>

      <div className="grid gap-4">
        {jobs.map((job) => (
          <JobCard key={job.id} job={job} />
        ))}
      </div>

      {/* Instructions Card */}
      <Card>
        <CardHeader>
          <CardTitle>📋 How It Works</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          <p>
            <strong>monitor-system-health:</strong> يفحص Database, Google API, و AI كل دقيقة
          </p>
          <p>
            <strong>cleanup-old-logs:</strong> يحذف الـ logs القديمة (أكثر من 7 أيام) كل يوم الساعة 2 صباحاً
          </p>
          <p className="text-sm text-muted-foreground pt-4">
            💡 هذه الـ Jobs تعمل تلقائياً بدون الحاجة لفتح Dashboard
          </p>
        </CardContent>
      </Card>
    </div>
  );
}

function JobCard({ job }: { job: InngestJob }) {
  const StatusIcon = {
    success: CheckCircle,
    failed: XCircle,
    running: Clock,
    pending: AlertCircle,
  }[job.status];

  const statusColor = {
    success: "text-green-500",
    failed: "text-red-500",
    running: "text-blue-500",
    pending: "text-yellow-500",
  }[job.status];

  return (
    <Card>
      <CardContent className="flex items-center justify-between p-6">
        <div className="flex items-center gap-4">
          <StatusIcon className={`h-8 w-8 ${statusColor}`} />
          <div>
            <h3 className="font-semibold">{job.name}</h3>
            <p className="text-sm text-muted-foreground">{job.schedule}</p>
          </div>
        </div>

        <div className="text-right space-y-1">
          <Badge variant={job.status === "success" ? "default" : "destructive"}>
            {job.status}
          </Badge>
          {job.lastRun && (
            <p className="text-xs text-muted-foreground">
              Last: {new Date(job.lastRun).toLocaleString("ar-AE")}
            </p>
          )}
          {job.nextRun && (
            <p className="text-xs text-muted-foreground">
              Next: {new Date(job.nextRun).toLocaleString("ar-AE")}
            </p>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
```

---

### ✅ Task 5: Testing (2 ساعات)

#### 5.1 Test Health Monitor Job Locally

**الملف:** `scripts/test-health-monitor.ts`

```typescript
import { monitorSystemHealth } from "@/lib/inngest/functions/monitor-system-health";

async function testHealthMonitor() {
  console.log("🧪 Testing Health Monitor Job...\n");

  // Simulate the job execution
  const result = await monitorSystemHealth.fn({
    event: {
      name: "test/monitor",
      data: {},
      id: "test-id",
      ts: Date.now(),
    },
    step: {
      run: async (name: string, fn: () => Promise<any>) => {
        console.log(`   Running step: ${name}`);
        return await fn();
      },
    } as any,
  } as any);

  console.log("\n✅ Test Complete:");
  console.log("   Checks:", result.checks);
}

testHealthMonitor();
```

**تشغيل:**

```bash
pnpm tsx scripts/test-health-monitor.ts
```

#### 5.2 Verify in Inngest Dev Server

```bash
# Start Inngest dev server
pnpm inngest-cli dev

# In another terminal, trigger the function
curl -X POST http://localhost:8288/e/nnh-ai-studio \
  -H "Content-Type: application/json" \
  -d '{"name":"test/monitor","data":{}}'
```

---

## ✅ Checklist:

- [ ] **Health monitor job:** يعمل كل دقيقة
- [ ] **Cleanup job:** يعمل كل يوم الساعة 2 صباحاً
- [ ] **Alert creation:** يُنشئ alerts تلقائياً للمشاكل الحرجة
- [ ] **Logging:** كل الفحوصات تُسجّل في Database
- [ ] **Jobs page:** صفحة `/admin/jobs` تعرض حالة الـ jobs
- [ ] **Testing:** الـ jobs اتجرّبت وشغّالة

---

## 🐛 مشاكل محتملة:

### مشكلة 1: Inngest job ما يعمل

**الحل:**

```bash
# تأكد من الـ env variables
echo $INNGEST_EVENT_KEY
echo $INNGEST_SIGNING_KEY

# تأكد من الـ Inngest server running
pnpm inngest-cli dev
```

### مشكلة 2: Job يعمل لكن ما يسجّل في Database

**الحل:** تأكد من استخدام `service_role_key` للـ background jobs:

```typescript
// في الـ Inngest function
import { createClient } from "@supabase/supabase-js";

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!, // Not anon key
);
```

---

## 🎯 النتيجة المتوقعة

```
✅ Auto-Monitoring:
   - System health checked every minute
   - Auto-alert creation for critical issues
   - Historical data logged
   - Old logs cleaned up automatically
   - Jobs status visible in admin panel
```

**🎉 Day 5 Complete! النظام الآن يراقب نفسه تلقائياً! جاهز لـ Day 6 → Alert System**
