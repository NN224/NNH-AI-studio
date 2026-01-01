"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import {
  checkSystemHealthAction,
  checkIntegrationsAction,
  checkDataIntegrityAction,
  type SystemHealthResult,
  type IntegrationsResult,
  type DataIntegrityResult,
} from "@/app/actions/owner/health-check";
import {
  advancedCodeAuditAction,
  type AdvancedCodeAuditResult,
} from "@/app/actions/owner/advanced-code-audit";
import {
  Activity,
  AlertCircle,
  CheckCircle,
  Code2,
  Database,
  Globe,
  Loader2,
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
import { useEffect, useState } from "react";

interface DashboardStats {
  systemHealth: SystemHealthResult | null;
  integrations: IntegrationsResult | null;
  dataIntegrity: DataIntegrityResult | null;
  codeAudit: AdvancedCodeAuditResult | null;
}

export default function OwnerDashboard() {
  const [stats, setStats] = useState<DashboardStats>({
    systemHealth: null,
    integrations: null,
    dataIntegrity: null,
    codeAudit: null,
  });
  const [loading, setLoading] = useState(true);

  const fetchAllStats = async () => {
    setLoading(true);
    try {
      const [healthRes, integrationsRes, dataRes, codeRes] = await Promise.all([
        checkSystemHealthAction({}),
        checkIntegrationsAction({}),
        checkDataIntegrityAction({}),
        advancedCodeAuditAction({}),
      ]);

      setStats({
        systemHealth: healthRes.success ? healthRes.data! : null,
        integrations: integrationsRes.success ? integrationsRes.data! : null,
        dataIntegrity: dataRes.success ? dataRes.data! : null,
        codeAudit: codeRes.success ? codeRes.data! : null,
      });
    } catch (error) {
      console.error("[OwnerDashboard] Error fetching stats:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAllStats();
  }, []);

  const getOverallHealth = () => {
    const scores: number[] = [];
    if (stats.integrations) scores.push(stats.integrations.score);
    if (stats.dataIntegrity) scores.push(stats.dataIntegrity.score);
    if (stats.codeAudit) scores.push(stats.codeAudit.score);
    if (stats.systemHealth?.dbConnected) scores.push(100);

    if (scores.length === 0) return 0;
    return Math.round(scores.reduce((a, b) => a + b, 0) / scores.length);
  };

  const overallHealth = getOverallHealth();

  const getHealthColor = (score: number) => {
    if (score >= 90) return "text-green-500";
    if (score >= 70) return "text-yellow-500";
    return "text-red-500";
  };

  const getHealthBadge = (score: number) => {
    if (score >= 90) return { variant: "default" as const, text: "Healthy" };
    if (score >= 70) return { variant: "secondary" as const, text: "Warning" };
    return { variant: "destructive" as const, text: "Critical" };
  };

  const quickActions = [
    { title: "System Health", href: "/dashboard/owner/monitoring", icon: Activity, color: "text-blue-500" },
    { title: "Code Audit", href: "/dashboard/owner/code", icon: Shield, color: "text-purple-500" },
    { title: "Data Integrity", href: "/dashboard/owner/data", icon: Database, color: "text-green-500" },
    { title: "Diagnostics", href: "/dashboard/owner/diagnostics", icon: Zap, color: "text-orange-500" },
  ];

  const externalLinks = [
    { title: "Supabase", href: "https://supabase.com/dashboard", icon: Database },
    { title: "Vercel", href: "https://vercel.com/dashboard", icon: Server },
    { title: "Inngest", href: "https://app.inngest.com", icon: Zap },
    { title: "Upstash", href: "https://console.upstash.com", icon: Globe },
  ];

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="text-center space-y-4">
          <Loader2 className="h-8 w-8 animate-spin mx-auto text-primary" />
          <p className="text-muted-foreground">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Admin Dashboard</h1>
          <p className="text-muted-foreground">System overview and quick actions</p>
        </div>
        <Button onClick={fetchAllStats} variant="outline" disabled={loading}>
          <RefreshCw className={`h-4 w-4 mr-2 ${loading ? "animate-spin" : ""}`} />
          Refresh All
        </Button>
      </div>

      {/* Overall Health Score */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Overall System Health</CardTitle>
              <CardDescription>Combined health score from all checks</CardDescription>
            </div>
            <Badge variant={getHealthBadge(overallHealth).variant}>
              {getHealthBadge(overallHealth).text}
            </Badge>
          </div>
        </CardHeader>
        <CardContent>
          <div className="flex items-center gap-6">
            <div className={`text-5xl font-bold ${getHealthColor(overallHealth)}`}>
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
              <CardTitle className="text-sm font-medium">System</CardTitle>
              <Activity className="h-4 w-4 text-muted-foreground" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              {stats.systemHealth?.dbConnected ? (
                <CheckCircle className="h-5 w-5 text-green-500" />
              ) : (
                <AlertCircle className="h-5 w-5 text-red-500" />
              )}
              <span className="text-2xl font-bold">
                {stats.systemHealth?.dbConnected ? "Online" : "Offline"}
              </span>
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              DB Latency: {stats.systemHealth?.dbLatency || 0}ms
            </p>
          </CardContent>
        </Card>

        {/* Integrations */}
        <Card>
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <CardTitle className="text-sm font-medium">Integrations</CardTitle>
              <Package className="h-4 w-4 text-muted-foreground" />
            </div>
          </CardHeader>
          <CardContent>
            <div className={`text-2xl font-bold ${getHealthColor(stats.integrations?.score || 0)}`}>
              {stats.integrations?.score || 0}%
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              {stats.integrations?.summary.online || 0}/{stats.integrations?.summary.total || 0} online
            </p>
          </CardContent>
        </Card>

        {/* Data Integrity */}
        <Card>
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <CardTitle className="text-sm font-medium">Data</CardTitle>
              <Database className="h-4 w-4 text-muted-foreground" />
            </div>
          </CardHeader>
          <CardContent>
            <div className={`text-2xl font-bold ${getHealthColor(stats.dataIntegrity?.score || 0)}`}>
              {stats.dataIntegrity?.score || 0}%
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              {stats.dataIntegrity?.totalIssues || 0} issues found
            </p>
          </CardContent>
        </Card>

        {/* Code Quality */}
        <Card>
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <CardTitle className="text-sm font-medium">Code</CardTitle>
              <Code2 className="h-4 w-4 text-muted-foreground" />
            </div>
          </CardHeader>
          <CardContent>
            <div className={`text-2xl font-bold ${getHealthColor(stats.codeAudit?.score || 0)}`}>
              {stats.codeAudit?.score || 0}%
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              {stats.codeAudit?.summary.total || 0} issues
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Quick Actions & External Links */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Quick Actions */}
        <Card>
          <CardHeader>
            <CardTitle>Quick Actions</CardTitle>
            <CardDescription>Jump to common admin tasks</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 gap-3">
              {quickActions.map((action, i) => (
                <Link key={i} href={action.href}>
                  <Button variant="outline" className="w-full h-20 flex-col gap-2 hover:border-primary">
                    <action.icon className={`h-5 w-5 ${action.color}`} />
                    <span className="text-xs">{action.title}</span>
                  </Button>
                </Link>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* External Links */}
        <Card>
          <CardHeader>
            <CardTitle>External Services</CardTitle>
            <CardDescription>Quick access to external dashboards</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 gap-3">
              {externalLinks.map((link, i) => (
                <a key={i} href={link.href} target="_blank" rel="noopener noreferrer">
                  <Button variant="outline" className="w-full h-12 justify-between">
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

      {/* Issues Summary */}
      {(stats.codeAudit?.summary.critical || 0) > 0 && (
        <Card className="border-red-500/50">
          <CardHeader>
            <div className="flex items-center gap-2">
              <AlertCircle className="h-5 w-5 text-red-500" />
              <CardTitle className="text-red-500">Critical Issues Detected</CardTitle>
            </div>
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-between">
              <p className="text-sm text-muted-foreground">
                {stats.codeAudit?.summary.critical} critical issues require immediate attention
              </p>
              <Link href="/dashboard/owner/code">
                <Button variant="destructive" size="sm">
                  View Issues
                </Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Stats Summary */}
      <Card>
        <CardHeader>
          <CardTitle>Database Statistics</CardTitle>
          <CardDescription>Current data counts</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
            <div className="text-center p-3 rounded-lg bg-muted/50">
              <Users className="h-5 w-5 mx-auto mb-2 text-muted-foreground" />
              <div className="text-xl font-bold">{stats.dataIntegrity?.stats.totalProfiles || 0}</div>
              <div className="text-xs text-muted-foreground">Users</div>
            </div>
            <div className="text-center p-3 rounded-lg bg-muted/50">
              <Globe className="h-5 w-5 mx-auto mb-2 text-muted-foreground" />
              <div className="text-xl font-bold">{stats.dataIntegrity?.stats.totalAccounts || 0}</div>
              <div className="text-xs text-muted-foreground">Google Accounts</div>
            </div>
            <div className="text-center p-3 rounded-lg bg-muted/50">
              <Database className="h-5 w-5 mx-auto mb-2 text-muted-foreground" />
              <div className="text-xl font-bold">{stats.dataIntegrity?.stats.totalLocations || 0}</div>
              <div className="text-xs text-muted-foreground">Locations</div>
            </div>
            <div className="text-center p-3 rounded-lg bg-muted/50">
              <TrendingUp className="h-5 w-5 mx-auto mb-2 text-muted-foreground" />
              <div className="text-xl font-bold">{stats.dataIntegrity?.stats.totalReviews || 0}</div>
              <div className="text-xs text-muted-foreground">Reviews</div>
            </div>
            <div className="text-center p-3 rounded-lg bg-muted/50">
              <Shield className="h-5 w-5 mx-auto mb-2 text-muted-foreground" />
              <div className="text-xl font-bold">{stats.dataIntegrity?.stats.totalBrandDna || 0}</div>
              <div className="text-xs text-muted-foreground">Brand DNA</div>
            </div>
            <div className="text-center p-3 rounded-lg bg-muted/50">
              <Code2 className="h-5 w-5 mx-auto mb-2 text-muted-foreground" />
              <div className="text-xl font-bold">{stats.dataIntegrity?.stats.totalKB || 0}</div>
              <div className="text-xs text-muted-foreground">KB Entries</div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
