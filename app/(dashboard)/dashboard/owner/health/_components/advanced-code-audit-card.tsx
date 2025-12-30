"use client";

import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import {
  advancedCodeAuditAction,
  type AdvancedCodeAuditResult,
  type CodeIssue,
} from "@/app/actions/owner/advanced-code-audit";
import {
  Shield,
  AlertTriangle,
  RefreshCw,
  CheckCircle2,
  XCircle,
  Bug,
  Code2,
  Database,
  Globe,
  Cpu,
  FileCode,
  Copy,
  ClipboardCheck,
  Wand2,
  Flame,
  Zap,
  Lock,
  AlertOctagon,
  Eye,
  Layout,
  Server,
  Accessibility,
} from "lucide-react";
import { toast } from "sonner";

// Category icons and labels
const categoryConfig: Record<string, { icon: React.ReactNode; label: string; color: string }> = {
  security: { icon: <Shield className="h-4 w-4" />, label: "Security", color: "text-red-500" },
  "error-handling": { icon: <AlertTriangle className="h-4 w-4" />, label: "Error Handling", color: "text-orange-500" },
  "ai-mistakes": { icon: <Cpu className="h-4 w-4" />, label: "AI Mistakes", color: "text-purple-500" },
  typescript: { icon: <Code2 className="h-4 w-4" />, label: "TypeScript", color: "text-blue-500" },
  react: { icon: <Zap className="h-4 w-4" />, label: "React", color: "text-cyan-500" },
  api: { icon: <Globe className="h-4 w-4" />, label: "API Routes", color: "text-green-500" },
  database: { icon: <Database className="h-4 w-4" />, label: "Database", color: "text-yellow-500" },
  "best-practices": { icon: <FileCode className="h-4 w-4" />, label: "Best Practices", color: "text-gray-500" },
  performance: { icon: <Flame className="h-4 w-4" />, label: "Performance", color: "text-pink-500" },
  accessibility: { icon: <Accessibility className="h-4 w-4" />, label: "Accessibility", color: "text-indigo-500" },
  frontend: { icon: <Layout className="h-4 w-4" />, label: "Frontend", color: "text-teal-500" },
  backend: { icon: <Server className="h-4 w-4" />, label: "Backend", color: "text-amber-500" },
};

const severityConfig = {
  critical: { color: "bg-red-600 text-white", icon: <AlertOctagon className="h-3 w-3" /> },
  high: { color: "bg-orange-500 text-white", icon: <XCircle className="h-3 w-3" /> },
  medium: { color: "bg-yellow-500 text-white", icon: <AlertTriangle className="h-3 w-3" /> },
  low: { color: "bg-blue-500 text-white", icon: <Bug className="h-3 w-3" /> },
};

