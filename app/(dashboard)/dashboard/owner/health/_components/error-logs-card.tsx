"use client";

import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  getSentryIssuesAction,
  type SentryIssuesResult,
  type SentryIssue,
} from "@/app/actions/owner/sentry";
import {
  RefreshCw,
  XCircle,
  CheckCircle2,
  AlertTriangle,
  AlertOctagon,
  Bug,
  ExternalLink,
  Copy,
  Wand2,
  Clock,
  Users,
  Hash,
  FileCode,
  ClipboardCheck,
  Info,
  Flame,
} from "lucide-react";
import { toast } from "sonner";

function LevelBadge({ level }: { level: SentryIssue["level"] }) {
  const styles = {
    fatal: "bg-red-600 text-white",
    error: "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300",
    warning: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300",
    info: "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300",
  };

  const icons = {
    fatal: <Flame className="h-3 w-3 mr-1" />,
    error: <XCircle className="h-3 w-3 mr-1" />,
    warning: <AlertTriangle className="h-3 w-3 mr-1" />,
    info: <Info className="h-3 w-3 mr-1" />,
  };

  return (
    <span className={`inline-flex items-center text-xs px-2 py-0.5 rounded-full font-medium ${styles[level]}`}>
      {icons[level]}
      {level.toUpperCase()}
    </span>
  );
}

