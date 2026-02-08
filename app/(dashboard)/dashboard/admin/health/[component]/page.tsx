import { notFound, redirect } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { db } from "@/lib/db";
import { systemHealthLogs } from "@/lib/db/schema";
import { createClient } from "@/lib/supabase/server";
import { isOwnerEmail } from "@/lib/config/owner";
import { desc, sql } from "drizzle-orm";
import {
  CheckCircle2,
  XCircle,
  AlertCircle,
  Clock,
  Activity,
  TrendingUp,
} from "lucide-react";
import { getTranslations } from "next-intl/server";

/** Allowed health component slugs for the detail page */
export const VALID_COMPONENTS = [
  "database",
  "google_api",
  "ai",
  "inngest",
] as const;

/** Number of days of health data to include in stats */
const HEALTH_DAYS_LOOKBACK = 7;

/** Max number of log rows to fetch for stats calculation */
const MAX_LOGS_QUERY = 100;

/** Number of recent log rows to show in the table */
const RECENT_LOGS_DISPLAY = 20;

/** Health check status values */
const HEALTH_STATUS_HEALTHY = "healthy";
const HEALTH_STATUS_WARNING = "warning";
const HEALTH_STATUS_CRITICAL = "critical";

type HealthLog = typeof systemHealthLogs.$inferSelect;

interface ComponentStats {
  totalChecks: number;
  healthyChecks: number;
  warningChecks: number;
  criticalChecks: number;
  uptimePercent: string;
  avgResponseTime: string | null;
  recentLogs: HealthLog[];
  latestStatus: HealthLog["status"];
}

const hasValue = (value: string | null | undefined): value is string =>
  value !== null && value !== undefined && value.trim() !== "";

interface ComponentDetailPageProps {
  params: Promise<{
    component: string;
  }>;
}

async function getComponentStats(
  component: string,
): Promise<ComponentStats | null> {
  const lookbackStart = new Date();
  lookbackStart.setDate(lookbackStart.getDate() - HEALTH_DAYS_LOOKBACK);

  const logs = await db
    .select()
    .from(systemHealthLogs)
    .where(
      sql`${systemHealthLogs.checkType} = ${component} AND ${systemHealthLogs.checkedAt} >= ${lookbackStart.toISOString()}`,
    )
    .orderBy(desc(systemHealthLogs.checkedAt))
    .limit(MAX_LOGS_QUERY);

  if (logs.length === 0) {
    return null;
  }

  const totalChecks = logs.length;
  const healthyChecks = logs.filter(
    (log) => log.status === HEALTH_STATUS_HEALTHY,
  ).length;
  const warningChecks = logs.filter(
    (log) => log.status === HEALTH_STATUS_WARNING,
  ).length;
  const criticalChecks = logs.filter(
    (log) => log.status === HEALTH_STATUS_CRITICAL,
  ).length;
  const uptimePercent = ((healthyChecks / totalChecks) * 100).toFixed(2);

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

  const recentLogs = logs.slice(0, RECENT_LOGS_DISPLAY);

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

function getStatusIcon(status: string): React.JSX.Element {
  switch (status) {
    case HEALTH_STATUS_HEALTHY:
      return <CheckCircle2 className="h-5 w-5 text-green-500" />;
    case HEALTH_STATUS_WARNING:
      return <AlertCircle className="h-5 w-5 text-yellow-500" />;
    case HEALTH_STATUS_CRITICAL:
      return <XCircle className="h-5 w-5 text-red-500" />;
    default:
      return <Clock className="h-5 w-5 text-gray-500" />;
  }
}

export async function ComponentDetailPage({
  params,
}: ComponentDetailPageProps): Promise<React.JSX.Element> {
  const supabase = await createClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    redirect("/sign-in");
  }

  const userEmail = user.email ?? null;
  if (!hasValue(userEmail) || !isOwnerEmail(userEmail)) {
    redirect("/dashboard");
  }

  const { component } = await params;
  const t = await getTranslations("admin.health");
  const getStatusBadge = (status: string): React.JSX.Element => {
    switch (status) {
      case HEALTH_STATUS_HEALTHY:
        return <Badge className="bg-green-500">{t("status.healthy")}</Badge>;
      case HEALTH_STATUS_WARNING:
        return <Badge variant="secondary">{t("status.warning")}</Badge>;
      case HEALTH_STATUS_CRITICAL:
        return <Badge variant="destructive">{t("status.critical")}</Badge>;
      default:
        return <Badge variant="outline">{t("status.unknown")}</Badge>;
    }
  };

  const componentKey = VALID_COMPONENTS.includes(
    component as (typeof VALID_COMPONENTS)[number],
  )
    ? (component as (typeof VALID_COMPONENTS)[number])
    : null;
  if (componentKey === null) {
    notFound();
  }
  const stats = await getComponentStats(componentKey);

  if (!stats) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">
            {getComponentName(componentKey)}
          </h1>
          <p className="text-muted-foreground">{t("componentHealthDetails")}</p>
        </div>
        <Card>
          <CardContent className="pt-6">
            <p className="text-center text-muted-foreground">
              {t("noHealthCheckData", { days: HEALTH_DAYS_LOOKBACK })}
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
            {getComponentName(componentKey)}
          </h1>
          {getStatusBadge(stats.latestStatus)}
        </div>
        <p className="text-muted-foreground">
          {t("healthMonitoring", { days: HEALTH_DAYS_LOOKBACK })}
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
              {stats.avgResponseTime === null
                ? "N/A"
                : `${stats.avgResponseTime}ms`}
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
            <p className="text-xs text-muted-foreground">
              Last {HEALTH_DAYS_LOOKBACK} days
            </p>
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
                      {log.responseTime === null ||
                      log.responseTime === undefined
                        ? "N/A"
                        : `${log.responseTime}ms`}
                    </td>
                    <td className="px-6 py-4">
                      <span className="text-muted-foreground">
                        {log.errorMessage === null ||
                        log.errorMessage === undefined ||
                        log.errorMessage.trim() === ""
                          ? "No message"
                          : log.errorMessage}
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

// Next.js page component must be a default export
// See AGENTS.md "No default exports" rule for exception details
export default ComponentDetailPage;
