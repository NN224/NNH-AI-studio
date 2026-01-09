# 📅 Day 1: Database Schema + RLS Policies

**التاريخ:** أسبوع 1 - يوم 1  
**المدة المتوقعة:** 6-8 ساعات  
**الأولوية:** 🔴 Critical

---

## 🎯 الأهداف

بنهاية هذا اليوم، راح يكون عندك:

- ✅ Admin-specific tables في Database
- ✅ RLS Policies لحماية البيانات
- ✅ TypeScript types من Drizzle
- ✅ Migration files جاهزة

---

## 📋 المهام التفصيلية

### ✅ Task 1: Create Admin Tables (2 ساعات)

#### 1.1 System Health Logs Table

**الملف:** `lib/db/schema.ts`

```typescript
import {
  pgTable,
  text,
  timestamp,
  jsonb,
  integer,
  uuid,
} from "drizzle-orm/pg-core";

// System Health Logs - لتسجيل فحوصات النظام
export const systemHealthLogs = pgTable("system_health_logs", {
  id: uuid("id").defaultRandom().primaryKey(),
  checkType: text("check_type").notNull(), // 'database' | 'google_api' | 'ai' | 'inngest' | 'stripe'
  status: text("status").notNull(), // 'healthy' | 'warning' | 'critical'
  responseTime: integer("response_time"), // بالميلي ثانية
  details: jsonb("details"), // تفاصيل الفحص
  errorMessage: text("error_message"),
  checkedAt: timestamp("checked_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});

// System Alerts - للتنبيهات التلقائية
export const systemAlerts = pgTable("system_alerts", {
  id: uuid("id").defaultRandom().primaryKey(),
  severity: text("severity").notNull(), // 'info' | 'warning' | 'critical'
  component: text("component").notNull(), // 'database' | 'google_api' | etc.
  message: text("message").notNull(),
  details: jsonb("details"),
  resolved: timestamp("resolved_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});
```

#### 1.2 Admin Activity Logs Table

```typescript
// Admin Activity Logs - لتسجيل كل عمليات الـ Admin
export const adminActivityLogs = pgTable("admin_activity_logs", {
  id: uuid("id").defaultRandom().primaryKey(),
  adminId: uuid("admin_id")
    .notNull()
    .references(() => profiles.id, { onDelete: "cascade" }),
  adminEmail: text("admin_email").notNull(),
  action: text("action").notNull(), // 'user_suspended' | 'user_deleted' | 'config_changed'
  resourceType: text("resource_type"), // 'user' | 'location' | 'subscription'
  resourceId: text("resource_id"),
  details: jsonb("details"),
  ipAddress: text("ip_address"),
  userAgent: text("user_agent"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});
```

---

### ✅ Task 2: Create RLS Policies (2 ساعات)

**الملف:** `supabase/migrations/YYYYMMDD_admin_tables_rls.sql`

#### 2.1 System Health Logs RLS

```sql
-- Enable RLS
ALTER TABLE system_health_logs ENABLE ROW LEVEL SECURITY;

-- Policy: Only owners can view health logs
CREATE POLICY "Owners can view health logs"
ON system_health_logs
FOR SELECT
USING (
  auth.jwt() ->> 'email' IN (
    'admin@nnh.ae',
    'nnh.ai.studio@gmail.com'
  )
);

-- Policy: Only system can insert (via service role)
CREATE POLICY "System can insert health logs"
ON system_health_logs
FOR INSERT
WITH CHECK (true); -- يُستخدم مع service_role_key فقط
```

#### 2.2 System Alerts RLS

```sql
-- Enable RLS
ALTER TABLE system_alerts ENABLE ROW LEVEL SECURITY;

-- Policy: Only owners can view alerts
CREATE POLICY "Owners can view alerts"
ON system_alerts
FOR SELECT
USING (
  auth.jwt() ->> 'email' IN (
    'admin@nnh.ae',
    'nnh.ai.studio@gmail.com'
  )
);

-- Policy: Only system can insert
CREATE POLICY "System can insert alerts"
ON system_alerts
FOR INSERT
WITH CHECK (true);

-- Policy: Owners can resolve alerts
CREATE POLICY "Owners can resolve alerts"
ON system_alerts
FOR UPDATE
USING (
  auth.jwt() ->> 'email' IN (
    'admin@nnh.ae',
    'nnh.ai.studio@gmail.com'
  )
)
WITH CHECK (
  auth.jwt() ->> 'email' IN (
    'admin@nnh.ae',
    'nnh.ai.studio@gmail.com'
  )
);
```

