import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { db } from "@/lib/db";
import { systemHealthLogs } from "@/lib/db/schema";
import { desc, sql } from "drizzle-orm";
import { HealthHistoryChart } from "@/components/admin/health-history-chart";
import { HealthLogTable } from "@/components/admin/health-log-table";
import { ArrowRight } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function HealthHistoryPage(): Promise<React.JSX.Element> {
  // Get last 100 health checks
  const logs = await db
    .select()
    .from(systemHealthLogs)
    .orderBy(desc(systemHealthLogs.checkedAt))
    .limit(100);

  // Get stats by component
  const statsByComponent = await db
    .select({
      component: systemHealthLogs.checkType,
      avgResponseTime: sql<number>`AVG(${systemHealthLogs.responseTime})`,
      totalChecks: sql<number>`COUNT(*)`,
      healthyCount: sql<number>`COUNT(*) FILTER (WHERE ${systemHealthLogs.status} = 'healthy')`,
      warningCount: sql<number>`COUNT(*) FILTER (WHERE ${systemHealthLogs.status} = 'warning')`,
      criticalCount: sql<number>`COUNT(*) FILTER (WHERE ${systemHealthLogs.status} = 'critical')`,
    })
    .from(systemHealthLogs)
    .groupBy(systemHealthLogs.checkType);

  return (
    <div className="space-y-6 p-6">
      <div>
        <h1 className="text-3xl font-bold">Health History</h1>
        <p className="text-muted-foreground">Last 100 health checks</p>
      </div>

      {/* Stats Cards */}
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
        {statsByComponent.map((stat) => (
          <Link
            key={stat.component}
            href={`/dashboard/admin/health/${stat.component}`}
            className="transition-transform hover:scale-105"
          >
            <Card className="cursor-pointer hover:shadow-lg">
              <CardHeader>
                <CardTitle className="text-sm flex items-center justify-between">
                  {stat.component}
                  <ArrowRight className="h-4 w-4" />
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span>Healthy:</span>
                    <span className="font-bold text-green-500">
                      {stat.healthyCount}
                    </span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span>Warning:</span>
                    <span className="font-bold text-yellow-500">
                      {stat.warningCount}
                    </span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span>Critical:</span>
                    <span className="font-bold text-red-500">
                      {stat.criticalCount}
                    </span>
                  </div>
                  {stat.avgResponseTime && (
                    <div className="flex justify-between text-sm pt-2 border-t">
                      <span>Avg Time:</span>
                      <span className="font-bold">
                        {Math.round(stat.avgResponseTime)}ms
                      </span>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>

      {/* Chart */}
      <HealthHistoryChart logs={logs} />

      {/* Table */}
      <HealthLogTable logs={logs} />
    </div>
  );
}
