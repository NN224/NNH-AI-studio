# 📅 Day 3: Mission Control Dashboard (Main Page)

**التاريخ:** أسبوع 1 - يوم 3  
**المدة المتوقعة:** 6-8 ساعات  
**الأولوية:** 🔴 Critical

---

## 🎯 الأهداف

بنهاية هذا اليوم، راح يكون عندك:

- ✅ Mission Control Dashboard - صفحة واحدة شاملة
- ✅ Real-time system status indicators
- ✅ Quick stats (Users, Revenue, AI usage)
- ✅ Unresolved alerts display
- ✅ Clean, professional UI

---

## 📋 المهام التفصيلية

### ✅ Task 1: Create Mission Control Page (2 ساعات)

**الملف:** `app/(dashboard)/dashboard/admin/page.tsx`

```typescript
import { Suspense } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { checkSystemHealth } from "@/app/actions/admin/health-checks";
import { getUnresolvedAlerts } from "@/app/actions/admin/alerts";
import { SystemStatusCard } from "@/components/admin/system-status-card";
import { QuickStatsCard } from "@/components/admin/quick-stats-card";
import { AlertsCard } from "@/components/admin/alerts-card";
import { ActivityFeed } from "@/components/admin/activity-feed";
import { RefreshButton } from "@/components/admin/refresh-button";
import { Activity, AlertCircle, CheckCircle2, TrendingUp } from "lucide-react";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export default async function AdminMissionControl() {
  // Fetch all data in parallel
  const [healthResult, alertsResult, statsResult] = await Promise.all([
    checkSystemHealth({}),
    getUnresolvedAlerts({}),
    getQuickStats(),
  ]);

  const health = healthResult.success ? healthResult.data : null;
  const alerts = alertsResult.success ? alertsResult.data : [];
  const stats = statsResult;

  const overallStatus = health?.overall || "warning";
  const StatusIcon = overallStatus === "healthy" ? CheckCircle2 : AlertCircle;
  const statusColor = {
    healthy: "text-green-500",
    warning: "text-yellow-500",
    critical: "text-red-500",
  }[overallStatus];

  return (
    <div className="space-y-6 p-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Mission Control</h1>
          <p className="text-muted-foreground mt-1">
            نظرة شاملة على حالة النظام - آخر تحديث: {new Date().toLocaleTimeString("ar-AE")}
          </p>
        </div>
        <RefreshButton />
      </div>

      {/* Overall Status Banner */}
      <Card className="border-2">
        <CardHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <StatusIcon className={`h-8 w-8 ${statusColor}`} />
              <div>
                <CardTitle className="text-2xl">
                  {overallStatus === "healthy" && "كل شيء يعمل بشكل ممتاز"}
                  {overallStatus === "warning" && "تحذير: بحاجة للانتباه"}
                  {overallStatus === "critical" && "🔴 مشكلة حرجة تحتاج تدخل فوري"}
                </CardTitle>
                <CardDescription>
                  درجة الصحة: {health?.score || 0}%
                </CardDescription>
              </div>
            </div>
            <Badge
              variant={overallStatus === "healthy" ? "default" : "destructive"}
              className="text-lg px-4 py-2"
            >
              {overallStatus === "healthy" ? "✅ ALL GOOD" : "⚠️ ATTENTION"}
            </Badge>
          </div>
        </CardHeader>
      </Card>

      {/* Main Grid */}
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {/* System Status */}
        <div className="lg:col-span-2">
          <SystemStatusCard checks={health?.checks || []} />
        </div>

        {/* Quick Stats */}
        <QuickStatsCard stats={stats} />
      </div>

      {/* Secondary Grid */}
      <div className="grid gap-6 md:grid-cols-2">
        {/* Unresolved Alerts */}
        <AlertsCard alerts={alerts} />

        {/* Recent Activity */}
        <Suspense fallback={<Skeleton className="h-[400px]" />}>
          <ActivityFeed />
        </Suspense>
      </div>
    </div>
  );
}

/**
 * Get quick stats for dashboard
 */
async function getQuickStats() {
  const { db } = await import("@/lib/db");
  const { profiles, locations, reviews, googleAccounts } = await import("@/lib/db/schema");
  const { count, sql } = await import("drizzle-orm");

  const [usersCount, locationsCount, reviewsCount, accountsCount] = await Promise.all([
    db.select({ count: count() }).from(profiles),
    db.select({ count: count() }).from(locations),
    db.select({ count: count() }).from(reviews),
    db.select({ count: count() }).from(googleAccounts),
  ]);

  // Get today's reviews
  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);

  const todayReviews = await db
    .select({ count: count() })
    .from(reviews)
    .where(sql`${reviews.createdAt} >= ${todayStart}`);

  return {
    totalUsers: usersCount[0]?.count || 0,
    totalLocations: locationsCount[0]?.count || 0,
    totalReviews: reviewsCount[0]?.count || 0,
    totalAccounts: accountsCount[0]?.count || 0,
    reviewsToday: todayReviews[0]?.count || 0,
  };
}
```

