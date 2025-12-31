"use client";

import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  checkIntegrationsAction,
  type IntegrationsResult,
  type IntegrationStatus,
} from "@/app/actions/owner/health-check";
import {
  RefreshCw,
  XCircle,
  CheckCircle2,
  AlertTriangle,
  Database,
  Cloud,
  Bot,
  Zap,
  HardDrive,
  Copy,
  Wand2,
  Clock,
  Activity,
  ClipboardCheck,
  Server,
  Globe,
} from "lucide-react";
import { toast } from "sonner";

function StatusBadge({ status }: { status: IntegrationStatus["status"] }) {
  const styles = {
    online: "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300",
    offline: "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300",
    degraded: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300",
  };

  const icons = {
    online: <CheckCircle2 className="h-3 w-3 mr-1" />,
    offline: <XCircle className="h-3 w-3 mr-1" />,
    degraded: <AlertTriangle className="h-3 w-3 mr-1" />,
  };

  const labels = {
    online: "Online",
    offline: "Offline",
    degraded: "Degraded",
  };

  return (
    <span className={`inline-flex items-center text-xs px-2 py-0.5 rounded-full font-medium ${styles[status]}`}>
      {icons[status]}
      {labels[status]}
    </span>
  );
}

function _CategoryIcon({ category }: { category: IntegrationStatus["category"] }) {
  const icons = {
    google: <Globe className="h-5 w-5 text-blue-500" />,
    ai: <Bot className="h-5 w-5 text-purple-500" />,
    background: <Zap className="h-5 w-5 text-yellow-500" />,
    database: <Database className="h-5 w-5 text-green-500" />,
    storage: <HardDrive className="h-5 w-5 text-orange-500" />,
  };
  return icons[category] || <Server className="h-5 w-5 text-gray-500" />;
}

function StatusDot({ status }: { status: IntegrationStatus["status"] }) {
  const colors = {
    online: "bg-green-500",
    offline: "bg-red-500",
    degraded: "bg-yellow-500",
  };

  return (
    <span className="relative flex h-3 w-3">
      {status === "online" && (
        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75" />
      )}
      <span className={`relative inline-flex rounded-full h-3 w-3 ${colors[status]}`} />
    </span>
  );
}

