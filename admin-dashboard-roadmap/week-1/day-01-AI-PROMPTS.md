# 🎯 Day 1: AI Agent Prompts - Database Schema + RLS Policies

DONEEEE

**⚠️ CRITICAL:** These prompts are **100% strict**. Must be implemented **literally** without any modifications or creative changes.

**Source:** Based on `admin-dashboard-roadmap/week-1/day-01.md`

---

## 📋 PROMPT 1: Create Admin Tables in Schema

**🚨 STRICT TASK:**

Add the following three tables **exactly** as shown below to the file `lib/db/schema.ts`:

### 1.1 System Health Logs Table

**Location:** At the end of `lib/db/schema.ts` file, before the final exports (before `schemas` object)

**Exact code to add:**

```typescript
// System Health Logs - for recording system health checks
export const systemHealthLogs = pgTable("system_health_logs", {
  id: uuid("id").defaultRandom().primaryKey(),
  checkType: text("check_type").notNull(), // 'database' | 'google_api' | 'ai' | 'inngest' | 'stripe'
  status: text("status").notNull(), // 'healthy' | 'warning' | 'critical'
  responseTime: integer("response_time"), // in milliseconds
  details: jsonb("details"), // check details
  errorMessage: text("error_message"),
  checkedAt: timestamp("checked_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});
```

### 1.2 System Alerts Table

**Exact code to add:**

```typescript
// System Alerts - for automatic alerts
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

### 1.3 Admin Activity Logs Table

**Exact code to add:**

```typescript
// Admin Activity Logs - for recording all admin operations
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

**⚠️ VERIFICATION CHECKLIST:**

- ✅ Required imports exist: `uuid`, `text`, `timestamp`, `jsonb`, `integer` from `drizzle-orm/pg-core`
- ✅ `profiles` table exists in the same file (must be `export const profiles`)
- ✅ All three tables are added before the `schemas` object exports

**⚠️ AFTER ADDING TABLES, ensure they are added to the `schemas` object:**

```typescript
export const schemas = {
  // ... existing tables ...
  systemHealthLogs,
  systemAlerts,
  adminActivityLogs,
};
```

---

## 📋 PROMPT 2: Create RLS Migration File

**🚨 STRICT TASK:**

Create a new file in `supabase/migrations/` with the following naming pattern:
`YYYYMMDDHHMMSS_admin_tables_rls.sql`

**⚠️ NOTE:** Replace `YYYYMMDDHHMMSS` with current date/time in format `YYYYMMDDHHMMSS` (e.g., `20250101120000_admin_tables_rls.sql`)

**Complete exact SQL code required:**

```sql
-- Enable RLS for system_health_logs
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
WITH CHECK (true); -- Used with service_role_key only

-- Enable RLS for system_alerts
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

-- Enable RLS for admin_activity_logs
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

**⚠️ VERIFICATION CHECKLIST:**

- ✅ File name follows pattern: `YYYYMMDDHHMMSS_admin_tables_rls.sql`
- ✅ All policies are present exactly as shown
- ✅ Email addresses: `admin@nnh.ae` and `nnh.ai.studio@gmail.com` are unchanged

---

## 📋 PROMPT 3: Generate Drizzle Migration

**🚨 STRICT TASK:**

1. **Verify `drizzle.config.ts` exists and contains:**
   - `schema: "./lib/db/schema.ts"`
   - `out: "./drizzle"`
   - `dialect: "postgresql"`
   - `dbCredentials: { url: process.env.DATABASE_URL! }`

2. **Execute commands exactly as shown:**

```bash
# Generate migration files
pnpm drizzle-kit generate

# Push migration to database
pnpm drizzle-kit push
```

**⚠️ VERIFICATION CHECKLIST:**

- ✅ `DATABASE_URL` exists in `.env.local`
- ✅ Migration files are generated in `drizzle/` folder
- ✅ No TypeScript errors
- ✅ Database push completed successfully

---

## 📋 PROMPT 4: Create Helper Functions File

**🚨 STRICT TASK:**

Create a new file exactly at: `lib/db/admin-helpers.ts`

**Complete exact code required:**

```typescript
import { db } from "@/lib/db";
import {
  systemHealthLogs,
  systemAlerts,
  adminActivityLogs,
} from "@/lib/db/schema";
import { desc, eq } from "drizzle-orm";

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

**⚠️ VERIFICATION CHECKLIST:**

