import { Suspense } from "react";
import { notFound } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { db } from "@/lib/db";
import { systemHealthLogs } from "@/lib/db/schema";
import { desc, eq, gte, sql } from "drizzle-orm";
import {
  CheckCircle2,
  XCircle,
  AlertCircle,
  Clock,
  Activity,
  TrendingUp,
} from "lucide-react";

interface ComponentDetailPageProps {
  params: {
    component: string;
  };
}

const VALID_COMPONENTS = ["database", "google_api", "ai", "inngest"];

async function getComponentStats(component: string) {
  const sevenDaysAgo = new Date();
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

  // Get all logs for this component in the last 7 days
  const logs = await db
    .select()
    .from(systemHealthLogs)
    .where(
      sql`${systemHealthLogs.checkType} = ${component} AND ${systemHealthLogs.checkedAt} >= ${sevenDaysAgo.toISOString()}`,
    )
    .orderBy(desc(systemHealthLogs.checkedAt))
    .limit(100);

  if (logs.length === 0) {
    return null;
  }

  // Calculate statistics
  const totalChecks = logs.length;
  const healthyChecks = logs.filter((log) => log.status === "healthy").length;
  const warningChecks = logs.filter((log) => log.status === "warning").length;
  const criticalChecks = logs.filter((log) => log.status === "critical").length;
  const uptimePercent = ((healthyChecks / totalChecks) * 100).toFixed(2);

  // Calculate average response time
  const responseTimes = logs
    .map((log) => log.responseTime)
    .filter((time): time is number => time !== null);
  const avgResponseTime =
    responseTimes.length > 0
      ? (
          responseTimes.reduce((sum, time) => sum + time, 0) /
          responseTimes.length
        ).toFixed(0)
      : null;

  // Get recent 20 logs
  const recentLogs = logs.slice(0, 20);

  return {
    totalChecks,
    healthyChecks,
    warningChecks,
    criticalChecks,
    uptimePercent,
    avgResponseTime,
    recentLogs,
    latestStatus: logs[0].status,
  };
}

function getComponentName(component: string): string {
  const names: Record<string, string> = {
    database: "Database",
    google_api: "Google API",
    ai: "AI Services",
    inngest: "Inngest",
  };
  return names[component] || component;
}

function getStatusIcon(status: string) {
  switch (status) {
    case "healthy":
      return <CheckCircle2 className="h-5 w-5 text-green-500" />;
    case "warning":
      return <AlertCircle className="h-5 w-5 text-yellow-500" />;
    case "critical":
      return <XCircle className="h-5 w-5 text-red-500" />;
    default:
      return <Clock className="h-5 w-5 text-gray-500" />;
  }
}

function getStatusBadge(status: string) {
  switch (status) {
    case "healthy":
      return <Badge className="bg-green-500">Healthy</Badge>;
    case "warning":
      return <Badge variant="secondary">Warning</Badge>;
    case "critical":
      return <Badge variant="destructive">Critical</Badge>;
    default:
      return <Badge variant="outline">Unknown</Badge>;
  }
}

export default async function ComponentDetailPage({
  params,
}: ComponentDetailPageProps) {
  const component = params.component;

  // Validate component name
  if (!VALID_COMPONENTS.includes(component)) {
    notFound();
  }

  const stats = await getComponentStats(component);

  if (!stats) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">
            {getComponentName(component)}
          </h1>
          <p className="text-muted-foreground">Component health details</p>
        </div>
        <Card>
          <CardContent className="pt-6">
            <p className="text-center text-muted-foreground">
              No health check data available for the last 7 days.
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <div className="flex items-center gap-3">
          <h1 className="text-3xl font-bold tracking-tight">
            {getComponentName(component)}
          </h1>
          {getStatusBadge(stats.latestStatus)}
        </div>
        <p className="text-muted-foreground">
          Health monitoring for the last 7 days
        </p>
      </div>

      {/* Statistics Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Uptime</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.uptimePercent}%</div>
            <p className="text-xs text-muted-foreground">
              {stats.healthyChecks} of {stats.totalChecks} checks healthy
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Avg Response Time
            </CardTitle>
            <Clock className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {stats.avgResponseTime ? `${stats.avgResponseTime}ms` : "N/A"}
            </div>
            <p className="text-xs text-muted-foreground">
              Average across all checks
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Checks</CardTitle>
            <Activity className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.totalChecks}</div>
            <p className="text-xs text-muted-foreground">Last 7 days</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Issues</CardTitle>
            <AlertCircle className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {stats.warningChecks + stats.criticalChecks}
            </div>
            <p className="text-xs text-muted-foreground">
              {stats.warningChecks} warnings, {stats.criticalChecks} critical
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Recent Checks Table */}
      <Card>
        <CardHeader>
          <CardTitle>Recent Health Checks</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="relative overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="text-xs uppercase bg-muted">
                <tr>
                  <th scope="col" className="px-6 py-3">
                    Status
                  </th>
                  <th scope="col" className="px-6 py-3">
                    Timestamp
                  </th>
                  <th scope="col" className="px-6 py-3">
                    Response Time
                  </th>
                  <th scope="col" className="px-6 py-3">
                    Message
                  </th>
                </tr>
              </thead>
              <tbody>
                {stats.recentLogs.map((log) => (
                  <tr key={log.id} className="border-b">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2">
                        {getStatusIcon(log.status)}
                        <span className="capitalize">{log.status}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      {new Date(log.checkedAt).toLocaleString()}
                    </td>
                    <td className="px-6 py-4">
                      {log.responseTime ? `${log.responseTime}ms` : "N/A"}
                    </td>
                    <td className="px-6 py-4">
                      <span className="text-muted-foreground">
                        {log.errorMessage || "No message"}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
