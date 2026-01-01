"use client";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  checkSystemHealthAction,
  checkIntegrationsAction,
  type SystemHealthResult,
  type IntegrationsResult,
  type IntegrationStatus,
} from "@/app/actions/owner/health-check";
import {
  Activity,
  AlertCircle,
  AlertTriangle,
  CheckCircle,
  Clock,
  Cloud,
  Cpu,
  Database,
  Globe,
  Key,
  Loader2,
  RefreshCw,
  Server,
  Shield,
  XCircle,
  Zap,
} from "lucide-react";
import { useEffect, useState } from "react";

export default function MonitoringPage() {
  const [systemHealth, setSystemHealth] = useState<SystemHealthResult | null>(null);
  const [integrations, setIntegrations] = useState<IntegrationsResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [lastChecked, setLastChecked] = useState<Date | null>(null);

  const runAllChecks = async () => {
    setLoading(true);
    try {
      const [healthRes, integrationsRes] = await Promise.all([
        checkSystemHealthAction({}),
        checkIntegrationsAction({}),
      ]);

      if (healthRes.success) setSystemHealth(healthRes.data!);
      if (integrationsRes.success) setIntegrations(integrationsRes.data!);
      setLastChecked(new Date());
    } catch (error) {
      console.error("[Monitoring] Error:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    runAllChecks();
    // Auto-refresh every 30 seconds
    const interval = setInterval(runAllChecks, 30000);
    return () => clearInterval(interval);
  }, []);

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "online":
        return <CheckCircle className="h-4 w-4 text-green-500" />;
      case "degraded":
        return <AlertTriangle className="h-4 w-4 text-yellow-500" />;
      case "offline":
        return <XCircle className="h-4 w-4 text-red-500" />;
      default:
        return <Loader2 className="h-4 w-4 animate-spin" />;
    }
  };

  const getCategoryIcon = (category: string) => {
    switch (category) {
      case "google":
        return <Globe className="h-4 w-4" />;
      case "ai":
        return <Cpu className="h-4 w-4" />;
      case "background":
        return <Zap className="h-4 w-4" />;
      case "database":
        return <Database className="h-4 w-4" />;
      case "storage":
        return <Cloud className="h-4 w-4" />;
      default:
        return <Server className="h-4 w-4" />;
    }
  };

  const getHealthColor = (score: number) => {
    if (score >= 90) return "text-green-500";
    if (score >= 70) return "text-yellow-500";
    return "text-red-500";
  };

  const groupIntegrationsByCategory = (items: IntegrationStatus[]) => {
    return items.reduce((acc, item) => {
      if (!acc[item.category]) acc[item.category] = [];
      acc[item.category].push(item);
      return acc;
    }, {} as Record<string, IntegrationStatus[]>);
  };

  if (loading && !systemHealth) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="text-center space-y-4">
          <Loader2 className="h-8 w-8 animate-spin mx-auto text-primary" />
          <p className="text-muted-foreground">Running system checks...</p>
        </div>
      </div>
    );
  }

  const grouped = integrations ? groupIntegrationsByCategory(integrations.integrations) : {};

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">System Monitoring</h1>
          <p className="text-muted-foreground">
            Real-time system health and integration status
          </p>
        </div>
        <div className="flex items-center gap-4">
          {lastChecked && (
            <span className="text-sm text-muted-foreground flex items-center gap-1">
              <Clock className="h-3 w-3" />
              Last: {lastChecked.toLocaleTimeString()}
            </span>
          )}
          <Button onClick={runAllChecks} variant="outline" disabled={loading}>
            <RefreshCw className={`h-4 w-4 mr-2 ${loading ? "animate-spin" : ""}`} />
            {loading ? "Checking..." : "Refresh"}
          </Button>
        </div>
      </div>

      {/* Overall Health Score */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>System Health Score</CardTitle>
              <CardDescription>Overall system health based on all checks</CardDescription>
            </div>
            <Badge
              variant={
                (integrations?.score || 0) >= 90
                  ? "default"
                  : (integrations?.score || 0) >= 70
                  ? "secondary"
                  : "destructive"
              }
            >
              {(integrations?.score || 0) >= 90
                ? "Healthy"
                : (integrations?.score || 0) >= 70
                ? "Degraded"
                : "Critical"}
            </Badge>
          </div>
        </CardHeader>
        <CardContent>
          <div className="flex items-center gap-6">
            <div className={`text-6xl font-bold ${getHealthColor(integrations?.score || 0)}`}>
              {integrations?.score || 0}%
            </div>
            <Progress value={integrations?.score || 0} className="flex-1 h-4" />
          </div>
        </CardContent>
      </Card>

      {/* Quick Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">Database</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              {systemHealth?.dbConnected ? (
                <CheckCircle className="h-5 w-5 text-green-500" />
              ) : (
                <XCircle className="h-5 w-5 text-red-500" />
              )}
              <span className="text-xl font-bold">
                {systemHealth?.dbConnected ? "Connected" : "Disconnected"}
              </span>
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              Latency: {systemHealth?.dbLatency || 0}ms
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">Online Services</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-500">
              {integrations?.summary.online || 0}
            </div>
            <p className="text-xs text-muted-foreground">
              of {integrations?.summary.total || 0} total
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">Degraded</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-yellow-500">
              {integrations?.summary.degraded || 0}
            </div>
            <p className="text-xs text-muted-foreground">services with issues</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">Offline</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-500">
              {integrations?.summary.offline || 0}
            </div>
            <p className="text-xs text-muted-foreground">services down</p>
          </CardContent>
        </Card>
      </div>

      {/* Missing Environment Variables */}
      {systemHealth?.missingVars && systemHealth.missingVars.length > 0 && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>Missing Environment Variables</AlertTitle>
          <AlertDescription>
            The following required environment variables are missing:
            <ul className="mt-2 list-disc list-inside">
              {systemHealth.missingVars.map((v) => (
                <li key={v} className="font-mono text-sm">
                  {v}
                </li>
              ))}
            </ul>
          </AlertDescription>
        </Alert>
      )}

      {/* Integrations by Category */}
      <Tabs defaultValue="all" className="space-y-4">
        <TabsList>
          <TabsTrigger value="all">All Services</TabsTrigger>
          <TabsTrigger value="google">Google</TabsTrigger>
          <TabsTrigger value="ai">AI</TabsTrigger>
          <TabsTrigger value="background">Background</TabsTrigger>
          <TabsTrigger value="database">Database</TabsTrigger>
        </TabsList>

        <TabsContent value="all">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {integrations?.integrations.map((integration) => (
              <Card
                key={integration.id}
                className={
                  integration.status === "offline"
                    ? "border-red-500/50"
                    : integration.status === "degraded"
                    ? "border-yellow-500/50"
                    : ""
                }
              >
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      {getCategoryIcon(integration.category)}
                      <CardTitle className="text-sm">{integration.name}</CardTitle>
                    </div>
                    {getStatusIcon(integration.status)}
                  </div>
                </CardHeader>
                <CardContent>
                  <p className="text-xs text-muted-foreground mb-2">
                    {integration.description}
                  </p>
                  <div className="flex items-center justify-between text-xs">
                    <Badge
                      variant={
                        integration.status === "online"
                          ? "default"
                          : integration.status === "degraded"
                          ? "secondary"
                          : "destructive"
                      }
                    >
                      {integration.status}
                    </Badge>
                    <span className="text-muted-foreground">
                      {integration.latency}ms
                    </span>
                  </div>
                  {integration.errorMessage && (
                    <p className="text-xs text-red-500 mt-2">
                      {integration.errorMessage}
                    </p>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        {Object.entries(grouped).map(([category, items]) => (
          <TabsContent key={category} value={category}>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {items.map((integration) => (
                <Card
                  key={integration.id}
                  className={
                    integration.status === "offline"
                      ? "border-red-500/50"
                      : integration.status === "degraded"
                      ? "border-yellow-500/50"
                      : ""
                  }
                >
                  <CardHeader className="pb-3">
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-sm">{integration.name}</CardTitle>
                      {getStatusIcon(integration.status)}
                    </div>
                  </CardHeader>
                  <CardContent>
                    <p className="text-xs text-muted-foreground mb-2">
                      {integration.description}
                    </p>
                    <div className="flex items-center justify-between text-xs">
                      <Badge
                        variant={
                          integration.status === "online"
                            ? "default"
                            : integration.status === "degraded"
                            ? "secondary"
                            : "destructive"
                        }
                      >
                        {integration.status}
                      </Badge>
                      <span className="text-muted-foreground">
                        {integration.latency}ms
                      </span>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </TabsContent>
        ))}
      </Tabs>
    </div>
  );
}