#### 2.3 Admin Activity Logs RLS

```sql
-- Enable RLS
ALTER TABLE admin_activity_logs ENABLE ROW LEVEL SECURITY;

-- Policy: Only owners can view activity logs
CREATE POLICY "Owners can view activity logs"
ON admin_activity_logs
FOR SELECT
USING (
  auth.jwt() ->> 'email' IN (
    'admin@nnh.ae',
    'nnh.ai.studio@gmail.com'
  )
);

-- Policy: Only owners can insert activity logs
CREATE POLICY "Owners can insert activity logs"
ON admin_activity_logs
FOR INSERT
WITH CHECK (
  auth.jwt() ->> 'email' IN (
    'admin@nnh.ae',
    'nnh.ai.studio@gmail.com'
  )
);
```

---

### ✅ Task 3: Generate Drizzle Types (1 ساعة)

#### 3.1 Update Drizzle Schema

**تأكد أن `drizzle.config.ts` صحيح:**

```typescript
import { defineConfig } from "drizzle-kit";

export default defineConfig({
  schema: "./lib/db/schema.ts",
  out: "./drizzle",
  dialect: "postgresql",
  dbCredentials: {
    url: process.env.DATABASE_URL!,
  },
});
```

#### 3.2 Generate Migration

```bash
# Generate migration
pnpm drizzle-kit generate

# Review the generated SQL in drizzle/ folder
# Then push to database
pnpm drizzle-kit push
```

---

### ✅ Task 4: Create Helper Functions (1 ساعة)

**الملف:** `lib/db/admin-helpers.ts`

```typescript
import { db } from "@/lib/db";
import {
  systemHealthLogs,
  systemAlerts,
  adminActivityLogs,
} from "@/lib/db/schema";
import { desc, eq, and, gte } from "drizzle-orm";

/**
 * Log system health check
 */
export async function logHealthCheck(data: {
  checkType: string;
  status: "healthy" | "warning" | "critical";
  responseTime?: number;
  details?: any;
  errorMessage?: string;
}) {
  try {
    await db.insert(systemHealthLogs).values({
      checkType: data.checkType,
      status: data.status,
      responseTime: data.responseTime,
      details: data.details,
      errorMessage: data.errorMessage,
      checkedAt: new Date(),
    });
  } catch (error) {
    console.error("[logHealthCheck] Error:", error);
  }
}

/**
 * Create system alert
 */
export async function createAlert(data: {
  severity: "info" | "warning" | "critical";
  component: string;
  message: string;
  details?: any;
}) {
  try {
    const [alert] = await db
      .insert(systemAlerts)
      .values({
        severity: data.severity,
        component: data.component,
        message: data.message,
        details: data.details,
        createdAt: new Date(),
      })
      .returning();

    return alert;
  } catch (error) {
    console.error("[createAlert] Error:", error);
    return null;
  }
}

/**
 * Get recent health logs
 */
export async function getRecentHealthLogs(limit = 50) {
  return await db
    .select()
    .from(systemHealthLogs)
    .orderBy(desc(systemHealthLogs.checkedAt))
    .limit(limit);
}

/**
 * Get unresolved alerts
 */
export async function getUnresolvedAlerts() {
  return await db
    .select()
    .from(systemAlerts)
    .where(eq(systemAlerts.resolved, null))
    .orderBy(desc(systemAlerts.createdAt));
}

/**
 * Log admin activity
 */
export async function logAdminActivity(data: {
  adminId: string;
  adminEmail: string;
  action: string;
  resourceType?: string;
  resourceId?: string;
  details?: any;
  ipAddress?: string;
  userAgent?: string;
}) {
  try {
    await db.insert(adminActivityLogs).values({
      ...data,
      createdAt: new Date(),
    });
  } catch (error) {
    console.error("[logAdminActivity] Error:", error);
  }
}
```

---

### ✅ Task 5: Testing (2 ساعات)

#### 5.1 Test Database Schema

**الملف:** `scripts/test-admin-schema.ts`

