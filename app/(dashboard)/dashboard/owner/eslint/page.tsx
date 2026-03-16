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
import { ScrollArea } from "@/components/ui/scroll-area";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  checkCodeQualityAction,
  type CodeQualityResult,
  type CodeIssue,
} from "@/app/actions/owner/code-audit";
import {
  AlertTriangle,
  Bug,
  CheckCircle,
  Code2,
  Copy,
  FileWarning,
  Info,
  Loader2,
  Package,
  RefreshCw,
  Shield,
  XCircle,
  Zap,
} from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { logError } from "@/lib/logger";
import { copyTextWithToast } from "@/lib/client/clipboard-feedback";

const categoryConfig: Record<
  string,
  { icon: React.ReactNode; label: string; color: string }
> = {
  typescript: {
    icon: <Code2 className="h-4 w-4" />,
    label: "TypeScript",
    color: "text-blue-500",
  },
  eslint: {
    icon: <Shield className="h-4 w-4" />,
    label: "ESLint",
    color: "text-purple-500",
  },
  imports: {
    icon: <Package className="h-4 w-4" />,
    label: "Imports",
    color: "text-green-500",
  },
  react: {
    icon: <Zap className="h-4 w-4" />,
    label: "React",
    color: "text-cyan-500",
  },
  security: {
    icon: <Shield className="h-4 w-4" />,
    label: "Security",
    color: "text-red-500",
  },
  style: {
    icon: <FileWarning className="h-4 w-4" />,
    label: "Style",
    color: "text-orange-500",
  },
};

const severityConfig = {
  error: {
    color: "bg-red-600 text-white",
    icon: <XCircle className="h-3 w-3" />,
  },
  warning: {
    color: "bg-yellow-500 text-white",
    icon: <AlertTriangle className="h-3 w-3" />,
  },
  info: { color: "bg-blue-500 text-white", icon: <Info className="h-3 w-3" /> },
};

