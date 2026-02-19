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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  checkIntegrationsAction,
  type IntegrationsResult,
  type IntegrationStatus,
} from "@/app/actions/owner/owner-health";
import {
  AlertTriangle,
  CheckCircle,
  Clock,
  Cloud,
  Cpu,
  Database,
  ExternalLink,
  Globe,
  Loader2,
  RefreshCw,
  Server,
  XCircle,
  Zap,
} from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { logError } from "@/lib/logger";

const categoryConfig = {
  google: {
    icon: <Globe className="h-5 w-5" />,
    label: "Google Services",
    description: "OAuth, Business Profile API",
    color: "text-blue-500",
    bgColor: "bg-blue-500/10",
    links: [
      {
        label: "Google Cloud Console",
        url: "https://console.cloud.google.com",
      },
      { label: "Business Profile Manager", url: "https://business.google.com" },
    ],
  },
  ai: {
    icon: <Cpu className="h-5 w-5" />,
    label: "AI Services",
    description: "Gemini, Claude, Embeddings",
    color: "text-purple-500",
    bgColor: "bg-purple-500/10",
    links: [
      { label: "Google AI Studio", url: "https://aistudio.google.com" },
      { label: "Anthropic Console", url: "https://console.anthropic.com" },
    ],
  },
  database: {
    icon: <Database className="h-5 w-5" />,
    label: "Database Services",
    description: "PostgreSQL, Redis",
    color: "text-green-500",
    bgColor: "bg-green-500/10",
    links: [
      { label: "Supabase Dashboard", url: "https://supabase.com/dashboard" },
      { label: "Upstash Console", url: "https://console.upstash.com" },
    ],
  },
  background: {
    icon: <Zap className="h-5 w-5" />,
    label: "Background Jobs",
    description: "Inngest, Cron Tasks",
    color: "text-orange-500",
    bgColor: "bg-orange-500/10",
    links: [{ label: "Inngest Dashboard", url: "https://app.inngest.com" }],
  },
  storage: {
    icon: <Cloud className="h-5 w-5" />,
    label: "Storage",
    description: "File storage, CDN",
    color: "text-cyan-500",
    bgColor: "bg-cyan-500/10",
    links: [
      { label: "Supabase Storage", url: "https://supabase.com/dashboard" },
    ],
  },
};