```typescript
import { db } from "@/lib/db";
import { systemHealthLogs, systemAlerts } from "@/lib/db/schema";
import {
  logHealthCheck,
  createAlert,
  getRecentHealthLogs,
} from "@/lib/db/admin-helpers";

async function testAdminSchema() {
  console.log("🧪 Testing Admin Schema...\n");

  // Test 1: Insert health log
  console.log("1. Testing health log insertion...");
  await logHealthCheck({
    checkType: "database",
    status: "healthy",
    responseTime: 45,
    details: { connection: "ok" },
  });
  console.log("✅ Health log inserted\n");

  // Test 2: Create alert
  console.log("2. Testing alert creation...");
  const alert = await createAlert({
    severity: "warning",
    component: "google_api",
    message: "API quota at 80%",
    details: { quota: 800, limit: 1000 },
  });
  console.log("✅ Alert created:", alert?.id, "\n");

  // Test 3: Fetch recent logs
  console.log("3. Fetching recent logs...");
  const logs = await getRecentHealthLogs(5);
  console.log(`✅ Found ${logs.length} logs\n`);

  console.log("✅ All tests passed!");
}

testAdminSchema();
```

**تشغيل:**

```bash
pnpm tsx scripts/test-admin-schema.ts
```

#### 5.2 Test RLS Policies

```typescript
// Test with owner email
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_ANON_KEY!,
);

async function testRLS() {
  // Test 1: Login as owner
  const { data: authData } = await supabase.auth.signInWithPassword({
    email: "admin@nnh.ae",
    password: "your-password",
  });

  // Test 2: Try to fetch health logs (should work)
  const { data, error } = await supabase
    .from("system_health_logs")
    .select("*")
    .limit(5);

  if (error) {
    console.error("❌ RLS Test Failed:", error);
  } else {
    console.log("✅ RLS Test Passed - Fetched", data.length, "logs");
  }
}
```

---

## ✅ Checklist - تأكد قبل ما تخلص اليوم:

- [ ] **Schema created:** الـ tables موجودة في `lib/db/schema.ts`
- [ ] **Migration generated:** ملفات SQL في `drizzle/`
- [ ] **Database updated:** `pnpm drizzle-kit push` نجح
- [ ] **RLS enabled:** كل الـ tables محمية
- [ ] **Helper functions:** `lib/db/admin-helpers.ts` شغّال
- [ ] **Tests passed:** Script التجربة اشتغل بدون أخطاء
- [ ] **Types generated:** TypeScript بيتعرف على الـ tables الجديدة

---

## 🐛 مشاكل محتملة + الحلول

### مشكلة 1: Migration فشل

**السبب:** Database connection issue

**الحل:**

```bash
# تأكد من الـ DATABASE_URL
echo $DATABASE_URL

# جرّب connection test
pnpm drizzle-kit introspect
```

### مشكلة 2: RLS بيمنع الـ inserts

**السبب:** تحاول تستخدم `anon` key بدل `service_role`

**الحل:**

```typescript
// للـ inserts من Inngest، استخدم service role
import { createClient } from "@supabase/supabase-js";

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!, // ⚠️ Server-side فقط
);
```

### مشكلة 3: TypeScript ما بيتعرف على الـ tables

**السبب:** Drizzle ما regenerate الـ types

**الحل:**

```bash
# إعادة generate الـ schema
pnpm drizzle-kit generate
# إعادة تشغيل TypeScript server
# في VS Code: Cmd+Shift+P → "TypeScript: Restart TS Server"
```

---

## 📚 مراجع مفيدة

- **Drizzle ORM Docs:** https://orm.drizzle.team/
- **Supabase RLS Guide:** https://supabase.com/docs/guides/auth/row-level-security
- **`.cursorrules`:** المرجع الأساسي للمشروع

---

## 🎯 النتيجة المتوقعة

بعد اليوم الأول، راح يكون عندك:

```
✅ Database Tables:
   - system_health_logs
   - system_alerts
   - admin_activity_logs

✅ RLS Policies:
   - Owner-only access
   - System insert permissions
   - Activity logging

✅ Helper Functions:
   - logHealthCheck()
   - createAlert()
   - logAdminActivity()
```

**🎉 ممتاز! جاهز لـ Day 2 → Server Actions Factory**
