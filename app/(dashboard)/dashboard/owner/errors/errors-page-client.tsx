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
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import {
  getSentryIssuesAction,
  type SentryIssuesResult,
  type SentryIssue,
} from "@/app/actions/owner/sentry";
import {
  AlertOctagon,
  AlertTriangle,
  Bug,
  CheckCircle,
  Clock,
  Copy,
  ExternalLink,
  FileCode,
  Flame,
  Hash,
  Info,
  Loader2,
  RefreshCw,
  Users,
  Wand2,
  XCircle,
} from "lucide-react";
import { useState, useCallback } from "react";
import { toast } from "sonner";
import { logError } from "@/lib/logger/newrelic";

function formatTimeAgo(dateString: string): string {
  const date = new Date(dateString);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / (1000 * 60));
  const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

  if (diffMins < 60) return `${diffMins}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffDays < 7) return `${diffDays}d ago`;
  return date.toLocaleDateString();
}

interface ErrorsPageClientProps {
  initialResult: SentryIssuesResult | null;
}

export function ErrorsPageClient({ initialResult }: ErrorsPageClientProps) {
  const [result, setResult] = useState<SentryIssuesResult | null>(
    initialResult,
  );
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState("unresolved");
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const fetchIssues = useCallback(async (query?: string) => {
    setLoading(true);
    try {
      const response = await getSentryIssuesAction({
        query: query || "is:unresolved",
        limit: 50,
      });
      if (response.success && response.data) {
        setResult(response.data);
      }
    } catch (error) {
      logError("[ErrorLogs] Error:", error);
      toast.error("Failed to fetch errors from Sentry");
    } finally {
      setLoading(false);
    }
  }, []);

  const handleTabChange = useCallback(
    (tab: string) => {
      setActiveTab(tab);
      const queries: Record<string, string> = {
        unresolved: "is:unresolved",
        all: "",
        errors: "level:error",
        warnings: "level:warning",
        resolved: "is:resolved",
      };
      void fetchIssues(queries[tab]);
    },
    [fetchIssues],
  );

  const generateAIPrompt = (issue: SentryIssue) => {
    return `Sentry Error - Need Help Fixing:

**Error:** ${issue.title}
**Level:** ${issue.level.toUpperCase()}
**Status:** ${issue.status}
**Occurrences:** ${issue.count} times
**Affected Users:** ${issue.userCount}

**Location:**
- File: ${issue.metadata.filename || issue.culprit}
- Function: ${issue.metadata.function || "N/A"}

**Error Details:**
- Type: ${issue.metadata.type || "Unknown"}
- Message: ${issue.metadata.value || issue.title}

**Timeline:**
- First seen: ${new Date(issue.firstSeen).toLocaleString()}
- Last seen: ${new Date(issue.lastSeen).toLocaleString()}

**Sentry Link:** ${issue.permalink}

**Tech Stack:** Next.js 14, TypeScript, Drizzle ORM, Supabase

**What I need:**
1. Explain why this error is happening
2. Show me how to reproduce it
3. Provide a fix with code examples
4. How to prevent this in the future`;
  };

  const generateFullAIPrompt = () => {
    if (!result || result.issues.length === 0) return "";

    const errors = result.issues.filter(
      (i) => i.level === "error" || i.level === "fatal",
    );
    const warnings = result.issues.filter((i) => i.level === "warning");

    let prompt = `Sentry Error Report - Need Help:

**Overall Score:** ${result.score}/100
**Status:** ${result.status.toUpperCase()}

**Summary:**
- Total Issues: ${result.summary.total}
- Errors: ${result.summary.errors}
- Warnings: ${result.summary.warnings}
- Unresolved: ${result.summary.unresolved}

---

