"use client";

import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  checkCodeQualityAction,
  type CodeQualityResult,
  type CodeIssue,
} from "@/app/actions/owner/code-audit";
import {
  Code2,
  AlertTriangle,
  RefreshCw,
  CheckCircle2,
  XCircle,
  Bug,
  Shield,
  FileWarning,
  Package,
  ListTodo,
  ChevronRight,
  Zap,
  Copy,
  ClipboardCheck,
  Wand2,
} from "lucide-react";
import { toast } from "sonner";

export function CodeQualityCard() {
  const [result, setResult] = useState<CodeQualityResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [fullScan, setFullScan] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const runAudit = async (full = false) => {
    setLoading(true);
    setError(null);
    setFullScan(full);
    try {
      const response = await checkCodeQualityAction({ fullScan: full });
      if (response.success && response.data) {
        setResult(response.data);
      } else {
        setError(response.error || "Failed to run code audit");
      }
    } catch {
      setError("An unexpected error occurred");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    runAudit(false);
  }, []);

  // Generate AI-ready prompt for a single issue
  const generateAIPrompt = (issue: CodeIssue) => {
    return `🔧 Fix this code issue:

**Category:** ${getCategoryLabel(issue.category)}
**Severity:** ${issue.severity.toUpperCase()}
**File:** ${issue.file}
**Line:** ${issue.line}${issue.column ? `, Column: ${issue.column}` : ""}
${issue.rule ? `**Rule:** ${issue.rule}` : ""}

**Problem:**
${issue.message}

**Instructions:**
Please fix this issue in the file. Show me the corrected code.`;
  };

  // Generate AI-ready prompt for all issues
  const generateFullAIPrompt = (issues: CodeIssue[]) => {
    const grouped = issues.reduce((acc, issue) => {
      const key = issue.severity;
      if (!acc[key]) acc[key] = [];
      acc[key].push(issue);
      return acc;
    }, {} as Record<string, CodeIssue[]>);

    let prompt = `🔧 Code Audit Report - Please fix these issues:\n\n`;
    prompt += `**Summary:** ${issues.length} issues found\n`;
    prompt += `- Errors: ${grouped.error?.length || 0}\n`;
    prompt += `- Warnings: ${grouped.warning?.length || 0}\n`;
    prompt += `- Info: ${grouped.info?.length || 0}\n\n`;
    prompt += `---\n\n`;

    // Errors first
    if (grouped.error?.length) {
      prompt += `## 🔴 ERRORS (Fix these first!)\n\n`;
      grouped.error.forEach((issue, i) => {
        prompt += `### ${i + 1}. ${issue.file}:${issue.line}\n`;
        prompt += `- **Rule:** ${issue.rule || "N/A"}\n`;
        prompt += `- **Message:** ${issue.message}\n\n`;
      });
    }

    // Then warnings
    if (grouped.warning?.length) {
      prompt += `## 🟡 WARNINGS\n\n`;
      grouped.warning.forEach((issue, i) => {
        prompt += `### ${i + 1}. ${issue.file}:${issue.line}\n`;
        prompt += `- **Rule:** ${issue.rule || "N/A"}\n`;
        prompt += `- **Message:** ${issue.message}\n\n`;
      });
    }

    // Then info
    if (grouped.info?.length) {
      prompt += `## 🔵 INFO/TODOs\n\n`;
      grouped.info.forEach((issue, i) => {
        prompt += `${i + 1}. \`${issue.file}:${issue.line}\` - ${issue.message}\n`;
      });
    }

    prompt += `\n---\n\n`;
    prompt += `Please fix these issues one by one. Start with the ERRORS first.`;

    return prompt;
  };

  // Copy single issue
  const copyIssueForAI = async (issue: CodeIssue) => {
    const prompt = generateAIPrompt(issue);
    await navigator.clipboard.writeText(prompt);
    setCopiedId(issue.id);
    toast.success("Copied! Paste to AI to fix this issue");
    setTimeout(() => setCopiedId(null), 2000);
  };

  // Copy all issues
  const copyAllForAI = async () => {
    if (!result) return;
    const prompt = generateFullAIPrompt(result.issues);
    await navigator.clipboard.writeText(prompt);
    toast.success(`Copied ${result.issues.length} issues! Paste to AI to fix them`);
  };

  // Copy issues by category
  const copyCategoryForAI = async (category: string, issues: CodeIssue[]) => {
    const prompt = generateFullAIPrompt(issues);
    await navigator.clipboard.writeText(prompt);
    toast.success(`Copied ${issues.length} ${getCategoryLabel(category)} issues!`);
  };

  const getScoreColor = (score: number) => {
    if (score >= 80) return "text-green-500";
    if (score >= 60) return "text-yellow-500";
    if (score >= 40) return "text-orange-500";
    return "text-red-500";
  };

  const getScoreBg = (score: number) => {
    if (score >= 80) return "bg-green-500";
    if (score >= 60) return "bg-yellow-500";
    if (score >= 40) return "bg-orange-500";
    return "bg-red-500";
  };

  const getSeverityBadge = (severity: string) => {
    switch (severity) {
      case "error":
        return <Badge variant="destructive">Error</Badge>;
      case "warning":
        return <Badge className="bg-yellow-500 hover:bg-yellow-600 text-white">Warning</Badge>;
      default:
        return <Badge variant="secondary">Info</Badge>;
    }
  };

  const getCategoryIcon = (category: string) => {
    switch (category) {
      case "eslint":
        return <Code2 className="h-4 w-4" />;
      case "typescript":
        return <Bug className="h-4 w-4" />;
      case "security":
        return <Shield className="h-4 w-4" />;
      case "todo":
        return <ListTodo className="h-4 w-4" />;
      case "dependency":
        return <Package className="h-4 w-4" />;
      case "quality":
        return <FileWarning className="h-4 w-4" />;
      default:
        return <AlertTriangle className="h-4 w-4" />;
    }
  };

  const getCategoryLabel = (category: string) => {
    switch (category) {
      case "eslint":
        return "ESLint";
      case "typescript":
        return "TypeScript";
      case "security":
        return "Security";
      case "todo":
        return "TODO/FIXME";
      case "dependency":
        return "Dependencies";
      case "quality":
        return "Code Quality";
      default:
        return category;
    }
  };

  if (loading) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center justify-center py-12">
          <RefreshCw className="h-8 w-8 animate-spin text-muted-foreground mb-4" />
          <span className="text-muted-foreground">
            {fullScan ? "Running full code audit (this may take a minute)..." : "Running quick code audit..."}
          </span>
        </CardContent>
      </Card>
    );
  }

  if (error) {
    return (
      <Card>
        <CardContent className="py-6">
          <Alert variant="destructive">
            <XCircle className="h-4 w-4" />
            <AlertTitle>Error</AlertTitle>
            <AlertDescription>{error}</AlertDescription>
          </Alert>
          <Button onClick={() => runAudit(false)} variant="outline" className="mt-4">
            <RefreshCw className="h-4 w-4 mr-2" />
            Retry
          </Button>
        </CardContent>
      </Card>
    );
  }

  if (!result) return null;

  const issuesByCategory = result.issues.reduce((acc, issue) => {
    if (!acc[issue.category]) acc[issue.category] = [];
    acc[issue.category].push(issue);
    return acc;
  }, {} as Record<string, CodeIssue[]>);

  return (
    <div className="space-y-6">
      {/* Header with Score */}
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
              <span className="text-sm text-muted-foreground">
                Code Quality Score
              </span>
              {result.status === "ok" ? (
                <Badge className="bg-green-500 hover:bg-green-600 text-white">
                  Healthy
                </Badge>
              ) : result.status === "warning" ? (
                <Badge className="bg-yellow-500 hover:bg-yellow-600 text-white">
                  Needs Attention
                </Badge>
              ) : (
                <Badge variant="destructive">Critical Issues</Badge>
              )}
            </div>
            <div className="text-xs text-muted-foreground mt-1">
              Last checked: {new Date(result.checkedAt).toLocaleTimeString()}
            </div>
          </div>
        </div>
        <div className="flex gap-2">
          {result && result.issues.length > 0 && (
            <Button onClick={copyAllForAI} variant="default" size="sm" className="bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600">
              <Wand2 className="h-4 w-4 mr-2" />
              Copy All for AI
            </Button>
          )}
          <Button onClick={() => runAudit(false)} variant="outline" size="sm">
            <Zap className="h-4 w-4 mr-2" />
            Quick Scan
          </Button>
          <Button onClick={() => runAudit(true)} variant="outline" size="sm">
            <RefreshCw className="h-4 w-4 mr-2" />
            Full Scan
          </Button>
        </div>
      </div>

      {/* Progress Bar */}
      <div className="space-y-2">
        <Progress value={result.score} className={getScoreBg(result.score)} />
      </div>

      {/* Summary Cards */}
      <div className="grid gap-4 md:grid-cols-5">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Errors</CardTitle>
            <XCircle className="h-4 w-4 text-red-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-500">{result.summary.errors}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Warnings</CardTitle>
            <AlertTriangle className="h-4 w-4 text-yellow-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-yellow-500">{result.summary.warnings}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">TODOs</CardTitle>
            <ListTodo className="h-4 w-4 text-blue-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-blue-500">{result.summary.todos}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Security</CardTitle>
            <Shield className="h-4 w-4 text-orange-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-orange-500">{result.summary.securityIssues}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Unused Deps</CardTitle>
            <Package className="h-4 w-4 text-purple-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-purple-500">{result.summary.unusedDeps}</div>
          </CardContent>
        </Card>
      </div>

      {/* Issues by Category */}
      {result.issues.length > 0 ? (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Bug className="h-5 w-5" />
              Issues ({result.issues.length})
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Tabs defaultValue={Object.keys(issuesByCategory)[0] || "all"}>
              <TabsList className="mb-4">
                {Object.entries(issuesByCategory).map(([category, issues]) => (
                  <TabsTrigger key={category} value={category} className="gap-2">
                    {getCategoryIcon(category)}
                    {getCategoryLabel(category)}
                    <Badge variant="secondary" className="ml-1">{issues.length}</Badge>
                  </TabsTrigger>
                ))}
              </TabsList>

              {Object.entries(issuesByCategory).map(([category, issues]) => (
                <TabsContent key={category} value={category}>
                  <div className="flex justify-end mb-3">
                    <Button
                      onClick={() => copyCategoryForAI(category, issues)}
                      variant="outline"
                      size="sm"
                      className="gap-2"
                    >
                      <Copy className="h-3 w-3" />
                      Copy {getCategoryLabel(category)} Issues for AI
                    </Button>
                  </div>
                  <ScrollArea className="h-[400px]">
                    <div className="space-y-2">
                      {issues.map((issue) => (
                        <div
                          key={issue.id}
                          className="flex items-start gap-3 p-3 rounded-lg border bg-card hover:bg-accent/50 transition-colors group"
                        >
                          <div className="mt-0.5">
                            {getCategoryIcon(issue.category)}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 mb-1">
                              {getSeverityBadge(issue.severity)}
                              {issue.rule && (
                                <Badge variant="outline" className="font-mono text-xs">
                                  {issue.rule}
                                </Badge>
                              )}
                            </div>
                            <p className="text-sm">{issue.message}</p>
                            <p className="text-xs text-muted-foreground mt-1 font-mono">
                              {issue.file}
                              {issue.line > 0 && `:${issue.line}`}
                              {issue.column && `:${issue.column}`}
                            </p>
                          </div>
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
                        </div>
                      ))}
                    </div>
                  </ScrollArea>
                </TabsContent>
              ))}
            </Tabs>
          </CardContent>
        </Card>
      ) : (
        <Alert className="bg-green-50 dark:bg-green-950 border-green-200 dark:border-green-800">
          <CheckCircle2 className="h-4 w-4 text-green-600 dark:text-green-400" />
          <AlertTitle className="text-green-800 dark:text-green-200">
            Code is Clean! 🎉
          </AlertTitle>
          <AlertDescription className="text-green-700 dark:text-green-300">
            No issues found. Your codebase is in great shape!
          </AlertDescription>
        </Alert>
      )}
    </div>
  );
}