---

### ✅ Task 2: System Status Card Component (1.5 ساعات)

**الملف:** `components/admin/system-status-card.tsx`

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

---

### ✅ Task 3: Quick Stats Card Component (1 ساعة)

**الملف:** `components/admin/quick-stats-card.tsx`

```typescript
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Users, MapPin, Star, Activity, TrendingUp } from "lucide-react";

interface QuickStatsCardProps {
  stats: {
    totalUsers: number;
    totalLocations: number;
    totalReviews: number;
    totalAccounts: number;
    reviewsToday: number;
  };
}

export function QuickStatsCard({ stats }: QuickStatsCardProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Activity className="h-5 w-5" />
          Quick Stats
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          <StatItem
            icon={Users}
            label="Total Users"
            value={stats.totalUsers}
            color="text-blue-500"
          />
          <StatItem
            icon={MapPin}
            label="Total Locations"
            value={stats.totalLocations}
            color="text-purple-500"
          />
          <StatItem
            icon={Star}
            label="Total Reviews"
            value={stats.totalReviews}
            color="text-yellow-500"
          />
          <StatItem
            icon={TrendingUp}
            label="Reviews Today"
            value={stats.reviewsToday}
            color="text-green-500"
            badge="Today"
          />
        </div>
      </CardContent>
    </Card>
  );
}

function StatItem({
  icon: Icon,
  label,
  value,
  color,
  badge,
}: {
  icon: any;
  label: string;
  value: number;
  color: string;
  badge?: string;
}) {
  return (
    <div className="flex items-center justify-between p-3 border rounded-lg">
      <div className="flex items-center gap-3">
        <div className={`p-2 rounded-lg bg-muted ${color}`}>
          <Icon className="h-5 w-5" />
        </div>
        <div>
          <p className="text-sm text-muted-foreground">{label}</p>
          <p className="text-2xl font-bold">{value.toLocaleString()}</p>
        </div>
      </div>
      {badge && (
        <span className="text-xs bg-muted px-2 py-1 rounded">{badge}</span>
      )}
    </div>
  );
}
```

---

### ✅ Task 4: Alerts Card Component (1 ساعة)

**الملف:** `components/admin/alerts-card.tsx`

```typescript
"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { AlertCircle, CheckCircle } from "lucide-react";
import { resolveAlert } from "@/app/actions/admin/alerts";
import { useServerAction } from "@/hooks/use-server-action";
import { useRouter } from "next/navigation";

interface Alert {
  id: string;
  severity: "info" | "warning" | "critical";
  component: string;
  message: string;
  createdAt: Date;
}

interface AlertsCardProps {
  alerts: Alert[];
}

export function AlertsCard({ alerts }: AlertsCardProps) {
  const router = useRouter();
  const { execute: resolve, isPending } = useServerAction(resolveAlert, {
    successMessage: "Alert resolved",
    onSuccess: () => router.refresh(),
  });

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <AlertCircle className="h-5 w-5" />
          Unresolved Alerts ({alerts.length})
        </CardTitle>
      </CardHeader>
      <CardContent>
        {alerts.length === 0 ? (
          <div className="text-center py-8">
            <CheckCircle className="h-12 w-12 text-green-500 mx-auto mb-3" />
            <p className="text-muted-foreground">No active alerts</p>
          </div>
        ) : (
          <div className="space-y-3">
            {alerts.slice(0, 5).map((alert) => (
              <div
                key={alert.id}
                className="flex items-start justify-between p-3 border rounded-lg"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <Badge
                      variant={
                        alert.severity === "critical" ? "destructive" : "secondary"
                      }
                    >
                      {alert.severity}
                    </Badge>
                    <span className="text-sm font-medium">{alert.component}</span>
                  </div>
                  <p className="text-sm text-muted-foreground">{alert.message}</p>
                  <p className="text-xs text-muted-foreground">
                    {new Date(alert.createdAt).toLocaleString("ar-AE")}
                  </p>
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => resolve({ alertId: alert.id })}
                  disabled={isPending}
                >
                  Resolve
                </Button>
              </div>
            ))}
            {alerts.length > 5 && (
              <p className="text-sm text-muted-foreground text-center pt-2">
                +{alerts.length - 5} more alerts
              </p>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
```