- ✅ All imports are correct
- ✅ All functions exist exactly as shown
- ✅ No `any` types in production code (except for `details` field which is acceptable)
- ✅ TypeScript compiles without errors

---

## 📋 PROMPT 5: Create Test Script

**🚨 STRICT TASK:**

Create a new file exactly at: `scripts/test-admin-schema.ts`

**Complete exact code required:**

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

**⚠️ AFTER CREATING FILE, execute:**

```bash
pnpm tsx scripts/test-admin-schema.ts
```

**⚠️ VERIFICATION CHECKLIST:**

- ✅ File runs without errors
- ✅ All imports are correct
- ✅ Output shows: `✅ All tests passed!`

---

## 📋 PROMPT 6: Add TypeScript Types to Schema Exports

**🚨 STRICT TASK:**

In file `lib/db/schema.ts`, at the end of the file where other `export type` statements exist, add:

**Exact code to add:**

```typescript
// Admin Dashboard types
export type SystemHealthLog = typeof systemHealthLogs.$inferSelect;
export type NewSystemHealthLog = typeof systemHealthLogs.$inferInsert;
export type SystemAlert = typeof systemAlerts.$inferSelect;
export type NewSystemAlert = typeof systemAlerts.$inferInsert;
export type AdminActivityLog = typeof adminActivityLogs.$inferSelect;
export type NewAdminActivityLog = typeof adminActivityLogs.$inferInsert;
```

**⚠️ VERIFICATION CHECKLIST:**

- ✅ Types are added after all other type exports
- ✅ TypeScript compiles without errors
- ✅ All three tables are present in the `schemas` object

---

## ✅ FINAL VERIFICATION CHECKLIST

Before marking as complete, verify ALL of the following:

- [ ] **Task 1:** All three tables exist in `lib/db/schema.ts` exactly as specified
- [ ] **Task 1:** All three tables are added to the `schemas` object
- [ ] **Task 2:** Migration file exists in `supabase/migrations/` with name pattern `YYYYMMDDHHMMSS_admin_tables_rls.sql`
- [ ] **Task 2:** All RLS policies exist exactly as specified
- [ ] **Task 3:** `pnpm drizzle-kit generate` completed successfully
- [ ] **Task 3:** `pnpm drizzle-kit push` completed successfully
- [ ] **Task 4:** File `lib/db/admin-helpers.ts` exists with all functions
- [ ] **Task 5:** File `scripts/test-admin-schema.ts` exists and runs successfully
- [ ] **Task 6:** TypeScript types are added to end of `lib/db/schema.ts`
- [ ] **TypeScript:** No TypeScript errors in any file
- [ ] **Testing:** All tests pass successfully

---

## 🚨 STRICT RULES (DO NOT VIOLATE):

1. **DO NOT change table names:** Must be `system_health_logs`, `system_alerts`, `admin_activity_logs`
2. **DO NOT change column names:** Use exact names as specified
3. **DO NOT change RLS policies:** Use exact email addresses: `admin@nnh.ae` and `nnh.ai.studio@gmail.com`
4. **DO NOT add extra fields:** Use only what is specified in the prompt
5. **DO NOT remove comments:** All comments (English/Arabic) must remain
6. **Timestamps:** All timestamps must use `withTimezone: true`
7. **Foreign keys:** `adminId` must reference `profiles.id` with `onDelete: "cascade"`

**⚠️ ANY deviation from these prompts is considered an error and must be rejected.**

---

## 📚 Reference Files

- **Source:** `admin-dashboard-roadmap/week-1/day-01.md`
- **Schema file:** `lib/db/schema.ts`
- **Drizzle config:** `drizzle.config.ts`
- **Project rules:** `.cursorrules`

---

## 🎯 Expected Result

After completing all prompts, you should have:

```
✅ Database Tables:
   - system_health_logs
   - system_alerts
   - admin_activity_logs

✅ RLS Policies:
   - Owner-only access (admin@nnh.ae, nnh.ai.studio@gmail.com)
   - System insert permissions (service role only)
   - Activity logging protection

✅ Helper Functions:
   - logHealthCheck()
   - createAlert()
   - getRecentHealthLogs()
   - getUnresolvedAlerts()
   - logAdminActivity()

✅ TypeScript Types:
   - SystemHealthLog, NewSystemHealthLog
   - SystemAlert, NewSystemAlert
   - AdminActivityLog, NewAdminActivityLog

✅ Test Script:
   - scripts/test-admin-schema.ts (passing)
```

**🎉 Ready for Day 2 → Server Actions Factory**
