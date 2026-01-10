# 🎯 Day 3: AI Agent Prompts - Mission Control Dashboard

**⚠️ CRITICAL:** These prompts are **100% strict**. Must be implemented **literally**.

**Source:** Based on `admin-dashboard-roadmap/week-1/day-03.md`

---

## 📋 PROMPT 1: Create Mission Control Page

**🚨 STRICT TASK:**

Create a new file exactly at: `app/(dashboard)/dashboard/admin/page.tsx`

**⚠️ NOTE:** Full code in `day-03.md`. Key requirements:

1. **Server Component** - Uses `async` function
2. **Fetch data in parallel** using `Promise.all()`
3. **Call actions:** `checkSystemHealth({})`, `getUnresolvedAlerts({})`, `getQuickStats()`
4. **Display components:** `SystemStatusCard`, `QuickStatsCard`, `AlertsCard`, `ActivityFeed`
5. **Add:** `export const dynamic = "force-dynamic"` and `export const revalidate = 0`

**Required imports:**

- `checkSystemHealth` from `@/app/actions/admin/health-checks`
- `getUnresolvedAlerts` from `@/app/actions/admin/alerts`
- All components from `@/components/admin/*`
- Icons from `lucide-react`

**⚠️ VERIFICATION:**

- ✅ File is a Server Component (async function)
- ✅ Uses `Promise.all()` for parallel data fetching
- ✅ All components are imported correctly
- ✅ TypeScript compiles without errors

---

## 📋 PROMPT 2: Create System Status Card Component

**🚨 STRICT TASK:**

Create a new file exactly at: `components/admin/system-status-card.tsx`

**Complete exact code required:**

```typescript
"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { CheckCircle2, AlertCircle, XCircle, Clock } from "lucide-react";
import type { HealthCheckResult } from "@/app/actions/admin/types";

interface SystemStatusCardProps {
  checks: HealthCheckResult[];
}

export function SystemStatusCard({ checks }: SystemStatusCardProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Clock className="h-5 w-5" />
          System Components Status
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {checks.length === 0 && (
            <p className="text-muted-foreground text-center py-8">
              No health checks available
            </p>
          )}

          {checks.map((check) => (
            <ComponentStatus key={check.component} check={check} />
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

function ComponentStatus({ check }: { check: HealthCheckResult }) {
  const Icon = {
    healthy: CheckCircle2,
    warning: AlertCircle,
    critical: XCircle,
  }[check.status];

  const iconColor = {
    healthy: "text-green-500",
    warning: "text-yellow-500",
    critical: "text-red-500",
  }[check.status];

  const badgeVariant = {
    healthy: "default" as const,
    warning: "secondary" as const,
    critical: "destructive" as const,
  }[check.status];

  return (
    <div className="flex items-center justify-between p-3 border rounded-lg">
      <div className="flex items-center gap-3">
        <Icon className={`h-5 w-5 ${iconColor}`} />
        <div>
          <p className="font-medium">{check.component}</p>
          <p className="text-sm text-muted-foreground">{check.message}</p>
        </div>
      </div>
      <div className="flex items-center gap-3">
        {check.responseTime && (
          <span className="text-sm text-muted-foreground">
            {check.responseTime}ms
          </span>
        )}
        <Badge variant={badgeVariant}>
          {check.status.toUpperCase()}
        </Badge>
      </div>
    </div>
  );
}
```

**⚠️ VERIFICATION:**

- ✅ Component is Client Component (`"use client"`)
- ✅ Uses correct types from `@/app/actions/admin/types`
- ✅ Icons match status (green/yellow/red)
- ✅ TypeScript compiles without errors

---

## 📋 PROMPT 3: Create Quick Stats Card Component

**🚨 STRICT TASK:**

Create a new file exactly at: `components/admin/quick-stats-card.tsx`

**⚠️ NOTE:** Full code in `day-03.md` Task 3. Must include:

- `Users`, `MapPin`, `Star`, `Activity`, `TrendingUp` icons from `lucide-react`
- Display: `totalUsers`, `totalLocations`, `totalReviews`, `totalAccounts`, `reviewsToday`
- Each stat has icon, label, value, and optional badge

---

## 📋 PROMPT 4: Create Alerts Card Component

**🚨 STRICT TASK:**

Create a new file exactly at: `components/admin/alerts-card.tsx`

**⚠️ NOTE:** Full code in `day-03.md` Task 4. Must include:

- Client Component (`"use client"`)
- Uses `resolveAlert` action with `useServerAction` hook
- Displays unresolved alerts with severity badges
- "Resolve" button that calls `resolveAlert({ alertId })`
- Shows "No active alerts" when empty

---

## 📋 PROMPT 5: Create Refresh Button Component

**🚨 STRICT TASK:**

Create a new file exactly at: `components/admin/refresh-button.tsx`

**Complete exact code required:**

```typescript
"use client";

import { Button } from "@/components/ui/button";
import { RefreshCw } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";

export function RefreshButton() {
  const router = useRouter();
  const [isRefreshing, setIsRefreshing] = useState(false);

  const handleRefresh = async () => {
    setIsRefreshing(true);
    router.refresh();
    setTimeout(() => setIsRefreshing(false), 1000);
  };

  return (
    <Button
      onClick={handleRefresh}
      disabled={isRefreshing}
      variant="outline"
      size="sm"
    >
      <RefreshCw className={`h-4 w-4 mr-2 ${isRefreshing ? "animate-spin" : ""}`} />
      Refresh
    </Button>
  );
}
```

---

## 📋 PROMPT 6: Create Admin Layout

**🚨 STRICT TASK:**

Create a new file exactly at: `app/(dashboard)/dashboard/admin/layout.tsx`

**⚠️ NOTE:** Full code in `day-03.md` Task 6. Must include:

- **Owner verification:** `if (!isOwnerEmail(userEmail)) redirect("/dashboard")`
- **Sidebar navigation** with links: Dashboard, Users, Revenue, AI, Settings
- **Use Icons:** `LayoutDashboard`, `Users`, `DollarSign`, `Bot`, `Settings` from `lucide-react`

---

## ✅ FINAL VERIFICATION CHECKLIST

- [ ] **Task 1:** `app/(dashboard)/dashboard/admin/page.tsx` exists and fetches data correctly
- [ ] **Task 2:** `components/admin/system-status-card.tsx` displays health checks
- [ ] **Task 3:** `components/admin/quick-stats-card.tsx` displays stats
- [ ] **Task 4:** `components/admin/alerts-card.tsx` displays and resolves alerts
- [ ] **Task 5:** `components/admin/refresh-button.tsx` refreshes page data
- [ ] **Task 6:** `app/(dashboard)/dashboard/admin/layout.tsx` has owner verification and sidebar
- [ ] **Owner check:** Layout redirects non-owners to `/dashboard`
- [ ] **TypeScript:** No type errors
- [ ] **UI:** Dashboard looks professional and responsive

---

## 🚨 STRICT RULES

1. **DO NOT skip owner verification** - Layout MUST check `isOwnerEmail()`
2. **DO NOT use Client Components unnecessarily** - Only use `"use client"` when needed
3. **DO NOT fetch data sequentially** - Use `Promise.all()` for parallel fetching
4. **DO NOT hardcode values** - Use props and data from actions
5. **DO NOT skip error handling** - Handle `success: false` cases from actions

**⚠️ ANY deviation is considered an error.**

---

**🎉 Ready for Day 4 → Real-time Health Monitoring**