export function IntegrationsCard() {
  const [result, setResult] = useState<IntegrationsResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const checkIntegrations = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await checkIntegrationsAction({});
      if (response.success && response.data) {
        setResult(response.data);
      } else {
        setError(response.error || "Failed to check integrations");
      }
    } catch {
      setError("An unexpected error occurred");
    } finally {
      setLoading(false);
    }
  };

  // Generate AI prompt for single integration
  const generateAIPrompt = (integration: IntegrationStatus) => {
    let prompt = `🔌 Integration Issue - Need Help:

**Service:** ${integration.name}
**Status:** ${integration.status.toUpperCase()}
**Category:** ${integration.category}
**Latency:** ${integration.latency >= 0 ? `${integration.latency}ms` : "N/A"}

**Description:**
${integration.description}
`;

    if (integration.errorMessage) {
      prompt += `\n**Error Message:**
\`\`\`
${integration.errorMessage}
\`\`\`
`;
    }

    if (integration.details) {
      prompt += `\n**Details:**
\`\`\`json
${JSON.stringify(integration.details, null, 2)}
\`\`\`
`;
    }

    prompt += `
**Tech Stack:** Next.js, Drizzle ORM, Supabase, Inngest

**What I need:**
1. Diagnose why this integration is ${integration.status}
2. Step-by-step fix instructions
3. How to verify it's working
4. Preventive measures`;

    return prompt;
  };

  // Generate AI prompt for all issues
  const generateFullAIPrompt = () => {
    if (!result) return "";

    const offlineIntegrations = result.integrations.filter(i => i.status === "offline");
    const degradedIntegrations = result.integrations.filter(i => i.status === "degraded");
    const onlineIntegrations = result.integrations.filter(i => i.status === "online");

    let prompt = `🔌 Integrations Health Report

**Overall Score:** ${result.score}/100
**Status:** ${result.status.toUpperCase()}

**Summary:**
- ✅ Online: ${result.summary.online}/${result.summary.total}
- ⚠️ Degraded: ${result.summary.degraded}
- ❌ Offline: ${result.summary.offline}

---

`;

    if (offlineIntegrations.length > 0) {
      prompt += `## 🔴 OFFLINE (Critical!)\n\n`;
      offlineIntegrations.forEach((integration, i) => {
        prompt += `### ${i + 1}. ${integration.name}\n`;
        prompt += `- **Category:** ${integration.category}\n`;
        prompt += `- **Description:** ${integration.description}\n`;
        if (integration.errorMessage) {
          prompt += `- **Error:** ${integration.errorMessage}\n`;
        }
        prompt += `\n`;
      });
    }

    if (degradedIntegrations.length > 0) {
      prompt += `## 🟡 DEGRADED (Needs Attention)\n\n`;
      degradedIntegrations.forEach((integration, i) => {
        prompt += `### ${i + 1}. ${integration.name}\n`;
        prompt += `- **Latency:** ${integration.latency}ms\n`;
        if (integration.errorMessage) {
          prompt += `- **Warning:** ${integration.errorMessage}\n`;
        }
        prompt += `\n`;
      });
    }

    if (onlineIntegrations.length > 0) {
      prompt += `## 🟢 ONLINE (Healthy)\n\n`;
      onlineIntegrations.forEach((integration) => {
        prompt += `- **${integration.name}** - ${integration.latency}ms\n`;
      });
    }

    prompt += `\n---\n\n`;
    prompt += `**Tech Stack:** Next.js, Drizzle ORM, Supabase, Inngest, Gemini, Claude\n\n`;
    prompt += `Please help me:\n`;
    prompt += `1. Fix the offline integrations first\n`;
    prompt += `2. Optimize the degraded ones\n`;
    prompt += `3. Suggest monitoring/alerting setup\n`;

    return prompt;
  };

  const copyIntegrationForAI = async (integration: IntegrationStatus) => {
    const prompt = generateAIPrompt(integration);
    await navigator.clipboard.writeText(prompt);
    setCopiedId(integration.id);
    toast.success("Copied! Paste to AI for help fixing this integration");
    setTimeout(() => setCopiedId(null), 2000);
  };

  const copyAllForAI = async () => {
    const prompt = generateFullAIPrompt();
    await navigator.clipboard.writeText(prompt);
    toast.success("Copied full report! Paste to AI for comprehensive help");
  };

  useEffect(() => {
    checkIntegrations();
  }, []);

  if (loading) {
    return (
      <Card>
        <CardContent className="flex items-center justify-center py-12">
          <RefreshCw className="h-6 w-6 animate-spin text-muted-foreground" />
          <span className="ml-2 text-muted-foreground">
            Checking integrations...
          </span>
        </CardContent>
      </Card>
    );
  }

  if (error) {
    return (
      <Card>
        <CardContent className="py-6">
          <div className="flex items-center gap-2 text-red-600 dark:text-red-400 mb-4">
            <XCircle className="h-5 w-5" />
            <span>{error}</span>
          </div>
          <Button onClick={checkIntegrations} variant="outline">
            <RefreshCw className="h-4 w-4 mr-2" />
            Retry
          </Button>
        </CardContent>
      </Card>
    );
  }

  if (!result) return null;

  const getScoreColor = (score: number) => {
    if (score >= 80) return "text-green-500";
    if (score >= 60) return "text-yellow-500";
    if (score >= 40) return "text-orange-500";
    return "text-red-500";
  };

  const getProgressColor = (score: number) => {
    if (score >= 80) return "[&>div]:bg-green-500";
    if (score >= 60) return "[&>div]:bg-yellow-500";
    if (score >= 40) return "[&>div]:bg-orange-500";
    return "[&>div]:bg-red-500";
  };

  // Group integrations by category
  const integrationsByCategory = result.integrations.reduce((acc, integration) => {
    if (!acc[integration.category]) acc[integration.category] = [];
    acc[integration.category].push(integration);
    return acc;
  }, {} as Record<string, IntegrationStatus[]>);

  const categoryLabels: Record<string, string> = {
    database: "Database",
    google: "Google Services",
    ai: "AI Models",
    background: "Background Jobs",
    storage: "Storage",
  };

  const categoryIcons: Record<string, React.ReactNode> = {
    database: <Database className="h-4 w-4" />,
    google: <Globe className="h-4 w-4" />,
    ai: <Bot className="h-4 w-4" />,
    background: <Zap className="h-4 w-4" />,
    storage: <HardDrive className="h-4 w-4" />,
  };

  const hasIssues = result.summary.offline > 0 || result.summary.degraded > 0;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <div className="relative">
            <div className={`text-4xl font-bold ${getScoreColor(result.score)}`}>
              {result.score}
            </div>
            <div className="text-xs text-muted-foreground text-center">/ 100</div>
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-sm text-muted-foreground">Integrations Health</span>
              {result.status === "ok" && (
                <Badge className="bg-green-500 hover:bg-green-600 text-white">All Systems Go</Badge>
              )}
              {result.status === "warning" && (
                <Badge className="bg-yellow-500 hover:bg-yellow-600 text-white">Some Issues</Badge>
              )}
              {result.status === "error" && (
                <Badge variant="destructive">Critical Issues</Badge>
              )}
            </div>
            <div className="text-xs text-muted-foreground mt-1">
              Last checked: {new Date(result.checkedAt).toLocaleTimeString()}
            </div>
          </div>
        </div>
        <div className="flex gap-2">
          {hasIssues && (
            <Button 
              onClick={copyAllForAI} 
              variant="default" 
              size="sm" 
              className="bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600"
            >
              <Wand2 className="h-4 w-4 mr-2" />
              Copy All for AI
            </Button>
          )}
          <Button onClick={checkIntegrations} variant="outline" size="sm">
            <RefreshCw className="h-4 w-4 mr-2" />
            Refresh
          </Button>
        </div>
      </div>

      {/* Progress Bar */}
      <Progress value={result.score} className={getProgressColor(result.score)} />

      {/* Summary Cards */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total</CardTitle>
            <Activity className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{result.summary.total}</div>
            <p className="text-xs text-muted-foreground">integrations</p>
          </CardContent>
        </Card>

        <Card className="border-green-200 dark:border-green-800">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Online</CardTitle>
            <CheckCircle2 className="h-4 w-4 text-green-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-500">{result.summary.online}</div>
            <p className="text-xs text-muted-foreground">working perfectly</p>
          </CardContent>
        </Card>

        <Card className="border-yellow-200 dark:border-yellow-800">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Degraded</CardTitle>
            <AlertTriangle className="h-4 w-4 text-yellow-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-yellow-500">{result.summary.degraded}</div>
            <p className="text-xs text-muted-foreground">need attention</p>
          </CardContent>
        </Card>

        <Card className="border-red-200 dark:border-red-800">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Offline</CardTitle>
            <XCircle className="h-4 w-4 text-red-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-500">{result.summary.offline}</div>
            <p className="text-xs text-muted-foreground">need fixing</p>
          </CardContent>
        </Card>
      </div>

      {/* Integrations List */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Cloud className="h-5 w-5" />
            All Integrations
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Tabs defaultValue={Object.keys(integrationsByCategory)[0] || "all"}>
            <TabsList className="mb-4 flex-wrap h-auto gap-1">
              {Object.entries(integrationsByCategory).map(([category, integrations]) => {
                const hasOffline = integrations.some(i => i.status === "offline");
                const hasDegraded = integrations.some(i => i.status === "degraded");
                return (
                  <TabsTrigger key={category} value={category} className="gap-2">
                    {categoryIcons[category]}
                    {categoryLabels[category] || category}
                    {hasOffline && (
                      <span className="w-2 h-2 rounded-full bg-red-500" />
                    )}
                    {!hasOffline && hasDegraded && (
                      <span className="w-2 h-2 rounded-full bg-yellow-500" />
                    )}
                  </TabsTrigger>
                );
              })}
            </TabsList>

            {Object.entries(integrationsByCategory).map(([category, integrations]) => (
              <TabsContent key={category} value={category}>
                <div className="space-y-3">
                  {integrations.map((integration) => (
                    <div
                      key={integration.id}
                      className={`flex items-start gap-4 p-4 rounded-lg border transition-colors group ${
                        integration.status === "offline" 
                          ? "bg-red-50 dark:bg-red-950/30 border-red-200 dark:border-red-800" 
                          : integration.status === "degraded"
                          ? "bg-yellow-50 dark:bg-yellow-950/30 border-yellow-200 dark:border-yellow-800"
                          : "bg-card hover:bg-accent/50"
                      }`}
                    >
                      <StatusDot status={integration.status} />
                      
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="font-medium">{integration.name}</span>
                          <StatusBadge status={integration.status} />
                          {integration.latency >= 0 && (
                            <Badge variant="outline" className="gap-1">
                              <Clock className="h-3 w-3" />
                              {integration.latency}ms
                            </Badge>
                          )}
                        </div>
                        <p className="text-sm text-muted-foreground">
                          {integration.description}
                        </p>
                        {integration.errorMessage && (
                          <code className="block text-xs bg-red-100 dark:bg-red-900/50 text-red-700 dark:text-red-300 p-2 rounded mt-2 break-all">
                            {integration.errorMessage}
                          </code>
                        )}
                        {integration.details && (
                          <div className="flex flex-wrap gap-2 mt-2">
                            {Object.entries(integration.details).map(([key, value]) => (
                              <Badge key={key} variant="secondary" className="text-xs">
                                {key}: {String(value)}
                              </Badge>
                            ))}
                          </div>
                        )}
                      </div>

                      {integration.status !== "online" && (
                        <Button
                          onClick={() => copyIntegrationForAI(integration)}
                          variant="ghost"
                          size="sm"
                          className="opacity-0 group-hover:opacity-100 transition-opacity"
                          title="Copy for AI"
                        >
                          {copiedId === integration.id ? (
                            <ClipboardCheck className="h-4 w-4 text-green-500" />
                          ) : (
                            <Copy className="h-4 w-4" />
                          )}
                        </Button>
                      )}
                    </div>
                  ))}
                </div>
              </TabsContent>
            ))}
          </Tabs>
        </CardContent>
      </Card>

      {/* All Good Message */}
      {!hasIssues && (
        <Card className="bg-green-50 dark:bg-green-950 border-green-200 dark:border-green-800">
          <CardContent className="py-8">
            <div className="flex flex-col items-center text-center">
              <CheckCircle2 className="h-12 w-12 text-green-500 mb-4" />
              <h3 className="text-lg font-medium text-green-800 dark:text-green-200">
                All Integrations Healthy! 🎉
              </h3>
              <p className="text-green-700 dark:text-green-300 mt-1">
                All {result.summary.total} services are online and working correctly.
              </p>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
