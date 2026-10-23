import {
  Activity,
  AlertCircle,
  CheckCircle,
  Database,
  Package,
  TrendingUp,
} from "lucide-react";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { useTranslations } from "next-intl";
import type { DashboardStats } from "./use-owner-stats";
import { getHealthColor } from "./owner-helpers";

interface OwnerQuickStatsGridProps {
  stats: DashboardStats;
}

export function OwnerQuickStatsGrid({
  stats,
}: OwnerQuickStatsGridProps): React.ReactElement {
  const t = useTranslations("owner");

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
      {/* System Health */}
      <Card>
        <CardHeader className="pb-2">
          <div className="flex items-center justify-between">
            <CardTitle className="text-sm font-medium">
              {t("system")}
            </CardTitle>
            <Activity className="h-4 w-4 text-muted-foreground" />
          </div>
        </CardHeader>
        <CardContent>
          <div className="flex items-center gap-2">
            {stats.systemHealth?.dbConnected === true ? (
              <CheckCircle className="h-5 w-5 text-green-500" />
            ) : (
              <AlertCircle className="h-5 w-5 text-red-500" />
            )}
            <span className="text-2xl font-bold">
              {stats.systemHealth?.dbConnected === true
                ? t("online")
                : t("offline")}
            </span>
          </div>
          <p className="text-xs text-muted-foreground mt-1">
            {t("db_latency", { ms: stats.systemHealth?.dbLatency ?? 0 })}
          </p>
        </CardContent>
      </Card>

      {/* Integrations */}
      <Card>
        <CardHeader className="pb-2">
          <div className="flex items-center justify-between">
            <CardTitle className="text-sm font-medium">
              {t("integrations")}
            </CardTitle>
            <Package className="h-4 w-4 text-muted-foreground" />
          </div>
        </CardHeader>
        <CardContent>
          <div
            className={`text-2xl font-bold ${getHealthColor(stats.integrations?.score ?? 0)}`}
          >
            {stats.integrations?.score ?? 0}%
          </div>
          <p className="text-xs text-muted-foreground mt-1">
            {t("integrations_online", {
              online: stats.integrations?.summary.online ?? 0,
              total: stats.integrations?.summary.total ?? 0,
            })}
          </p>
        </CardContent>
      </Card>

      {/* Data Integrity */}
      <Card>
        <CardHeader className="pb-2">
          <div className="flex items-center justify-between">
            <CardTitle className="text-sm font-medium">{t("data")}</CardTitle>
            <Database className="h-4 w-4 text-muted-foreground" />
          </div>
        </CardHeader>
        <CardContent>
          <div
            className={`text-2xl font-bold ${getHealthColor(stats.dataIntegrity?.score ?? 0)}`}
          >
            {stats.dataIntegrity?.score ?? 0}%
          </div>
          <p className="text-xs text-muted-foreground mt-1">
            {t("issues_found", {
              count: stats.dataIntegrity?.totalIssues ?? 0,
            })}
          </p>
        </CardContent>
      </Card>

      {/* Reviews Count */}
      <Card>
        <CardHeader className="pb-2">
          <div className="flex items-center justify-between">
            <CardTitle className="text-sm font-medium">
              {t("reviews")}
            </CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </div>
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold text-primary">
            {stats.dataIntegrity?.stats.totalReviews ?? 0}
          </div>
          <p className="text-xs text-muted-foreground mt-1">
            {t("total_synced_reviews")}
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
