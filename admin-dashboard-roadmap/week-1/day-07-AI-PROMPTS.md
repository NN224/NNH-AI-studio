# 🎯 Day 7: AI Agent Prompts - Week 1 Testing + Polish

**⚠️ CRITICAL:** These prompts are **100% strict**. Must be implemented **literally**.

**Source:** Based on `admin-dashboard-roadmap/week-1/day-07.md`

---

## 📋 PROMPT 1: Create E2E Tests with Playwright

**🚨 STRICT TASK:**

Create a new file exactly at: `tests/e2e/admin-mission-control.spec.ts`

**⚠️ NOTE:** Full test suite in `day-07.md` Task 1. Must include:

- Test suite: "Admin Mission Control"
- BeforeEach: Login as owner (`admin@nnh.ae`)
- Tests:
  - Should display Mission Control dashboard
  - Should show health checks
  - Should display quick stats
  - Should refresh data
  - Should navigate to health history
  - Should display alerts
  - Should show background jobs

**Required imports:**

- `test`, `expect` from `@playwright/test`

**⚠️ Execute:**

```bash
pnpm playwright test tests/e2e/admin-mission-control.spec.ts
```

---

## 📋 PROMPT 2: Create Integration Tests with Jest

**🚨 STRICT TASK:**

Create a new file exactly at: `tests/integration/health-checks.test.ts`

**Complete exact code required:**

```typescript
import { describe, test, expect, beforeAll } from "@jest/globals";
import { checkSystemHealth } from "@/app/actions/admin/health-checks";
import { createAlert, resolveAlert } from "@/app/actions/admin/alerts";

describe("Health Check Actions", () => {
  test("should check system health", async () => {
    const result = await checkSystemHealth({});

    expect(result.success).toBe(true);
    expect(result.data).toBeDefined();
    expect(result.data?.overall).toMatch(/healthy|warning|critical/);
    expect(result.data?.score).toBeGreaterThanOrEqual(0);
    expect(result.data?.score).toBeLessThanOrEqual(100);
    expect(result.data?.checks).toBeInstanceOf(Array);
  });

  test("should have valid check results", async () => {
    const result = await checkSystemHealth({
      checkTypes: ["database", "ai"],
    });

    expect(result.success).toBe(true);
    expect(result.data?.checks.length).toBeGreaterThan(0);

    result.data?.checks.forEach((check) => {
      expect(check.component).toBeDefined();
      expect(check.status).toMatch(/healthy|warning|critical/);
      expect(check.message).toBeDefined();
      expect(check.lastChecked).toBeInstanceOf(Date);
    });
  });
});

describe("Alert Actions", () => {
  let testAlertId: string | undefined;

  test("should create an alert", async () => {
    const result = await createAlert({
      severity: "warning",
      component: "test",
      message: "Test alert for integration testing",
    });

    expect(result.success).toBe(true);
    expect(result.data?.id).toBeDefined();
    testAlertId = result.data?.id;
  });

  test("should resolve an alert", async () => {
    if (!testAlertId) {
      console.log("Skipping: No alert to resolve");
      return;
    }

    const result = await resolveAlert({ alertId: testAlertId });
    expect(result.success).toBe(true);
  });
});
```

**⚠️ Execute:**

```bash
pnpm test tests/integration/health-checks.test.ts
```

---

## 📋 PROMPT 3: Fix Auto-refresh Memory Leak

**🚨 STRICT TASK:**

Update file: `components/admin/auto-refresh-wrapper.tsx`

**⚠️ Ensure cleanup in useEffect:**

```typescript
useEffect(() => {
  const countdownInterval = setInterval(() => {
    setCountdown((prev) => {
      if (prev <= 1) return intervalSeconds;
      return prev - 1;
    });
  }, 1000);

  const refreshInterval = setInterval(() => {
    router.refresh();
    setLastRefresh(new Date());
  }, intervalSeconds * 1000);

  // ✅ MUST return cleanup function
  return () => {
    clearInterval(countdownInterval);
    clearInterval(refreshInterval);
  };
}, [router, intervalSeconds]); // ✅ MUST include all dependencies
```

---

## 📋 PROMPT 4: Optimize Database Queries

**🚨 STRICT TASK:**

Update file: `app/(dashboard)/dashboard/admin/page.tsx`

**⚠️ Use Promise.all() for parallel queries:**