export default function ESLintPage(): React.ReactElement {
  const [result, setResult] = useState<CodeQualityResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [fullScan, setFullScan] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const runAudit = async (full = false): Promise<void> => {
    setLoading(true);
    setFullScan(full);
    try {
      const response = await checkCodeQualityAction({ fullScan: full });
      if (
        response.success === true &&
        response.data !== undefined &&
        response.data !== null
      ) {
        setResult(response.data);
      }
    } catch (error) {
      logError("[ESLint] Error:", error);
      toast.error("Failed to run ESLint check");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void runAudit(false);
  }, []);

  const getCategoryLabel = (category: string): string => {
    const label = categoryConfig[category]?.label;
    return (label ?? "").trim() !== "" ? (label as string) : category;
  };

  const generateAIPrompt = (issue: CodeIssue): string => {
    return `Fix this code issue:

**Category:** ${getCategoryLabel(issue.category)}
**Severity:** ${issue.severity.toUpperCase()}
**File:** ${issue.file}
**Line:** ${issue.line}${(issue.column ?? 0) !== 0 ? `, Column: ${issue.column}` : ""}
${(issue.rule ?? "").trim() !== "" ? `**Rule:** ${issue.rule}` : ""}

**Problem:**
${issue.message}

**Instructions:**
Please fix this issue in the file. Show me the corrected code.`;
  };

  const copyToClipboard = async (issue: CodeIssue): Promise<void> => {
    const prompt = generateAIPrompt(issue);
    const copiedSuccessfully = await copyTextWithToast(prompt, {
      success: "Copied to clipboard",
    });
    if (!copiedSuccessfully) {
      return;
    }
    setCopiedId(issue.id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const getHealthColor = (score: number): string => {
    if (score >= 90) return "text-green-500";
    if (score >= 70) return "text-yellow-500";
    return "text-red-500";
  };

  const groupByCategory = (
    issues: CodeIssue[],
  ): Record<string, CodeIssue[]> => {
    return issues.reduce(
      (acc, issue) => {
        if (acc[issue.category] === undefined) acc[issue.category] = [];
        acc[issue.category].push(issue);
        return acc;
      },
      {} as Record<string, CodeIssue[]>,
    );
  };

  const groupBySeverity = (
    issues: CodeIssue[],
  ): Record<string, CodeIssue[]> => {
    return issues.reduce(
      (acc, issue) => {
        if (acc[issue.severity] === undefined) acc[issue.severity] = [];
        acc[issue.severity].push(issue);
        return acc;
      },
      {} as Record<string, CodeIssue[]>,
    );
  };

  if ((loading ?? false) && (result === null || result === undefined)) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="text-center space-y-4">
          <Loader2 className="h-8 w-8 animate-spin mx-auto text-primary" />
          <p className="text-muted-foreground">Running ESLint check...</p>
        </div>
      </div>
    );
  }

  const grouped =
    result !== undefined && result !== null
      ? groupByCategory(result.issues)
      : {};
  const bySeverity =
    result !== undefined && result !== null
      ? groupBySeverity(result.issues)
      : {};

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">ESLint Report</h1>
          <p className="text-muted-foreground">
            TypeScript and ESLint code quality analysis
          </p>
        </div>
        <div className="flex gap-2">
          <Button
            onClick={() => void runAudit(false)}
            variant="outline"
            disabled={loading}
          >
            <RefreshCw
              className={`h-4 w-4 mr-2 ${(loading ?? false) && (fullScan ?? false) === false ? "animate-spin" : ""}`}
            />
            Quick Scan
          </Button>
          <Button onClick={() => void runAudit(true)} disabled={loading}>
            <RefreshCw
              className={`h-4 w-4 mr-2 ${(loading ?? false) && (fullScan ?? false) === true ? "animate-spin" : ""}`}
            />
            Full Scan
          </Button>
        </div>
      </div>

      {/* Score Card */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>ESLint Quality Score</CardTitle>
              <CardDescription>
                {fullScan
                  ? "Full project scan"
                  : "Quick scan of recent changes"}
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
                ? "Excellent"
                : (result?.score ?? 0) >= 70
                  ? "Good"
                  : "Needs Work"}
            </Badge>
          </div>
        </CardHeader>
        <CardContent>
          <div className="flex items-center gap-6">
            <div
              className={`text-6xl font-bold ${getHealthColor(result?.score ?? 0)}`}
            >
              {result?.score ?? 0}
            </div>
            <Progress value={result?.score ?? 0} className="flex-1 h-4" />
          </div>
        </CardContent>
      </Card>

      {/* Summary Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card
          className={
            (bySeverity["error"]?.length ?? 0) > 0 ? "border-red-500/50" : ""
          }
        >
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-2">
              <XCircle className="h-4 w-4 text-red-500" />
              Errors
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-red-500">
              {bySeverity["error"]?.length ?? 0}
            </div>
          </CardContent>
        </Card>

        <Card
          className={
            (bySeverity["warning"]?.length ?? 0) > 0
              ? "border-yellow-500/50"
              : ""
          }
        >
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-yellow-500" />
              Warnings
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-yellow-500">
              {bySeverity["warning"]?.length ?? 0}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-2">
              <Info className="h-4 w-4 text-blue-500" />
              Info
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-blue-500">
              {bySeverity["info"]?.length || 0}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-2">
              <Bug className="h-4 w-4 text-muted-foreground" />
              Total
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">
              {result?.issues?.length ?? 0}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* No Issues */}
      {result?.issues.length === 0 && (
        <Card className="border-green-500/50 bg-green-500/5">
          <CardContent className="flex items-center justify-center py-12">
            <div className="text-center">
              <CheckCircle className="h-12 w-12 text-green-500 mx-auto mb-4" />
              <h3 className="text-xl font-semibold text-green-600">
                Clean Code!
              </h3>
              <p className="text-muted-foreground">No ESLint issues detected</p>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Issues by Category */}
      {result !== undefined &&
        result !== null &&
        (result.issues?.length ?? 0) > 0 && (
          <Tabs defaultValue="all" className="space-y-4">
            <TabsList className="flex-wrap h-auto gap-1">
              <TabsTrigger value="all" className="gap-1">
                All ({result.issues.length})
              </TabsTrigger>
              {Object.entries(grouped).map(([category, issues]) => (
                <TabsTrigger key={category} value={category} className="gap-1">
                  {categoryConfig[category]?.icon}
                  {(categoryConfig[category]?.label ?? "").trim() !== ""
                    ? categoryConfig[category]?.label
                    : category}{" "}
                  ({issues.length})
                </TabsTrigger>
              ))}
            </TabsList>

            <TabsContent value="all">
              <Card>
                <CardHeader>
                  <CardTitle>All Issues</CardTitle>
                  <CardDescription>
                    {result.issues.length} issues found
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <ScrollArea className="h-[500px]">
                    <div className="space-y-3">
                      {result.issues
                        .sort((a, b) => {
                          const order = { error: 0, warning: 1, info: 2 };
                          return (
                            (order[a.severity as keyof typeof order] || 2) -
                            (order[b.severity as keyof typeof order] || 2)
                          );
                        })
                        .map((issue) => (
                          <IssueCard
                            key={issue.id}
                            issue={issue}
                            onCopy={copyToClipboard}
                            copied={copiedId === issue.id}
                          />
                        ))}
                    </div>
                  </ScrollArea>
                </CardContent>
              </Card>
            </TabsContent>

            {Object.entries(grouped).map(([category, issues]) => (
              <TabsContent key={category} value={category}>
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      {categoryConfig[category]?.icon}
                      {(categoryConfig[category]?.label ?? "").trim() !== ""
                        ? categoryConfig[category]?.label
                        : category}
                    </CardTitle>
                    <CardDescription>{issues.length} issues</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <ScrollArea className="h-[500px]">
                      <div className="space-y-3">
                        {issues.map((issue) => (
                          <IssueCard
                            key={issue.id}
                            issue={issue}
                            onCopy={copyToClipboard}
                            copied={copiedId === issue.id}
                          />
                        ))}
                      </div>
                    </ScrollArea>
                  </CardContent>
                </Card>
              </TabsContent>
            ))}
          </Tabs>
        )}
    </div>
  );
}

