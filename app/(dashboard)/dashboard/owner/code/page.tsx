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
  advancedCodeAuditAction,
  type AdvancedCodeAuditResult,
  type CodeIssue,
} from "@/app/actions/owner/advanced-code-audit";
import {
  AlertOctagon,
  AlertTriangle,
  CheckCircle,
  Code2,
  Copy,
  Database,
  FileCode,
  Globe,
  Loader2,
  RefreshCw,
  Shield,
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
  security: {
    icon: <Shield className="h-4 w-4" />,
    label: "Security",
    color: "text-red-500",
  },
  "error-handling": {
    icon: <AlertTriangle className="h-4 w-4" />,
    label: "Error Handling",
    color: "text-orange-500",
  },
  typescript: {
    icon: <Code2 className="h-4 w-4" />,
    label: "TypeScript",
    color: "text-blue-500",
  },
  react: {
    icon: <Zap className="h-4 w-4" />,
    label: "React",
    color: "text-cyan-500",
  },
  api: {
    icon: <Globe className="h-4 w-4" />,
    label: "API",
    color: "text-green-500",
  },
  database: {
    icon: <Database className="h-4 w-4" />,
    label: "Database",
    color: "text-yellow-500",
  },
  backend: {
    icon: <FileCode className="h-4 w-4" />,
    label: "Backend",
    color: "text-purple-500",
  },
};

const severityConfig = {
  critical: {
    color: "bg-red-600 text-white",
    icon: <AlertOctagon className="h-3 w-3" />,
  },
  high: {
    color: "bg-orange-500 text-white",
    icon: <AlertTriangle className="h-3 w-3" />,
  },
  medium: {
    color: "bg-yellow-500 text-white",
    icon: <AlertTriangle className="h-3 w-3" />,
  },
  low: { color: "bg-blue-500 text-white", icon: <Code2 className="h-3 w-3" /> },
};

export default function CodeQualityPage(): React.ReactElement {
  const [result, setResult] = useState<AdvancedCodeAuditResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const runAudit = async (): Promise<void> => {
    setLoading(true);
    try {
      const response = await advancedCodeAuditAction({});
      if (response.success && response.data) {
        setResult(response.data);
      }
    } catch (error) {
      logError("[CodeAudit] Error:", error);
      toast.error("Failed to run code audit");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void runAudit();
  }, []);

  const copyToClipboard = async (issue: CodeIssue): Promise<void> => {
    const prompt = `Fix this code issue:

**File:** ${issue.file}
**Line:** ${issue.line}
**Category:** ${issue.category}
**Severity:** ${issue.severity}

**Problem:**
${issue.title}
${issue.description}

**Code:**
\`\`\`
${(issue.code ?? "") !== "" ? issue.code : "N/A"}
\`\`\`

**Suggested Fix:**
${(issue.fix ?? "") !== "" ? issue.fix : "Review and fix the issue"}`;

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
        if (acc[issue.category] === null || acc[issue.category] === undefined)
          acc[issue.category] = [];
        acc[issue.category].push(issue);
        return acc;
      },
      {} as Record<string, CodeIssue[]>,
    );
  };

  if (loading === true && (result === null || result === undefined)) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="text-center space-y-4">
          <Loader2 className="h-8 w-8 animate-spin mx-auto text-primary" />
          <p className="text-muted-foreground">Running code audit...</p>
        </div>
      </div>
    );
  }

  const grouped =
    result !== null && result !== undefined
      ? groupByCategory(result.issues)
      : {};

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Code Quality</h1>
          <p className="text-muted-foreground">
            Security, best practices, and code audit results
          </p>
        </div>
        <Button
          onClick={() => void runAudit()}
          variant="outline"
          disabled={loading}
        >
          <RefreshCw
            className={`h-4 w-4 mr-2 ${loading ? "animate-spin" : ""}`}
          />
          {loading ? "Scanning..." : "Run Audit"}
        </Button>
      </div>

      {/* Score Card */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Code Quality Score</CardTitle>
              <CardDescription>
                Scanned {result?.summary.filesScanned ?? 0} files,{" "}
                {(result?.summary.linesScanned ?? 0).toLocaleString()} lines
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
            (result?.summary.critical ?? 0) > 0 ? "border-red-500/50" : ""
          }
        >
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-2">
              <AlertOctagon className="h-4 w-4 text-red-500" />
              Critical
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-red-500">
              {result?.summary.critical ?? 0}
            </div>
          </CardContent>
        </Card>

        <Card
          className={
            (result?.summary.high ?? 0) > 0 ? "border-orange-500/50" : ""
          }
        >
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-orange-500" />
              High
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-orange-500">
              {result?.summary.high ?? 0}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-yellow-500" />
              Medium
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-yellow-500">
              {result?.summary.medium ?? 0}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-2">
              <Code2 className="h-4 w-4 text-blue-500" />
              Low
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-blue-500">
              {result?.summary.low ?? 0}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* No Issues */}
      {result?.summary.total === 0 && (
        <Card className="border-green-500/50 bg-green-500/5">
          <CardContent className="flex items-center justify-center py-12">
            <div className="text-center">
              <CheckCircle className="h-12 w-12 text-green-500 mx-auto mb-4" />
              <h3 className="text-xl font-semibold text-green-600">
                All Clear!
              </h3>
              <p className="text-muted-foreground">No code issues detected</p>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Issues by Category */}
      {result && result.summary.total > 0 && (
        <Tabs defaultValue="all" className="space-y-4">
          <TabsList className="flex-wrap h-auto gap-1">
            <TabsTrigger value="all" className="gap-1">
              All ({result.summary.total})
            </TabsTrigger>
            {Object.entries(grouped).map(([category, issues]) => (
              <TabsTrigger key={category} value={category} className="gap-1">
                {categoryConfig[category]?.icon}
                {categoryConfig[category]?.label || category} ({issues.length})
              </TabsTrigger>
            ))}
          </TabsList>

          <TabsContent value="all">
            <Card>
              <CardHeader>
                <CardTitle>All Issues</CardTitle>
                <CardDescription>
                  {result.summary.total} issues found
                </CardDescription>
              </CardHeader>
              <CardContent>
                <ScrollArea className="h-[500px]">
                  <div className="space-y-3">
                    {result.issues.map((issue) => (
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
                    {categoryConfig[category]?.label || category}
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
  const severity = severityConfig[issue.severity];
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
            <span className={`text-xs ${category?.color}`}>
              {(category?.label ?? "") !== ""
                ? (category?.label ?? "")
                : issue.category}
            </span>
          </div>

          <h4 className="font-medium text-sm mb-1">{issue.title}</h4>
          <p className="text-xs text-muted-foreground mb-2">
            {issue.description}
          </p>

          <div className="text-xs text-muted-foreground font-mono">
            {issue.file}:{issue.line}
          </div>

          {(issue.code ?? "") !== "" && (
            <pre className="mt-2 p-2 bg-muted rounded text-xs overflow-x-auto">
              {issue.code}
            </pre>
          )}

          {(issue.fix ?? "") !== "" && (
            <p className="mt-2 text-xs text-green-600">
              <strong>Fix:</strong> {issue.fix}
            </p>
          )}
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