export default function IntegrationsPage(): React.ReactElement {
  const [result, setResult] = useState<IntegrationsResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [lastChecked, setLastChecked] = useState<Date | null>(null);

  const runCheck = async (): Promise<void> => {
    setLoading(true);
    try {
      const response = await checkIntegrationsAction({});
      if (
        response.success === true &&
        response.data !== null &&
        response.data !== undefined
      ) {
        setResult(response.data);
        setLastChecked(new Date());
      }
    } catch (error) {
      logError("[Integrations] Error:", error);
      toast.error("Failed to check integrations");
    } finally {
      setLoading(false);
    }
  };

  useEffect((): (() => void) => {
    void runCheck();
    // Auto-refresh every 60 seconds
    const interval = setInterval((): void => {
      void runCheck();
    }, 60000);
    return (): void => clearInterval(interval);
  }, []);

  const getHealthColor = (score: number): string => {
    if (score >= 90) return "text-green-500";
    if (score >= 70) return "text-yellow-500";
    return "text-red-500";
  };

  const groupByCategory = (
    integrations: IntegrationStatus[],
  ): Record<string, IntegrationStatus[]> => {
    return integrations.reduce(
      (acc, item) => {
        if (acc[item.category] === null || acc[item.category] === undefined)
          acc[item.category] = [];
        acc[item.category].push(item);
        return acc;
      },
      {} as Record<string, IntegrationStatus[]>,
    );
  };

  if (loading === true && (result === null || result === undefined)) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="text-center space-y-4">
          <Loader2 className="h-8 w-8 animate-spin mx-auto text-primary" />
          <p className="text-muted-foreground">Checking integrations...</p>
        </div>
      </div>
    );
  }

  const grouped =
    result !== null && result !== undefined
      ? groupByCategory(result.integrations)
      : {};

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Integrations</h1>
          <p className="text-muted-foreground">
            Third-party service connections and status
          </p>
        </div>
        <div className="flex items-center gap-4">
          {lastChecked !== null && lastChecked !== undefined && (
            <span className="text-sm text-muted-foreground flex items-center gap-1">
              <Clock className="h-3 w-3" />
              Last: {lastChecked.toLocaleTimeString()}
            </span>
          )}
          <Button
            onClick={() => void runCheck()}
            variant="outline"
            disabled={loading}
          >
            <RefreshCw
              className={`h-4 w-4 mr-2 ${loading ? "animate-spin" : ""}`}
            />
            {loading ? "Checking..." : "Refresh"}
          </Button>
        </div>
      </div>

      {/* Overall Score */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Integration Health Score</CardTitle>
              <CardDescription>
                Overall status of all connected services
              </CardDescription>
            </div>
            <Badge
              variant={
                (result?.score ?? 0) >= 90
                  ? "default"
                  : (result?.score ?? 0) >= 70
                    ? "secondary"
                    : "destructive"
              }
            >
              {(result?.score ?? 0) >= 90
                ? "All Systems Go"
                : (result?.score ?? 0) >= 70
                  ? "Some Issues"
                  : "Critical Issues"}
            </Badge>
          </div>
        </CardHeader>
        <CardContent>
          <div className="flex items-center gap-6">
            <div
              className={`text-6xl font-bold ${getHealthColor(result?.score ?? 0)}`}
            >
              {result?.score ?? 0}%
            </div>
            <Progress value={result?.score ?? 0} className="flex-1 h-4" />
          </div>
        </CardContent>
      </Card>

      {/* Quick Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card
          className={
            (result?.summary.online ?? 0) > 0 ? "border-green-500/30" : ""
          }
        >
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <CheckCircle className="h-8 w-8 text-green-500" />
              <div>
                <div className="text-2xl font-bold text-green-500">
                  {result?.summary.online ?? 0}
                </div>
                <div className="text-xs text-muted-foreground">Online</div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card
          className={
            (result?.summary.degraded ?? 0) > 0 ? "border-yellow-500/30" : ""
          }
        >
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <AlertTriangle className="h-8 w-8 text-yellow-500" />
              <div>
                <div className="text-2xl font-bold text-yellow-500">
                  {result?.summary.degraded ?? 0}
                </div>
                <div className="text-xs text-muted-foreground">Degraded</div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card
          className={
            (result?.summary.offline ?? 0) > 0 ? "border-red-500/30" : ""
          }
        >
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <XCircle className="h-8 w-8 text-red-500" />
              <div>
                <div className="text-2xl font-bold text-red-500">
                  {result?.summary.offline ?? 0}
                </div>
                <div className="text-xs text-muted-foreground">Offline</div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <Server className="h-8 w-8 text-muted-foreground" />
              <div>
                <div className="text-2xl font-bold">
                  {result?.summary.total ?? 0}
                </div>
                <div className="text-xs text-muted-foreground">
                  Total Services
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Integrations by Category */}
      <Tabs defaultValue="all" className="space-y-4">
        <TabsList>
          <TabsTrigger value="all">All Services</TabsTrigger>
          {Object.entries(grouped).map(([category]) => (
            <TabsTrigger key={category} value={category} className="gap-1">
              {categoryConfig[category as keyof typeof categoryConfig]?.icon}
              {categoryConfig[category as keyof typeof categoryConfig]?.label ||
                category}
            </TabsTrigger>
          ))}
        </TabsList>

        <TabsContent value="all">
          <div className="space-y-6">
            {Object.entries(grouped).map(([category, integrations]) => (
              <Card key={category}>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div
                        className={`p-2 rounded-lg ${categoryConfig[category as keyof typeof categoryConfig]?.bgColor}`}
                      >
                        {
                          categoryConfig[
                            category as keyof typeof categoryConfig
                          ]?.icon
                        }
                      </div>
                      <div>
                        <CardTitle className="text-lg">
                          {categoryConfig[
                            category as keyof typeof categoryConfig
                          ]?.label || category}
                        </CardTitle>
                        <CardDescription>
                          {
                            categoryConfig[
                              category as keyof typeof categoryConfig
                            ]?.description
                          }
                        </CardDescription>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      {categoryConfig[
                        category as keyof typeof categoryConfig
                      ]?.links.map((link, i) => (
                        <a
                          key={i}
                          href={link.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-xs text-muted-foreground hover:text-foreground flex items-center gap-1"
                        >
                          {link.label}
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      ))}
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {integrations.map((integration) => (
                      <IntegrationCard
                        key={integration.id}
                        integration={integration}
                      />
                    ))}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        {Object.entries(grouped).map(([category, integrations]) => (
          <TabsContent key={category} value={category}>
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div
                      className={`p-2 rounded-lg ${categoryConfig[category as keyof typeof categoryConfig]?.bgColor}`}
                    >
                      {
                        categoryConfig[category as keyof typeof categoryConfig]
                          ?.icon
                      }
                    </div>
                    <div>
                      <CardTitle>
                        {categoryConfig[category as keyof typeof categoryConfig]
                          ?.label || category}
                      </CardTitle>
                      <CardDescription>
                        {
                          categoryConfig[
                            category as keyof typeof categoryConfig
                          ]?.description
                        }
                      </CardDescription>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {categoryConfig[
                      category as keyof typeof categoryConfig
                    ]?.links.map((link, i) => (
                      <a
                        key={i}
                        href={link.url}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        <Button variant="outline" size="sm">
                          {link.label}
                          <ExternalLink className="h-3 w-3 ml-1" />
                        </Button>
                      </a>
                    ))}
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 gap-4">
                  {integrations.map((integration) => (
                    <IntegrationCardLarge
                      key={integration.id}
                      integration={integration}
                    />
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        ))}
      </Tabs>
    </div>
  );
}

function IntegrationCard({
  integration,
}: {
  integration: IntegrationStatus;
}): React.ReactElement {
  const getStatusColor = (status: string): string => {
    switch (status) {
      case "online":
        return "border-green-500/30 bg-green-500/5";
      case "degraded":
        return "border-yellow-500/30 bg-yellow-500/5";
      case "offline":
        return "border-red-500/30 bg-red-500/5";
      default:
        return "";
    }
  };

  return (
    <div
      className={`p-4 rounded-lg border ${getStatusColor(integration.status)}`}
    >
      <div className="flex items-start justify-between">
        <div className="flex-1">
          <div className="flex items-center gap-2 mb-1">
            {integration.status === "online" && (
              <CheckCircle className="h-4 w-4 text-green-500" />
            )}
            {integration.status === "degraded" && (
              <AlertTriangle className="h-4 w-4 text-yellow-500" />
            )}
            {integration.status === "offline" && (
              <XCircle className="h-4 w-4 text-red-500" />
            )}
            <span className="font-medium text-sm">{integration.name}</span>
          </div>
          <p className="text-xs text-muted-foreground mb-2">
            {integration.description}
          </p>
          <div className="flex items-center gap-3 text-xs">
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
            {(integration.latency ?? 0) > 0 && (
              <span className="text-muted-foreground">
                {integration.latency}ms
              </span>
            )}
          </div>
          {(integration.errorMessage ?? "").trim() !== "" && (
            <p className="text-xs text-red-500 mt-2">
              {integration.errorMessage}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

function IntegrationCardLarge({
  integration,
}: {
  integration: IntegrationStatus;
}): React.ReactElement {
  const getStatusColor = (status: string): string => {
    switch (status) {
      case "online":
        return "border-green-500/30";
      case "degraded":
        return "border-yellow-500/30";
      case "offline":
        return "border-red-500/30";
      default:
        return "";
    }
  };

  return (
    <div
      className={`p-6 rounded-lg border ${getStatusColor(integration.status)}`}
    >
      <div className="flex items-start justify-between mb-4">
        <div className="flex items-center gap-3">
          {integration.status === "online" && (
            <div className="p-2 rounded-full bg-green-500/10">
              <CheckCircle className="h-6 w-6 text-green-500" />
            </div>
          )}
          {integration.status === "degraded" && (
            <div className="p-2 rounded-full bg-yellow-500/10">
              <AlertTriangle className="h-6 w-6 text-yellow-500" />
            </div>
          )}
          {integration.status === "offline" && (
            <div className="p-2 rounded-full bg-red-500/10">
              <XCircle className="h-6 w-6 text-red-500" />
            </div>
          )}
          <div>
            <h3 className="font-semibold">{integration.name}</h3>
            <p className="text-sm text-muted-foreground">
              {integration.description}
            </p>
          </div>
        </div>
        <Badge
          variant={
            integration.status === "online"
              ? "default"
              : integration.status === "degraded"
                ? "secondary"
                : "destructive"
          }
          className="text-xs"
        >
          {integration.status.toUpperCase()}
        </Badge>
      </div>

      {(integration.errorMessage ?? "") !== "" && (
        <div className="p-3 rounded bg-red-500/10 border border-red-500/20 mb-4">
          <p className="text-sm text-red-600">{integration.errorMessage}</p>
        </div>
      )}

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div>
          <div className="text-xs text-muted-foreground mb-1">Latency</div>
          <div className="font-mono text-sm">
            {integration.latency > 0 ? `${integration.latency}ms` : "N/A"}
          </div>
        </div>
        {integration.details !== null &&
          integration.details !== undefined &&
          Object.entries(integration.details).map(([key, value]) => (
            <div key={key}>
              <div className="text-xs text-muted-foreground mb-1 capitalize">
                {key.replace(/([A-Z])/g, " $1").trim()}
              </div>
              <div className="font-mono text-sm">
                {typeof value === "boolean"
                  ? value
                    ? "Yes"
                    : "No"
                  : String(value)}
              </div>
            </div>
          ))}
      </div>
    </div>
  );
}