`;

    if (errors.length > 0) {
      prompt += `## ERRORS (Fix First!)\n\n`;
      errors.slice(0, 10).forEach((issue, i) => {
        prompt += `### ${i + 1}. ${issue.title}\n`;
        prompt += `- **File:** ${issue.metadata.filename || issue.culprit}\n`;
        prompt += `- **Occurrences:** ${issue.count} times\n`;
        prompt += `- **Users affected:** ${issue.userCount}\n`;
        prompt += `- **Last seen:** ${formatTimeAgo(issue.lastSeen)}\n\n`;
      });
    }

    if (warnings.length > 0) {
      prompt += `## WARNINGS\n\n`;
      warnings.slice(0, 5).forEach((issue, i) => {
        prompt += `${i + 1}. **${issue.title}** - ${issue.count} occurrences\n`;
      });
    }

    prompt += `\n---\n\n`;
    prompt += `**Tech Stack:** Next.js 14, TypeScript, Drizzle ORM, Supabase\n\n`;
    prompt += `Please help me:\n`;
    prompt += `1. Prioritize which errors to fix first\n`;
    prompt += `2. Provide fixes with code examples\n`;
    prompt += `3. Suggest error monitoring best practices\n`;

    return prompt;
  };

  const copyIssueForAI = async (issue: SentryIssue) => {
    const prompt = generateAIPrompt(issue);
    await navigator.clipboard.writeText(prompt);
    setCopiedId(issue.id);
    toast.success("Copied! Paste to AI for help");
    setTimeout(() => setCopiedId(null), 2000);
  };

  const copyAllForAI = async () => {
    const prompt = generateFullAIPrompt();
    await navigator.clipboard.writeText(prompt);
    toast.success("Copied full report!");
  };

  const getScoreColor = (score: number) => {
    if (score >= 80) return "text-green-500";
    if (score >= 60) return "text-yellow-500";
    if (score >= 40) return "text-orange-500";
    return "text-red-500";
  };

  // Show setup help if Sentry is not configured
  if (result?.errorMessage) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Error Logs</h1>
          <p className="text-muted-foreground">
            Real-time error tracking with Sentry
          </p>
        </div>

        <Alert className="border-yellow-500/50 bg-yellow-500/10">
          <AlertTriangle className="h-4 w-4 text-yellow-500" />
          <AlertTitle>Sentry Connection Issue</AlertTitle>
          <AlertDescription>
            <p className="mb-4">{result.errorMessage}</p>
            <p className="text-sm mb-2">
              To fix this, create a new Auth Token with these permissions:
            </p>
            <ul className="text-sm list-disc list-inside mb-4">
              <li>project:read</li>
              <li>event:read</li>
              <li>org:read</li>
            </ul>
            <a
              href="https://sentry.io/settings/account/api/auth-tokens/new-token/"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-sm text-blue-500 hover:text-blue-600"
            >
              Create new token on Sentry
              <ExternalLink className="h-3 w-3" />
            </a>
          </AlertDescription>
        </Alert>

        <Card>
          <CardContent className="py-6">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-medium">Test Sentry Integration</h3>
                <p className="text-sm text-muted-foreground">
                  Trigger test errors to verify Sentry is working
                </p>
              </div>
              <div className="flex gap-2">
                <Button
                  onClick={() => void fetchIssues()}
                  variant="outline"
                  size="sm"
                  disabled={loading}
                >
                  <RefreshCw
                    className={`h-4 w-4 mr-2 ${loading ? "animate-spin" : ""}`}
                  />
                  Retry
                </Button>
                <a href="/sentry-example-page" target="_blank">
                  <Button variant="outline" size="sm">
                    <Bug className="h-4 w-4 mr-2" />
                    Test Page
                  </Button>
                </a>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!result) return null;

  const hasIssues = result.issues.length > 0;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Error Logs</h1>
          <p className="text-muted-foreground">
            Real-time error tracking with Sentry
          </p>
        </div>
        <div className="flex gap-2">
          {hasIssues && (
            <Button
              onClick={() => void copyAllForAI()}
              className="bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600"
            >
              <Wand2 className="h-4 w-4 mr-2" />
              Copy All for AI
            </Button>
          )}
          <Button
            onClick={() => void fetchIssues()}
            variant="outline"
            disabled={loading}
          >
            <RefreshCw
              className={`h-4 w-4 mr-2 ${loading ? "animate-spin" : ""}`}
            />
            Refresh
          </Button>
        </div>
      </div>

      {/* Score Card */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Error Health Score</CardTitle>
              <CardDescription>
                Last checked: {new Date(result.checkedAt).toLocaleTimeString()}
              </CardDescription>
            </div>
            <Badge
              variant={
                result.status === "ok"
                  ? "default"
                  : result.status === "warning"
                    ? "secondary"
                    : "destructive"
              }
            >
              {result.status === "ok"
                ? "No Errors"
                : result.status === "warning"
                  ? "Warnings"
                  : "Errors Found"}
            </Badge>
          </div>
        </CardHeader>
        <CardContent>
          <div className="flex items-center gap-6">
            <div
              className={`text-6xl font-bold ${getScoreColor(result.score)}`}
            >
              {result.score}
            </div>
            <Progress value={result.score} className="flex-1 h-4" />
          </div>
        </CardContent>
      </Card>

      {/* Summary Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-2">
              <Bug className="h-4 w-4 text-muted-foreground" />
              Total Issues
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">{result.summary.total}</div>
          </CardContent>
        </Card>

        <Card className={result.summary.errors > 0 ? "border-red-500/50" : ""}>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-2">
              <AlertOctagon className="h-4 w-4 text-red-500" />
              Errors
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-red-500">
              {result.summary.errors}
            </div>
          </CardContent>
        </Card>

        <Card
          className={result.summary.warnings > 0 ? "border-yellow-500/50" : ""}
        >
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-yellow-500" />
              Warnings
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-yellow-500">
              {result.summary.warnings}
            </div>
          </CardContent>
        </Card>

        <Card
          className={
            result.summary.unresolved > 0 ? "border-orange-500/50" : ""
          }
        >
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-2">
              <Clock className="h-4 w-4 text-orange-500" />
              Unresolved
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-orange-500">
              {result.summary.unresolved}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* No Issues */}
      {!hasIssues && (
        <Card className="border-green-500/50 bg-green-500/5">
          <CardContent className="flex items-center justify-center py-12">
            <div className="text-center">
              <CheckCircle className="h-12 w-12 text-green-500 mx-auto mb-4" />
              <h3 className="text-xl font-semibold text-green-600">
                No Issues Found!
              </h3>
              <p className="text-muted-foreground">
                Your application is running smoothly
              </p>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Issues List */}
      {hasIssues && (
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="flex items-center gap-2">
                <Bug className="h-5 w-5" />
                Sentry Issues
              </CardTitle>
              <a
                href={`https://sentry.io/organizations/${process.env.NEXT_PUBLIC_SENTRY_ORG || "nnh-ai-studio"}/issues/`}
                target="_blank"
                rel="noopener noreferrer"
                className="text-sm text-blue-500 hover:text-blue-600 flex items-center gap-1"
              >
                Open Sentry Dashboard
                <ExternalLink className="h-3 w-3" />
              </a>
            </div>
          </CardHeader>
          <CardContent>
            <Tabs value={activeTab} onValueChange={handleTabChange}>
              <TabsList className="mb-4">
                <TabsTrigger value="unresolved">Unresolved</TabsTrigger>
                <TabsTrigger value="errors">Errors</TabsTrigger>
                <TabsTrigger value="warnings">Warnings</TabsTrigger>
                <TabsTrigger value="resolved">Resolved</TabsTrigger>
                <TabsTrigger value="all">All</TabsTrigger>
              </TabsList>

              <TabsContent value={activeTab}>
                {loading ? (
                  <div className="flex items-center justify-center py-8">
                    <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
                  </div>
                ) : result.issues.length > 0 ? (
                  <ScrollArea className="h-[500px]">
                    <div className="space-y-3">
                      {result.issues.map((issue) => (
                        <IssueCard
                          key={issue.id}
                          issue={issue}
                          onCopy={copyIssueForAI}
                          copied={copiedId === issue.id}
                        />
                      ))}
                    </div>
                  </ScrollArea>
                ) : (
                  <div className="flex flex-col items-center justify-center py-12 text-center">
                    <CheckCircle className="h-12 w-12 text-green-500 mb-4" />
                    <h3 className="text-lg font-medium text-green-600">
                      No Issues Found!
                    </h3>
                    <p className="text-sm text-muted-foreground">
                      Your application is running smoothly.
                    </p>
                  </div>
                )}
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>
      )}

      {/* Test Page Link */}
      <Card>
        <CardContent className="py-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-medium">Test Sentry Integration</h3>
              <p className="text-sm text-muted-foreground">
                Trigger test errors to verify everything is working
              </p>
            </div>
            <a href="/sentry-example-page" target="_blank">
              <Button variant="outline" size="sm">
                <Bug className="h-4 w-4 mr-2" />
                Open Test Page
              </Button>
            </a>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function IssueCard({
  issue,
  onCopy,
  copied,
}: {
  issue: SentryIssue;
  onCopy: (issue: SentryIssue) => Promise<void>;
  copied: boolean;
}) {
  const levelConfig = {
    fatal: {
      icon: <Flame className="h-3 w-3" />,
      color: "bg-red-600 text-white",
    },
    error: {
      icon: <XCircle className="h-3 w-3" />,
      color: "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300",
    },
    warning: {
      icon: <AlertTriangle className="h-3 w-3" />,
      color:
        "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300",
    },
    info: {
      icon: <Info className="h-3 w-3" />,
      color: "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300",
    },
  };

  const statusConfig = {
    resolved:
      "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300",
    unresolved:
      "bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-300",
    ignored: "bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-300",
  };

  const level = levelConfig[issue.level] || levelConfig.info;
  const bgColor =
    issue.level === "error" || issue.level === "fatal"
      ? "bg-red-50 dark:bg-red-950/30 border-red-200 dark:border-red-800"
      : issue.level === "warning"
        ? "bg-yellow-50 dark:bg-yellow-950/30 border-yellow-200 dark:border-yellow-800"
        : "bg-card hover:bg-accent/50";

  return (
    <div
      className={`flex items-start gap-4 p-4 rounded-lg border transition-colors group ${bgColor}`}
    >
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 mb-1 flex-wrap">
          <span
            className={`inline-flex items-center text-xs px-2 py-0.5 rounded-full font-medium ${level.color}`}
          >
            {level.icon}
            <span className="ml-1">{issue.level.toUpperCase()}</span>
          </span>
          <span
            className={`text-xs px-2 py-0.5 rounded-full font-medium ${statusConfig[issue.status]}`}
          >
            {issue.status}
          </span>
          <Badge variant="outline" className="gap-1">
            <Hash className="h-3 w-3" />
            {issue.shortId}
          </Badge>
        </div>

        <h4 className="font-medium text-sm truncate" title={issue.title}>
          {issue.title}
        </h4>

        <div className="flex items-center gap-4 mt-2 text-xs text-muted-foreground flex-wrap">
          <span className="flex items-center gap-1">
            <FileCode className="h-3 w-3" />
            {issue.metadata.filename || issue.culprit}
          </span>
          <span className="flex items-center gap-1">
            <Bug className="h-3 w-3" />
            {issue.count}x
          </span>
          <span className="flex items-center gap-1">
            <Users className="h-3 w-3" />
            {issue.userCount} users
          </span>
          <span className="flex items-center gap-1">
            <Clock className="h-3 w-3" />
            {formatTimeAgo(issue.lastSeen)}
          </span>
        </div>
      </div>

      <div className="flex items-center gap-2">
        <Button
          onClick={() => void onCopy(issue)}
          variant="ghost"
          size="sm"
          className="opacity-0 group-hover:opacity-100 transition-opacity"
          title="Copy for AI"
        >
          {copied ? (
            <CheckCircle className="h-4 w-4 text-green-500" />
          ) : (
            <Copy className="h-4 w-4" />
          )}
        </Button>
        <a href={issue.permalink} target="_blank" rel="noopener noreferrer">
          <Button variant="ghost" size="sm">
            <ExternalLink className="h-4 w-4" />
          </Button>
        </a>
      </div>
    </div>
  );
}
