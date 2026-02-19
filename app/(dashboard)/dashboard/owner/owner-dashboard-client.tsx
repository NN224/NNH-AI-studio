"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import {
  checkSystemHealthAction,
  checkIntegrationsAction,
  checkDataIntegrityAction,
  type SimpleSystemHealthResult,
  type IntegrationsResult,
  type DataIntegrityResult,
} from "@/app/actions/owner/owner-health";
import {
  Activity,
  AlertCircle,
  CheckCircle,
  Code2,
  Database,
  Globe,
  Package,
  RefreshCw,
  Server,
  Shield,
  TrendingUp,
  Users,
  Zap,
  ExternalLink,
} from "lucide-react";
import Link from "next/link";
import { useState, useCallback, useTransition } from "react";
import { useTranslations } from "next-intl";
import { logError } from "@/lib/logger";

export interface DashboardStats {
  systemHealth: SimpleSystemHealthResult | null;
  integrations: IntegrationsResult | null;
  dataIntegrity: DataIntegrityResult | null;
}

interface OwnerDashboardClientProps {
  initialStats: DashboardStats;
}

export function OwnerDashboardClient({
  initialStats,
}: OwnerDashboardClientProps): React.ReactElement {
  const t = useTranslations("owner");
  const [stats, setStats] = useState<DashboardStats>(initialStats);
  const [isPending, startTransition] = useTransition();

  const fetchAllStats = useCallback(() => {
    startTransition(async () => {
      try {
        const [healthRes, integrationsRes, dataRes] = await Promise.all([
          checkSystemHealthAction({}),
          checkIntegrationsAction({}),
          checkDataIntegrityAction({}),
        ]);

        setStats({
          systemHealth: healthRes.success ? (healthRes.data ?? null) : null,
          integrations: integrationsRes.success
            ? (integrationsRes.data ?? null)
            : null,
          dataIntegrity: dataRes.success ? (dataRes.data ?? null) : null,
        });
      } catch (error) {
        logError("[OwnerDashboard] Error fetching stats:", error);
      }
    });
  }, []);

  const getOverallHealth = (): number => {
    const scores: number[] = [];
    if (stats.integrations !== null && stats.integrations !== undefined)
      scores.push(stats.integrations.score);
    if (stats.dataIntegrity !== null && stats.dataIntegrity !== undefined)
      scores.push(stats.dataIntegrity.score);
    if (stats.systemHealth?.dbConnected === true) scores.push(100);

    if (scores.length === 0) return 0;
    return Math.round(scores.reduce((a, b) => a + b, 0) / scores.length);
  };

  const overallHealth = getOverallHealth();

  const getHealthColor = (score: number): string => {
    if (score >= 90) return "text-green-500";
    if (score >= 70) return "text-yellow-500";
    return "text-red-500";
  };

  const getHealthBadge = (
    score: number,
  ): {
    variant: "default" | "secondary" | "destructive";
    textKey: string;
  } => {
    if (score >= 90) return { variant: "default" as const, textKey: "healthy" };
    if (score >= 70)
      return { variant: "secondary" as const, textKey: "warning" };
    return { variant: "destructive" as const, textKey: "critical" };
  };

  const quickActions = [
    {
      titleKey: "system_health",
      href: "/dashboard/owner/health",
      icon: Activity,
      color: "text-blue-500",
    },
    {
      titleKey: "data_integrity",
      href: "/dashboard/owner/data",
      icon: Database,
      color: "text-green-500",
    },
    {
      titleKey: "google_tests",
      href: "/dashboard/owner/diagnostics/google",
      icon: Globe,
      color: "text-purple-500",
    },
    {
      titleKey: "ai_tests",
      href: "/dashboard/owner/diagnostics/ai",
      icon: Zap,
      color: "text-orange-500",
    },
  ];

  const externalLinks = [
    {
      title: "Supabase",
      href: "https://supabase.com/dashboard",
      icon: Database,
    },
    { title: "Railway", href: "https://railway.app/dashboard", icon: Server },
    { title: "Inngest", href: "https://app.inngest.com", icon: Zap },
    { title: "Upstash", href: "https://console.upstash.com", icon: Globe },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">
            {t("admin_dashboard")}
          </h1>
          <p className="text-muted-foreground">{t("system_overview_desc")}</p>
        </div>
        <Button onClick={fetchAllStats} variant="outline" disabled={isPending}>
          <RefreshCw
            className={`h-4 w-4 mr-2 ${isPending ? "animate-spin" : ""}`}
          />
          {t("refresh_all")}
        </Button>
      </div>

      {/* Overall Health Score */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>{t("overall_system_health")}</CardTitle>
              <CardDescription>{t("combined_health_score")}</CardDescription>
            </div>
            <Badge variant={getHealthBadge(overallHealth).variant}>
              {t(getHealthBadge(overallHealth).textKey)}
            </Badge>
          </div>
        </CardHeader>
        <CardContent>
          <div className="flex items-center gap-6">
            <div
              className={`text-5xl font-bold ${getHealthColor(overallHealth)}`}
            >
              {overallHealth}%
            </div>
            <Progress value={overallHealth} className="flex-1 h-3" />
          </div>
        </CardContent>
      </Card>

      {/* Quick Stats */}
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

      {/* Quick Actions & External Links */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Quick Actions */}
        <Card>
          <CardHeader>
            <CardTitle>{t("quick_actions")}</CardTitle>
            <CardDescription>{t("quick_actions_desc")}</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 gap-3">
              {quickActions.map((action, i) => (
                <Link key={i} href={action.href}>
                  <Button
                    variant="outline"
                    className="w-full h-20 flex-col gap-2 hover:border-primary"
                  >
                    <action.icon className={`h-5 w-5 ${action.color}`} />
                    <span className="text-xs">{t(action.titleKey)}</span>
                  </Button>
                </Link>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* External Links */}
        <Card>
          <CardHeader>
            <CardTitle>{t("external_services")}</CardTitle>
            <CardDescription>{t("external_services_desc")}</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 gap-3">
              {externalLinks.map((link, i) => (
                <a
                  key={i}
                  href={link.href}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <Button
                    variant="outline"
                    className="w-full h-12 justify-between"
                  >
                    <div className="flex items-center gap-2">
                      <link.icon className="h-4 w-4" />
                      <span className="text-sm">{link.title}</span>
                    </div>
                    <ExternalLink className="h-3 w-3 text-muted-foreground" />
                  </Button>
                </a>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Data Issues Summary */}
      {(stats.dataIntegrity?.totalIssues ?? 0) > 0 && (
        <Card className="border-yellow-500/50">
          <CardHeader>
            <div className="flex items-center gap-2">
              <AlertCircle className="h-5 w-5 text-yellow-500" />
              <CardTitle className="text-yellow-500">
                {t("data_issues_detected")}
              </CardTitle>
            </div>
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-between">
              <p className="text-sm text-muted-foreground">
                {t("data_integrity_issues", {
                  count: stats.dataIntegrity?.totalIssues ?? 0,
                })}
              </p>
              <Link href="/dashboard/owner/data">
                <Button variant="outline" size="sm">
                  {t("view_issues")}
                </Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Stats Summary */}
      <Card>
        <CardHeader>
          <CardTitle>{t("database_statistics")}</CardTitle>
          <CardDescription>{t("current_data_counts")}</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
            <div className="text-center p-3 rounded-lg bg-muted/50">
              <Users className="h-5 w-5 mx-auto mb-2 text-muted-foreground" />
              <div className="text-xl font-bold">
                {stats.dataIntegrity?.stats.totalProfiles ?? 0}
              </div>
              <div className="text-xs text-muted-foreground">{t("users")}</div>
            </div>
            <div className="text-center p-3 rounded-lg bg-muted/50">
              <Globe className="h-5 w-5 mx-auto mb-2 text-muted-foreground" />
              <div className="text-xl font-bold">
                {stats.dataIntegrity?.stats.totalAccounts ?? 0}
              </div>
              <div className="text-xs text-muted-foreground">
                {t("google_accounts")}
              </div>
            </div>
            <div className="text-center p-3 rounded-lg bg-muted/50">
              <Database className="h-5 w-5 mx-auto mb-2 text-muted-foreground" />
              <div className="text-xl font-bold">
                {stats.dataIntegrity?.stats.totalLocations ?? 0}
              </div>
              <div className="text-xs text-muted-foreground">
                {t("locations")}
              </div>
            </div>
            <div className="text-center p-3 rounded-lg bg-muted/50">
              <TrendingUp className="h-5 w-5 mx-auto mb-2 text-muted-foreground" />
              <div className="text-xl font-bold">
                {stats.dataIntegrity?.stats.totalReviews ?? 0}
              </div>
              <div className="text-xs text-muted-foreground">
                {t("reviews")}
              </div>
            </div>
            <div className="text-center p-3 rounded-lg bg-muted/50">
              <Shield className="h-5 w-5 mx-auto mb-2 text-muted-foreground" />
              <div className="text-xl font-bold">
                {stats.dataIntegrity?.stats.totalBrandDna ?? 0}
              </div>
              <div className="text-xs text-muted-foreground">
                {t("brand_dna")}
              </div>
            </div>
            <div className="text-center p-3 rounded-lg bg-muted/50">
              <Code2 className="h-5 w-5 mx-auto mb-2 text-muted-foreground" />
              <div className="text-xl font-bold">
                {stats.dataIntegrity?.stats.totalKB ?? 0}
              </div>
              <div className="text-xs text-muted-foreground">
                {t("kb_entries")}
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