```typescript
// ✅ GOOD: Parallel queries
const [healthResult, alertsResult, statsResult] = await Promise.all([
  checkSystemHealth({}),
  getUnresolvedAlerts({}),
  getQuickStats(),
]);

// ❌ BAD: Sequential queries (DO NOT USE)
// const health = await checkSystemHealth({});
// const alerts = await getUnresolvedAlerts({});
// const stats = await getQuickStats();
```

---

## 📋 PROMPT 5: Fix TypeScript Errors

**🚨 STRICT TASK:**

1. **Check for type errors:**

```bash
pnpm tsc --noEmit
```

2. **Fix common issues:**

- Add proper types for Chart.js
- Fix Date serialization issues
- Add proper types for Inngest step functions

---

## 📋 PROMPT 6: Add Loading States

**🚨 STRICT TASK:**

Update file: `app/(dashboard)/dashboard/admin/page.tsx`

**Add Suspense boundaries:**

```typescript
import { Suspense } from "react";
import { Skeleton } from "@/components/ui/skeleton";

export default async function AdminMissionControl() {
  return (
    <AutoRefreshWrapper>
      <div className="space-y-6 p-6">
        {/* ... header ... */}

        <Suspense fallback={<Skeleton className="h-[200px]" />}>
          <SystemStatusCard />
        </Suspense>

        <Suspense fallback={<Skeleton className="h-[400px]" />}>
          <QuickStatsCard />
        </Suspense>
      </div>
    </AutoRefreshWrapper>
  );
}
```

---

## 📋 PROMPT 7: Create Completion Documentation

**🚨 STRICT TASK:**

Create a new file exactly at: `admin-dashboard-roadmap/week-1/COMPLETED.md`

**⚠️ NOTE:** Full documentation in `day-07.md` Task 4. Must include:

- Summary of Week 1
- What was built (Day 1-7)
- Key features
- Performance metrics
- Next steps (Week 2)

---

## ✅ FINAL VERIFICATION CHECKLIST

**Week 1 Completion Checklist:**

- [ ] **All pages working:**
  - `/dashboard/admin` ✅
  - `/dashboard/admin/health` ✅
  - `/dashboard/admin/jobs` ✅
  - `/dashboard/admin/settings/alerts` ✅

- [ ] **All actions working:**
  - `checkSystemHealth` ✅
  - `createAlert` ✅
  - `resolveAlert` ✅

- [ ] **Inngest jobs running:**
  - `monitorSystemHealth` (every minute) ✅
  - `cleanupOldLogs` (daily) ✅
  - `sendCriticalAlert` (on event) ✅
  - `sendDailySummary` (daily at 8 AM) ✅

- [ ] **Tests passing:**
  - E2E tests (Playwright) ✅
  - Integration tests (Jest) ✅

- [ ] **No TypeScript errors** ✅
- [ ] **No console errors** ✅
- [ ] **Performance optimized** ✅
- [ ] **Documentation updated** ✅
- [ ] **Memory leaks fixed** ✅
- [ ] **Loading states added** ✅

---

## 🚨 STRICT RULES

1. **DO NOT skip tests** - All tests MUST pass
2. **DO NOT skip cleanup** - All useEffect hooks MUST have cleanup
3. **DO NOT use sequential queries** - Use `Promise.all()` for parallel fetching
4. **DO NOT skip error handling** - Handle all error cases
5. **DO NOT skip TypeScript checks** - Run `tsc --noEmit` and fix all errors
6. **DO NOT skip Suspense** - Add Suspense boundaries for async components
7. **DO NOT skip documentation** - Complete `COMPLETED.md` file

**⚠️ ANY deviation is considered an error.**

---

## 🎯 Expected Result

After completing all prompts, you should have:

```
✅ Week 1 Complete:
   ├── Mission Control Dashboard
   ├── Real-time health monitoring
   ├── Auto-refresh (60s)
   ├── Historical data tracking
   ├── Background jobs (Inngest)
   ├── Email alerts
   └── 95%+ reliability

📊 Stats:
   - 6 pages built
   - 10+ server actions
   - 15+ components
   - 4 Inngest jobs
   - 2 email templates
   - 20+ tests
```

**🎉 Week 1 Complete! Mission Control is 100% reliable!**

**Next:** Week 2 - User Management 👥