---

### ✅ Task 5: Refresh Button Component (0.5 ساعة)

**الملف:** `components/admin/refresh-button.tsx`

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

### ✅ Task 6: Update Admin Layout (1 ساعة)

**الملف:** `app/(dashboard)/dashboard/admin/layout.tsx`

```typescript
import { redirect } from "next/navigation";
import { auth } from "@clerk/nextjs/server";
import { isOwnerEmail } from "@/lib/config/owner";
import { LayoutDashboard, Users, DollarSign, Bot, Settings } from "lucide-react";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { userId } = await auth();

  if (!userId) {
    redirect("/sign-in");
  }

  // Get user email
  const { currentUser } = await auth();
  const userEmail = currentUser?.emailAddresses?.[0]?.emailAddress;

  // Check if owner
  if (!isOwnerEmail(userEmail)) {
    redirect("/dashboard");
  }

  return (
    <div className="flex min-h-screen">
      {/* Sidebar */}
      <aside className="w-64 border-r bg-muted/40">
        <div className="p-6">
          <h2 className="text-lg font-semibold">Admin Panel</h2>
          <p className="text-sm text-muted-foreground">Mission Control</p>
        </div>
        <nav className="space-y-1 px-3">
          <NavLink href="/dashboard/admin" icon={LayoutDashboard}>
            Dashboard
          </NavLink>
          <NavLink href="/dashboard/admin/users" icon={Users}>
            Users
          </NavLink>
          <NavLink href="/dashboard/admin/revenue" icon={DollarSign}>
            Revenue
          </NavLink>
          <NavLink href="/dashboard/admin/ai" icon={Bot}>
            AI Usage
          </NavLink>
          <NavLink href="/dashboard/admin/settings" icon={Settings}>
            Settings
          </NavLink>
        </nav>
      </aside>

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto">{children}</main>
    </div>
  );
}

function NavLink({
  href,
  icon: Icon,
  children,
}: {
  href: string;
  icon: any;
  children: React.ReactNode;
}) {
  return (
    <a
      href={href}
      className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors hover:bg-accent"
    >
      <Icon className="h-4 w-4" />
      {children}
    </a>
  );
}
```

---

## ✅ Checklist - تأكد قبل ما تخلص اليوم:

- [ ] **Main page created:** `/dashboard/admin/page.tsx` شغّال
- [ ] **Components created:** كل الـ components موجودة
- [ ] **Data fetching:** Server Components تجلب البيانات بشكل صحيح
- [ ] **UI polished:** الـ Dashboard يبدو احترافي
- [ ] **Responsive:** يشتغل على mobile/tablet/desktop
- [ ] **Refresh working:** زر Refresh يحدّث البيانات
- [ ] **No errors:** ما في TypeScript أو runtime errors

---

## 🎯 النتيجة المتوقعة

```
✅ Mission Control Dashboard:
   - Overall system status banner
   - Component health checks
   - Quick stats (Users, Locations, Reviews)
   - Unresolved alerts
   - Recent activity feed
   - Auto-refresh capability
```

**🎉 ممتاز! جاهز لـ Day 4 → Real-time Health Monitoring**
