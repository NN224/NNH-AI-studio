"use client";

import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  checkDataIntegrityAction,
  fixDataIntegrityAction,
  type DataIntegrityResult,
  type DataIntegrityIssue,
} from "@/app/actions/owner/health-check";
import {
  RefreshCw,
  XCircle,
  CheckCircle2,
  AlertTriangle,
  Database,
  Trash2,
  Link2Off,
  FileQuestion,
  Clock,
  Copy,
  Wand2,
  Wrench,
  AlertOctagon,
  Users,
  MapPin,
  MessageSquare,
  BookOpen,
  Zap,
  ClipboardCheck,
} from "lucide-react";
import { toast } from "sonner";

function SeverityBadge({ severity }: { severity: DataIntegrityIssue["severity"] }) {
  const styles = {
    low: "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300",
    medium: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300",
    high: "bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-300",
    critical: "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300",
  };

  const icons = {
    low: null,
    medium: <AlertTriangle className="h-3 w-3 mr-1" />,
    high: <AlertOctagon className="h-3 w-3 mr-1" />,
    critical: <XCircle className="h-3 w-3 mr-1" />,
  };

  return (
    <span className={`inline-flex items-center text-xs px-2 py-0.5 rounded-full font-medium ${styles[severity]}`}>
      {icons[severity]}
      {severity.toUpperCase()}
    </span>
  );
}

function CategoryIcon({ category }: { category: DataIntegrityIssue["category"] }) {
  const icons = {
    orphaned: <Link2Off className="h-5 w-5 text-red-500" />,
    missing: <FileQuestion className="h-5 w-5 text-yellow-500" />,
    invalid: <XCircle className="h-5 w-5 text-orange-500" />,
    stale: <Clock className="h-5 w-5 text-purple-500" />,
    duplicate: <Copy className="h-5 w-5 text-blue-500" />,
    sync: <RefreshCw className="h-5 w-5 text-green-500" />,
  };
  return icons[category] || <AlertTriangle className="h-5 w-5 text-gray-500" />;
}