function IssueCard({
  issue,
  onCopy,
  copied,
}: {
  issue: CodeIssue;
  onCopy: (issue: CodeIssue) => Promise<void>;
  copied: boolean;
}): React.ReactElement {
  const severity =
    severityConfig[issue.severity as keyof typeof severityConfig] !== undefined
      ? severityConfig[issue.severity as keyof typeof severityConfig]
      : severityConfig.info;
  const category = categoryConfig[issue.category];

  return (
    <div className="p-4 rounded-lg border bg-card hover:bg-accent/50 transition-colors">
      <div className="flex items-start justify-between gap-4">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-2 flex-wrap">
            <Badge className={severity.color}>
              {severity.icon}
              <span className="ml-1">{issue.severity}</span>
            </Badge>
            <span
              className={`text-xs ${(category?.color ?? "").trim() !== "" ? category?.color : "text-muted-foreground"}`}
            >
              {(category?.label ?? "").trim() !== ""
                ? category?.label
                : issue.category}
            </span>
            {(issue.rule ?? "").trim() !== "" && (
              <Badge variant="outline" className="text-xs">
                {issue.rule}
              </Badge>
            )}
          </div>

          <p className="text-sm mb-2">{issue.message}</p>

          <div className="text-xs text-muted-foreground font-mono">
            {issue.file}:{issue.line}
            {(issue.column ?? 0) !== 0 ? `:${issue.column}` : ""}
          </div>
        </div>

        <Button
          variant="ghost"
          size="icon"
          className="shrink-0"
          onClick={() => void onCopy(issue)}
        >
          {copied ? (
            <CheckCircle className="h-4 w-4 text-green-500" />
          ) : (
            <Copy className="h-4 w-4" />
          )}
        </Button>
      </div>
    </div>
  );
}