function StatusBadge({ status }: { status: SentryIssue["status"] }) {
  const styles = {
    resolved: "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300",
    unresolved: "bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-300",
    ignored: "bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-300",
  };

  return (
    <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${styles[status]}`}>
      {status}
    </span>
  );
}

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

export function ErrorLogsCard() {
  const [result, setResult] = useState<SentryIssuesResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState("unresolved");

  const fetchIssues = async (query?: string) => {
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
      console.error("Failed to fetch issues:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleTabChange = (tab: string) => {
    setActiveTab(tab);
    const queries: Record<string, string> = {
      unresolved: "is:unresolved",
      all: "",
      errors: "level:error",
      warnings: "level:warning",
      resolved: "is:resolved",
    };
    fetchIssues(queries[tab]);
  };

  // Generate AI prompt for single issue
  const generateAIPrompt = (issue: SentryIssue) => {
    return `🐛 Sentry Error - Need Help Fixing:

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

  // Generate AI prompt for all issues
  const generateFullAIPrompt = () => {
    if (!result || result.issues.length === 0) return "";

    const errors = result.issues.filter((i) => i.level === "error" || i.level === "fatal");
    const warnings = result.issues.filter((i) => i.level === "warning");

    let prompt = `🐛 Sentry Error Report - Need Help:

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
      prompt += `## 🔴 ERRORS (Fix First!)\n\n`;
      errors.slice(0, 10).forEach((issue, i) => {
        prompt += `### ${i + 1}. ${issue.title}\n`;
        prompt += `- **File:** ${issue.metadata.filename || issue.culprit}\n`;
        prompt += `- **Occurrences:** ${issue.count} times\n`;
        prompt += `- **Users affected:** ${issue.userCount}\n`;
        prompt += `- **Last seen:** ${formatTimeAgo(issue.lastSeen)}\n\n`;
      });
    }

    if (warnings.length > 0) {
      prompt += `## 🟡 WARNINGS\n\n`;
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
    toast.success("Copied! Paste to AI for help fixing this error");
    setTimeout(() => setCopiedId(null), 2000);
  };

  const copyAllForAI = async () => {
    const prompt = generateFullAIPrompt();
    await navigator.clipboard.writeText(prompt);
    toast.success("Copied full report! Paste to AI for comprehensive help");
  };

  useEffect(() => {
    fetchIssues();
  }, []);

  if (loading && !result) {
    return (
      <Card>
        <CardContent className="flex items-center justify-center py-12">
          <RefreshCw className="h-6 w-6 animate-spin text-muted-foreground" />
          <span className="ml-2 text-muted-foreground">
            Fetching errors from Sentry...
          </span>
        </CardContent>
      </Card>
    );
  }

  if (result?.errorMessage) {
    return (
      <div className="space-y-4">
        <Card className="border-yellow-200 dark:border-yellow-800 bg-yellow-50 dark:bg-yellow-950/30">
          <CardContent className="py-6">
            <div className="flex items-start gap-3">
              <AlertTriangle className="h-5 w-5 text-yellow-600 dark:text-yellow-400 mt-0.5" />
              <div>
                <h3 className="font-medium text-yellow-800 dark:text-yellow-200">
                  Sentry Connection Issue
                </h3>
                <p className="text-sm text-yellow-700 dark:text-yellow-300 mt-1">
                  {result.errorMessage}
                </p>
                <div className="mt-4 space-y-2">
                  <p className="text-xs text-yellow-600 dark:text-yellow-400">
                    To fix this, create a new Auth Token with these permissions:
                  </p>
                  <ul className="text-xs text-yellow-600 dark:text-yellow-400 list-disc list-inside">
                    <li>project:read</li>
                    <li>event:read</li>
                    <li>org:read</li>
                  </ul>
                  <a
                    href="https://sentry.io/settings/account/api/auth-tokens/new-token/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs text-blue-600 hover:text-blue-700 mt-2"
                  >
                    Create new token on Sentry
                    <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
              </div>
            </div>
            <div className="mt-4">
              <Button onClick={() => fetchIssues()} variant="outline" size="sm">
                <RefreshCw className="h-4 w-4 mr-2" />
                Retry
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Test Page Link */}
        <Card>
          <CardContent className="py-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-medium">Test Sentry Integration</h3>
                <p className="text-sm text-muted-foreground">
                  Trigger test errors to verify Sentry is working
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

  const hasIssues = result.issues.length > 0;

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
              <span className="text-sm text-muted-foreground">Error Health</span>
              {result.status === "ok" && (
                <Badge className="bg-green-500 hover:bg-green-600 text-white">No Errors</Badge>
              )}
              {result.status === "warning" && (
                <Badge className="bg-yellow-500 hover:bg-yellow-600 text-white">Warnings</Badge>
              )}
              {result.status === "error" && (
                <Badge variant="destructive">Errors Found</Badge>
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
          <Button onClick={() => fetchIssues()} variant="outline" size="sm" disabled={loading}>
            <RefreshCw className={`h-4 w-4 mr-2 ${loading ? "animate-spin" : ""}`} />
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
            <CardTitle className="text-sm font-medium">Total Issues</CardTitle>
            <Bug className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{result.summary.total}</div>
            <p className="text-xs text-muted-foreground">in Sentry</p>
          </CardContent>
        </Card>

        <Card className="border-red-200 dark:border-red-800">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Errors</CardTitle>
            <AlertOctagon className="h-4 w-4 text-red-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-500">{result.summary.errors}</div>
            <p className="text-xs text-muted-foreground">need fixing</p>
          </CardContent>
        </Card>

        <Card className="border-yellow-200 dark:border-yellow-800">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Warnings</CardTitle>
            <AlertTriangle className="h-4 w-4 text-yellow-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-yellow-500">{result.summary.warnings}</div>
            <p className="text-xs text-muted-foreground">should review</p>
          </CardContent>
        </Card>

        <Card className="border-orange-200 dark:border-orange-800">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Unresolved</CardTitle>
            <Clock className="h-4 w-4 text-orange-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-orange-500">{result.summary.unresolved}</div>
            <p className="text-xs text-muted-foreground">pending</p>
          </CardContent>
        </Card>
      </div>

      {/* Issues List */}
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
                  <RefreshCw className="h-5 w-5 animate-spin text-muted-foreground" />
                </div>
              ) : result.issues.length > 0 ? (
                <ScrollArea className="h-[400px]">
                  <div className="space-y-3">
                    {result.issues.map((issue) => (
                      <div
                        key={issue.id}
                        className={`flex items-start gap-4 p-4 rounded-lg border transition-colors group ${
                          issue.level === "error" || issue.level === "fatal"
                            ? "bg-red-50 dark:bg-red-950/30 border-red-200 dark:border-red-800"
                            : issue.level === "warning"
                            ? "bg-yellow-50 dark:bg-yellow-950/30 border-yellow-200 dark:border-yellow-800"
                            : "bg-card hover:bg-accent/50"
                        }`}
                      >
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-1 flex-wrap">
                            <LevelBadge level={issue.level} />
                            <StatusBadge status={issue.status} />
                            <Badge variant="outline" className="gap-1">
                              <Hash className="h-3 w-3" />
                              {issue.shortId}
                            </Badge>
                          </div>

                          <h4 className="font-medium text-sm truncate" title={issue.title}>
                            {issue.title}
                          </h4>

                          <div className="flex items-center gap-4 mt-2 text-xs text-muted-foreground">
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
                            onClick={() => copyIssueForAI(issue)}
                            variant="ghost"
                            size="sm"
                            className="opacity-0 group-hover:opacity-100 transition-opacity"
                            title="Copy for AI"
                          >
                            {copiedId === issue.id ? (
                              <ClipboardCheck className="h-4 w-4 text-green-500" />
                            ) : (
                              <Copy className="h-4 w-4" />
                            )}
                          </Button>
                          <a
                            href={issue.permalink}
                            target="_blank"
                            rel="noopener noreferrer"
                          >
                            <Button variant="ghost" size="sm">
                              <ExternalLink className="h-4 w-4" />
                            </Button>
                          </a>
                        </div>
                      </div>
                    ))}
                  </div>
                </ScrollArea>
              ) : (
                <div className="flex flex-col items-center justify-center py-12 text-center">
                  <CheckCircle2 className="h-12 w-12 text-green-500 mb-4" />
                  <h3 className="text-lg font-medium text-green-800 dark:text-green-200">
                    No Issues Found! 🎉
                  </h3>
                  <p className="text-sm text-muted-foreground mt-1">
                    Your application is running smoothly.
                  </p>
                </div>
              )}
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>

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