export function DataIntegrityCard() {
  const [result, setResult] = useState<DataIntegrityResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [fixingIssue, setFixingIssue] = useState<string | null>(null);
  const [confirmDialog, setConfirmDialog] = useState<{
    open: boolean;
    issue: DataIntegrityIssue | null;
  }>({ open: false, issue: null });
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const checkDataIntegrity = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await checkDataIntegrityAction({});
      if (response.success && response.data) {
        setResult(response.data);
      } else {
        setError(response.error || "Failed to check data integrity");
      }
    } catch {
      setError("An unexpected error occurred");
    } finally {
      setLoading(false);
    }
  };

  const handleFix = async (issue: DataIntegrityIssue) => {
    if (!issue.fixAction) return;
    
    setFixingIssue(issue.id);
    try {
      const response = await fixDataIntegrityAction({
        action: issue.fixAction as "delete-orphaned-locations" | "delete-orphaned-reviews" | "delete-orphaned-kb" | "generate-review-embeddings" | "generate-kb-embeddings" | "sync-location-reviews" | "sync-stale-locations"
      });
      if (response.success && response.data) {
        toast.success(`Fixed: ${response.data.message} (${response.data.affected} affected)`);
        // Refresh data
        await checkDataIntegrity();
      } else {
        toast.error(response.error || "Failed to fix issue");
      }
    } catch {
      toast.error("An unexpected error occurred");
    } finally {
      setFixingIssue(null);
      setConfirmDialog({ open: false, issue: null });
    }
  };

  // Generate AI prompt for single issue
  const generateAIPrompt = (issue: DataIntegrityIssue) => {
    return `🔧 Database Integrity Issue - Need Help Fixing:

**Issue:** ${issue.name}
**Severity:** ${issue.severity.toUpperCase()}
**Category:** ${issue.category}
**Count:** ${issue.count} records affected

**Description:**
${issue.description}

**Database Context:**
- This is a Next.js app using Drizzle ORM with PostgreSQL
- The affected tables are in \`lib/db/schema.ts\`

**What I need:**
1. Explain why this issue occurred
2. Show me the SQL or Drizzle query to find these records
3. Provide a safe fix (with backup recommendation)
4. How to prevent this in the future`;
  };

  // Generate AI prompt for all issues
  const generateFullAIPrompt = () => {
    if (!result) return "";

    const criticalIssues = result.issues.filter(i => i.severity === "critical");
    const highIssues = result.issues.filter(i => i.severity === "high");
    const otherIssues = result.issues.filter(i => i.severity !== "critical" && i.severity !== "high");

    let prompt = `🔧 Database Integrity Audit Report

**Overall Score:** ${result.score}/100
**Status:** ${result.status.toUpperCase()}
**Total Issues:** ${result.totalIssues}

**Database Stats:**
- Profiles: ${result.stats.totalProfiles}
- Locations: ${result.stats.totalLocations}
- Reviews: ${result.stats.totalReviews}
- Knowledge Base: ${result.stats.totalKB}
- Google Accounts: ${result.stats.totalAccounts}

---

`;

    if (criticalIssues.length > 0) {
      prompt += `## 🔴 CRITICAL ISSUES (Fix Immediately!)\n\n`;
      criticalIssues.forEach((issue, i) => {
        prompt += `### ${i + 1}. ${issue.name}\n`;
        prompt += `- **Count:** ${issue.count} records\n`;
        prompt += `- **Category:** ${issue.category}\n`;
        prompt += `- **Description:** ${issue.description}\n`;
        prompt += `- **Fixable:** ${issue.fixable ? "Yes" : "Manual intervention needed"}\n\n`;
      });
    }

    if (highIssues.length > 0) {
      prompt += `## 🟠 HIGH PRIORITY ISSUES\n\n`;
      highIssues.forEach((issue, i) => {
        prompt += `### ${i + 1}. ${issue.name}\n`;
        prompt += `- **Count:** ${issue.count} records\n`;
        prompt += `- **Description:** ${issue.description}\n\n`;
      });
    }

    if (otherIssues.length > 0) {
      prompt += `## 🟡 OTHER ISSUES\n\n`;
      otherIssues.forEach((issue, i) => {
        prompt += `${i + 1}. **${issue.name}** (${issue.severity}) - ${issue.count} records\n`;
      });
    }

    prompt += `\n---\n\n`;
    prompt += `**Tech Stack:** Next.js, Drizzle ORM, PostgreSQL, Supabase\n`;
    prompt += `**Schema Location:** \`lib/db/schema.ts\`\n\n`;
    prompt += `Please help me:\n`;
    prompt += `1. Prioritize which issues to fix first\n`;
    prompt += `2. Provide safe SQL/Drizzle queries to fix each issue\n`;
    prompt += `3. Recommend preventive measures\n`;

    return prompt;
  };

  const copyIssueForAI = async (issue: DataIntegrityIssue) => {
    const prompt = generateAIPrompt(issue);
    await navigator.clipboard.writeText(prompt);
    setCopiedId(issue.id);
    toast.success("Copied! Paste to AI to get help fixing this issue");
    setTimeout(() => setCopiedId(null), 2000);
  };

  const copyAllForAI = async () => {
    const prompt = generateFullAIPrompt();
    await navigator.clipboard.writeText(prompt);
    toast.success(`Copied full report! Paste to AI for comprehensive help`);
  };

  useEffect(() => {
    checkDataIntegrity();
  }, []);

  if (loading) {
    return (
      <Card>
        <CardContent className="flex items-center justify-center py-12">
          <RefreshCw className="h-6 w-6 animate-spin text-muted-foreground" />
          <span className="ml-2 text-muted-foreground">
            Checking data integrity...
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
          <Button onClick={checkDataIntegrity} variant="outline">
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

  // Group issues by category
  const issuesByCategory = result.issues.reduce((acc, issue) => {
    if (!acc[issue.category]) acc[issue.category] = [];
    acc[issue.category].push(issue);
    return acc;
  }, {} as Record<string, DataIntegrityIssue[]>);

  const categoryLabels: Record<string, string> = {
    orphaned: "Orphaned Data",
    missing: "Missing Data",
    invalid: "Invalid Data",
    stale: "Stale Data",
    duplicate: "Duplicates",
    sync: "Sync Issues",
  };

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
              <span className="text-sm text-muted-foreground">Database Health Score</span>
              {result.status === "ok" && (
                <Badge className="bg-green-500 hover:bg-green-600 text-white">Healthy</Badge>
              )}
              {result.status === "warning" && (
                <Badge className="bg-yellow-500 hover:bg-yellow-600 text-white">Needs Attention</Badge>
              )}
              {result.status === "error" && (
                <Badge className="bg-orange-500 hover:bg-orange-600 text-white">Issues Found</Badge>
              )}
              {result.status === "critical" && (
                <Badge variant="destructive">Critical Issues!</Badge>
              )}
            </div>
            <div className="text-xs text-muted-foreground mt-1">
              Last checked: {new Date(result.checkedAt).toLocaleTimeString()}
            </div>
          </div>
        </div>
        <div className="flex gap-2">
          {result.issues.length > 0 && (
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
          <Button onClick={checkDataIntegrity} variant="outline" size="sm">
            <RefreshCw className="h-4 w-4 mr-2" />
            Refresh
          </Button>
        </div>
      </div>

      {/* Progress Bar */}
      <Progress value={result.score} className={getProgressColor(result.score)} />

      {/* Stats Cards */}
      <div className="grid gap-4 md:grid-cols-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Profiles</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{result.stats.totalProfiles}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Locations</CardTitle>
            <MapPin className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{result.stats.totalLocations}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Reviews</CardTitle>
            <MessageSquare className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{result.stats.totalReviews}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Brand DNA</CardTitle>
            <Zap className="h-4 w-4 text-purple-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-purple-500">{result.stats.totalBrandDna}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Knowledge Base</CardTitle>
            <BookOpen className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{result.stats.totalKB}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Issues</CardTitle>
            <AlertTriangle className="h-4 w-4 text-red-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-500">{result.totalIssues}</div>
          </CardContent>
        </Card>
      </div>

      {/* Issues List */}
      {result.issues.length > 0 ? (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Database className="h-5 w-5" />
              Issues Found ({result.issues.length} categories, {result.totalIssues} total)
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Tabs defaultValue={Object.keys(issuesByCategory)[0] || "all"}>
              <TabsList className="mb-4 flex-wrap h-auto gap-1">
                {Object.entries(issuesByCategory).map(([category, issues]) => (
                  <TabsTrigger key={category} value={category} className="gap-2">
                    <CategoryIcon category={category as DataIntegrityIssue["category"]} />
                    {categoryLabels[category] || category}
                    <Badge variant="secondary" className="ml-1">
                      {issues.reduce((sum, i) => sum + i.count, 0)}
                    </Badge>
                  </TabsTrigger>
                ))}
              </TabsList>

              {Object.entries(issuesByCategory).map(([category, issues]) => (
                <TabsContent key={category} value={category}>
                  <ScrollArea className="h-[400px]">
                    <div className="space-y-3">
                      {issues.map((issue) => (
                        <div
                          key={issue.id}
                          className="flex items-start gap-4 p-4 rounded-lg border bg-card hover:bg-accent/50 transition-colors group"
                        >
                          <CategoryIcon category={issue.category} />
                          
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 mb-1">
                              <span className="font-medium">{issue.name}</span>
                              <SeverityBadge severity={issue.severity} />
                              <Badge variant="outline">{issue.count} records</Badge>
                            </div>
                            <p className="text-sm text-muted-foreground">
                              {issue.description}
                            </p>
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
                            
                            {issue.fixable && (
                              <Button
                                onClick={() => setConfirmDialog({ open: true, issue })}
                                variant="outline"
                                size="sm"
                                disabled={fixingIssue === issue.id}
                                className="gap-1"
                              >
                                {fixingIssue === issue.id ? (
                                  <RefreshCw className="h-3 w-3 animate-spin" />
                                ) : (
                                  <Wrench className="h-3 w-3" />
                                )}
                                Fix
                              </Button>
                            )}
                          </div>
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
        <Card className="bg-green-50 dark:bg-green-950 border-green-200 dark:border-green-800">
          <CardContent className="py-8">
            <div className="flex flex-col items-center text-center">
              <CheckCircle2 className="h-12 w-12 text-green-500 mb-4" />
              <h3 className="text-lg font-medium text-green-800 dark:text-green-200">
                Database is Healthy! 🎉
              </h3>
              <p className="text-green-700 dark:text-green-300 mt-1">
                All integrity checks passed. No issues found.
              </p>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Confirm Dialog */}
      <AlertDialog 
        open={confirmDialog.open} 
        onOpenChange={(open) => setConfirmDialog({ open, issue: null })}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-yellow-500" />
              Confirm Fix: {confirmDialog.issue?.name}
            </AlertDialogTitle>
            <AlertDialogDescription>
              This action will affect <strong>{confirmDialog.issue?.count} records</strong>.
              <br /><br />
              {confirmDialog.issue?.fixAction?.includes("delete") && (
                <span className="text-red-500 font-medium">
                  ⚠️ This will permanently delete data. Make sure you have a backup!
                </span>
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => confirmDialog.issue && handleFix(confirmDialog.issue)}
              className={confirmDialog.issue?.fixAction?.includes("delete") 
                ? "bg-red-500 hover:bg-red-600" 
                : ""
              }
            >
              {confirmDialog.issue?.fixAction?.includes("delete") ? (
                <>
                  <Trash2 className="h-4 w-4 mr-2" />
                  Delete Records
                </>
              ) : (
                <>
                  <Zap className="h-4 w-4 mr-2" />
                  Fix Issue
                </>
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