export function AdvancedCodeAuditCard() {
  const [result, setResult] = useState<AdvancedCodeAuditResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const runAudit = async () => {
    setLoading(true);
    try {
      const response = await advancedCodeAuditAction({});
      if (response.success && response.data) {
        setResult(response.data);
      }
    } catch (error) {
      console.error("Audit failed:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    runAudit();
  }, []);

  const generateAIPrompt = (issue: CodeIssue) => {
    return `🔧 Fix This Code Issue:

**Category:** ${categoryConfig[issue.category]?.label || issue.category}
**Severity:** ${issue.severity.toUpperCase()} 🔴
**File:** ${issue.file}
**Line:** ${issue.line}

**Problem:**
${issue.title}
${issue.description}

${issue.code ? `**Code:**\n\`\`\`\n${issue.code}\n\`\`\`` : ""}

**Suggested Fix:**
${issue.fix || "Please analyze and fix"}

**Instructions:**
1. Open the file: ${issue.file}
2. Go to line ${issue.line}
3. Fix the issue following best practices
4. Make sure to test the fix`;
  };

  const generateFullAIPrompt = () => {
    if (!result) return "";

    let prompt = `🔍 Advanced Code Audit Report - FIX THESE ISSUES:

**Score:** ${result.score}/100 ${result.score < 50 ? "⚠️ CRITICAL" : result.score < 80 ? "⚠️ NEEDS WORK" : "✅ GOOD"}
**Files Scanned:** ${result.summary.filesScanned}
**Lines Scanned:** ${result.summary.linesScanned.toLocaleString()}

**Summary:**
- 🔴 Critical: ${result.summary.critical}
- 🟠 High: ${result.summary.high}
- 🟡 Medium: ${result.summary.medium}
- 🔵 Low: ${result.summary.low}

---

`;

    const critical = result.issues.filter(i => i.severity === "critical");
    const high = result.issues.filter(i => i.severity === "high");
    const medium = result.issues.filter(i => i.severity === "medium");

    if (critical.length > 0) {
      prompt += `## 🔴 CRITICAL (Fix Immediately!)\n\n`;
      critical.forEach((issue, i) => {
        prompt += `### ${i + 1}. ${issue.title}\n`;
        prompt += `- **File:** \`${issue.file}:${issue.line}\`\n`;
        prompt += `- **Category:** ${categoryConfig[issue.category]?.label || issue.category}\n`;
        prompt += `- **Problem:** ${issue.description}\n`;
        if (issue.code) prompt += `- **Code:** \`${issue.code.substring(0, 50)}...\`\n`;
        prompt += `- **Fix:** ${issue.fix || "Analyze and fix"}\n\n`;
      });
    }

    if (high.length > 0) {
      prompt += `## 🟠 HIGH Priority\n\n`;
      high.slice(0, 15).forEach((issue, i) => {
        prompt += `${i + 1}. **${issue.title}** (${categoryConfig[issue.category]?.label}) - \`${issue.file}:${issue.line}\`\n`;
        prompt += `   ${issue.description}\n\n`;
      });
    }

    if (medium.length > 0) {
      prompt += `## 🟡 MEDIUM Priority\n\n`;
      medium.slice(0, 10).forEach((issue, i) => {
        prompt += `${i + 1}. ${issue.title} - \`${issue.file}:${issue.line}\`\n`;
      });
    }

    prompt += `\n---\n\n`;
    prompt += `**Instructions:**\n`;
    prompt += `1. Start with CRITICAL issues first\n`;
    prompt += `2. Fix one file at a time\n`;
    prompt += `3. Test after each fix\n`;
    prompt += `4. Re-run the audit to verify\n`;

    return prompt;
  };

  const copyIssueForAI = async (issue: CodeIssue) => {
    const prompt = generateAIPrompt(issue);
    await navigator.clipboard.writeText(prompt);
    setCopiedId(issue.id);
    toast.success("Copied! Paste to AI to fix this issue");
    setTimeout(() => setCopiedId(null), 2000);
  };

  const copyAllForAI = async () => {
    const prompt = generateFullAIPrompt();
    await navigator.clipboard.writeText(prompt);
    toast.success(`Copied ${result?.issues.length} issues! Paste to AI`);
  };

  const copyCategoryForAI = async (category: string, issues: CodeIssue[]) => {
    let prompt = `🔧 Fix ${categoryConfig[category]?.label || category} Issues (${issues.length} total):\n\n`;
    
    issues.forEach((issue, i) => {
      prompt += `## ${i + 1}. ${issue.title}\n`;
      prompt += `- **Severity:** ${issue.severity.toUpperCase()}\n`;
      prompt += `- **File:** \`${issue.file}:${issue.line}\`\n`;
      prompt += `- **Problem:** ${issue.description}\n`;
      if (issue.code) prompt += `- **Code:** \`${issue.code}\`\n`;
      prompt += `- **Fix:** ${issue.fix || "Analyze and fix"}\n\n`;
    });

    await navigator.clipboard.writeText(prompt);
    toast.success(`Copied ${issues.length} ${categoryConfig[category]?.label} issues!`);
  };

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

  if (loading) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center justify-center py-12">
          <RefreshCw className="h-8 w-8 animate-spin text-muted-foreground mb-4" />
          <span className="text-muted-foreground">
            Scanning codebase for issues...
          </span>
          <span className="text-xs text-muted-foreground mt-2">
            Checking security, accessibility, performance, and more...
          </span>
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

  // Sort categories by severity (most critical first)
  const sortedCategories = Object.entries(issuesByCategory).sort((a, b) => {
    const aHasCritical = a[1].some(i => i.severity === "critical");
    const bHasCritical = b[1].some(i => i.severity === "critical");
    if (aHasCritical && !bHasCritical) return -1;
    if (!aHasCritical && bHasCritical) return 1;
    
    const aHasHigh = a[1].some(i => i.severity === "high");
    const bHasHigh = b[1].some(i => i.severity === "high");
    if (aHasHigh && !bHasHigh) return -1;
    if (!aHasHigh && bHasHigh) return 1;
    
    return b[1].length - a[1].length;
  });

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
              <span className="text-sm text-muted-foreground">Code Safety Score</span>
              {result.status === "ok" && (
                <Badge className="bg-green-500 hover:bg-green-600 text-white">Clean</Badge>
              )}
              {result.status === "warning" && (
                <Badge className="bg-yellow-500 hover:bg-yellow-600 text-white">Needs Review</Badge>
              )}
              {result.status === "error" && (
                <Badge className="bg-orange-500 hover:bg-orange-600 text-white">Issues Found</Badge>
              )}
              {result.status === "critical" && (
                <Badge variant="destructive">Critical Issues!</Badge>
              )}
            </div>
            <div className="text-xs text-muted-foreground mt-1">
              {result.summary.filesScanned} files • {result.summary.linesScanned.toLocaleString()} lines • {Object.keys(issuesByCategory).length} categories
            </div>
          </div>
        </div>
        <div className="flex gap-2">
          {result.issues.length > 0 && (
            <Button
              onClick={copyAllForAI}
              className="bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600"
              size="sm"
            >
              <Wand2 className="h-4 w-4 mr-2" />
              Copy All for AI
            </Button>
          )}
          <Button onClick={runAudit} variant="outline" size="sm">
            <RefreshCw className="h-4 w-4 mr-2" />
            Re-scan
          </Button>
        </div>
      </div>

      {/* Progress Bar */}
      <Progress value={result.score} className={getProgressColor(result.score)} />

      {/* Summary Cards */}
      <div className="grid gap-4 md:grid-cols-5">
        <Card className="border-red-200 dark:border-red-800">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Critical</CardTitle>
            <AlertOctagon className="h-4 w-4 text-red-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-500">{result.summary.critical}</div>
            <p className="text-xs text-muted-foreground">fix immediately</p>
          </CardContent>
        </Card>

        <Card className="border-orange-200 dark:border-orange-800">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">High</CardTitle>
            <XCircle className="h-4 w-4 text-orange-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-orange-500">{result.summary.high}</div>
            <p className="text-xs text-muted-foreground">important</p>
          </CardContent>
        </Card>

        <Card className="border-yellow-200 dark:border-yellow-800">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Medium</CardTitle>
            <AlertTriangle className="h-4 w-4 text-yellow-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-yellow-500">{result.summary.medium}</div>
            <p className="text-xs text-muted-foreground">should fix</p>
          </CardContent>
        </Card>

        <Card className="border-blue-200 dark:border-blue-800">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Low</CardTitle>
            <Bug className="h-4 w-4 text-blue-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-blue-500">{result.summary.low}</div>
            <p className="text-xs text-muted-foreground">minor</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total</CardTitle>
            <FileCode className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{result.summary.total}</div>
            <p className="text-xs text-muted-foreground">issues</p>
          </CardContent>
        </Card>
      </div>

      {/* Critical Alert */}
      {result.summary.critical > 0 && (
        <Alert variant="destructive">
          <AlertOctagon className="h-4 w-4" />
          <AlertTitle>Critical Security Issues Found!</AlertTitle>
          <AlertDescription>
            {result.summary.critical} critical issue(s) need immediate attention. 
            These could be security vulnerabilities, exposed secrets, or data risks.
          </AlertDescription>
        </Alert>
      )}

      {/* Issues by Category */}
      {result.issues.length > 0 ? (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Lock className="h-5 w-5" />
              Issues by Category ({Object.keys(issuesByCategory).length} categories)
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Tabs defaultValue={sortedCategories[0]?.[0] || "all"}>
              <TabsList className="mb-4 flex-wrap h-auto gap-1 justify-start">
                {sortedCategories.map(([category, issues]) => {
                  const config = categoryConfig[category] || { icon: <Bug className="h-4 w-4" />, label: category, color: "text-gray-500" };
                  const hasCritical = issues.some(i => i.severity === "critical");
                  const hasHigh = issues.some(i => i.severity === "high");
                  
                  return (
                    <TabsTrigger 
                      key={category} 
                      value={category} 
                      className={`gap-2 ${hasCritical ? "border-red-500 border-2" : hasHigh ? "border-orange-400 border" : ""}`}
                    >
                      <span className={config.color}>{config.icon}</span>
                      <span className="hidden sm:inline">{config.label}</span>
                      <Badge 
                        variant={hasCritical ? "destructive" : hasHigh ? "default" : "secondary"} 
                        className="ml-1"
                      >
                        {issues.length}
                      </Badge>
                    </TabsTrigger>
                  );
                })}
              </TabsList>

              {sortedCategories.map(([category, issues]) => (
                <TabsContent key={category} value={category}>
                  <div className="flex justify-between items-center mb-4">
                    <div className="flex items-center gap-2">
                      <span className={categoryConfig[category]?.color}>
                        {categoryConfig[category]?.icon}
                      </span>
                      <span className="font-medium">
                        {categoryConfig[category]?.label || category}
                      </span>
                      <Badge variant="outline">{issues.length} issues</Badge>
                    </div>
                    <Button
                      onClick={() => copyCategoryForAI(category, issues)}
                      variant="outline"
                      size="sm"
                    >
                      <Copy className="h-4 w-4 mr-2" />
                      Copy Category for AI
                    </Button>
                  </div>
                  
                  <ScrollArea className="h-[400px]">
                    <div className="space-y-3">
                      {issues.map((issue) => (
                        <div
                          key={issue.id}
                          className={`flex items-start gap-3 p-4 rounded-lg border transition-colors group ${
                            issue.severity === "critical"
                              ? "bg-red-50 dark:bg-red-950/30 border-red-300 dark:border-red-800"
                              : issue.severity === "high"
                              ? "bg-orange-50 dark:bg-orange-950/30 border-orange-200 dark:border-orange-800"
                              : "bg-card hover:bg-accent/50"
                          }`}
                        >
                          <div className={`mt-0.5 ${categoryConfig[issue.category]?.color || ""}`}>
                            {categoryConfig[issue.category]?.icon || <Bug className="h-4 w-4" />}
                          </div>
                          
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 mb-1 flex-wrap">
                              <Badge className={severityConfig[issue.severity].color}>
                                {severityConfig[issue.severity].icon}
                                <span className="ml-1">{issue.severity.toUpperCase()}</span>
                              </Badge>
                            </div>

                            <h4 className="font-medium text-sm">{issue.title}</h4>
                            <p className="text-xs text-muted-foreground mt-1">
                              {issue.description}
                            </p>

                            <div className="flex items-center gap-4 mt-2 text-xs">
                              <span className="font-mono text-muted-foreground">
                                📁 {issue.file}:{issue.line}
                              </span>
                            </div>

                            {issue.code && (
                              <pre className="mt-2 p-2 bg-gray-100 dark:bg-gray-900 rounded text-xs font-mono overflow-x-auto">
                                {issue.code}
                              </pre>
                            )}

                            {issue.fix && (
                              <p className="mt-2 text-xs text-green-600 dark:text-green-400">
                                💡 Fix: {issue.fix}
                              </p>
                            )}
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
          <CheckCircle2 className="h-4 w-4 text-green-600" />
          <AlertTitle className="text-green-800 dark:text-green-200">
            Code is Clean! 🎉
          </AlertTitle>
          <AlertDescription className="text-green-700 dark:text-green-300">
            No security, accessibility, or quality issues found. Great job!
          </AlertDescription>
        </Alert>
      )}

      {/* Check Types Summary */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-sm">
            <Eye className="h-4 w-4" />
            Active Checks ({12} types)
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-2 text-xs">
            {Object.entries(categoryConfig).map(([key, config]) => (
              <div key={key} className="flex items-center gap-2 p-2 rounded bg-muted/50">
                <span className={config.color}>{config.icon}</span>
                <span>{config.label}</span>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
