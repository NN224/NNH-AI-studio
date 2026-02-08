import { Suspense } from "react";
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { checkSystemHealth } from "@/app/actions/admin/health-checks";
import { getUnresolvedAlerts } from "@/app/actions/admin/alerts";
import { SystemStatusCard } from "@/components/admin/system-status-card";
import { QuickStatsCard } from "@/components/admin/quick-stats-card";
import { AlertsCard } from "@/components/admin/alerts-card";
import { ActivityFeed } from "@/components/admin/activity-feed";
import { RefreshButton } from "@/components/admin/refresh-button";
import { AutoRefreshWrapper } from "@/components/admin/auto-refresh-wrapper";
import { AlertCircle, CheckCircle2 } from "lucide-react";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export default async function AdminMissionControl(): Promise<React.JSX.Element> {
  // Fetch all data in parallel
  const [healthResult, alertsResult, statsResult] = await Promise.all([
    checkSystemHealth({}),
    getUnresolvedAlerts({}),
    getQuickStats(),
  ]);

  const health = healthResult.success ? healthResult.data : null;
  const alerts = (alertsResult.success ? alertsResult.data : []) || [];
  const stats = statsResult;

  const overallStatus = health?.overall || "warning";
  const StatusIcon = overallStatus === "healthy" ? CheckCircle2 : AlertCircle;
  const statusColor = {
    healthy: "text-green-500",
    warning: "text-yellow-500",
    critical: "text-red-500",
  }[overallStatus];

  return (
    <AutoRefreshWrapper intervalSeconds={60}>
      <div className="space-y-6 p-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">
              Mission Control
            </h1>
            <p className="text-muted-foreground mt-1">
              نظرة شاملة على حالة النظام - آخر تحديث:{" "}
              {new Date().toLocaleTimeString("ar-AE")}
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
                    {overallStatus === "critical" &&
                      "🔴 مشكلة حرجة تحتاج تدخل فوري"}
                  </CardTitle>
                  <CardDescription>
                    درجة الصحة: {health?.score ?? 0}%
                  </CardDescription>
                </div>
              </div>
              <Badge
                variant={
                  overallStatus === "healthy" ? "default" : "destructive"
                }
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
    </AutoRefreshWrapper>
  );
}

interface QuickStats {
  totalUsers: number;
  totalLocations: number;
  totalReviews: number;
  totalAccounts: number;
  reviewsToday: number;
}

/**
 * Get quick stats for dashboard
 */
async function getQuickStats(): Promise<QuickStats> {
  const { db } = await import("@/lib/db");
  const { profiles, locations, reviews, googleAccounts } =
    await import("@/lib/db/schema");
  const { count, sql } = await import("drizzle-orm");

  const [usersCount, locationsCount, reviewsCount, accountsCount] =
    await Promise.all([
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
    .where(sql`${reviews.createdAt} >= ${todayStart.toISOString()}`);

  return {
    totalUsers: usersCount[0]?.count || 0,
    totalLocations: locationsCount[0]?.count || 0,
    totalReviews: reviewsCount[0]?.count || 0,
    totalAccounts: accountsCount[0]?.count || 0,
    reviewsToday: todayReviews[0]?.count || 0,
  };
}
