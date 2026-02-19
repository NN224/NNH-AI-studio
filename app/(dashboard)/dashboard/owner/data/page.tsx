"use client";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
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
  checkDataIntegrityAction,
  fixDataIntegrityAction,
  type DataIntegrityResult,
  type DataIntegrityIssue,
} from "@/app/actions/owner/owner-health";
import {
  AlertCircle,
  AlertOctagon,
  AlertTriangle,
  CheckCircle,
  Database,
  FileQuestion,
  Globe,
  Loader2,
  MessageSquare,
  RefreshCw,
  Shield,
  Trash2,
  Users,
  Wrench,
  Zap,
} from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { logError } from "@/lib/logger";

const severityConfig = {
  critical: {
    icon: <AlertOctagon className="h-4 w-4" />,
    color: "bg-red-600 text-white",
    textColor: "text-red-600",
  },
  high: {
    icon: <AlertTriangle className="h-4 w-4" />,
    color: "bg-orange-500 text-white",
    textColor: "text-orange-500",
  },
  medium: {
    icon: <AlertCircle className="h-4 w-4" />,
    color: "bg-yellow-500 text-white",
    textColor: "text-yellow-500",
  },
  low: {
    icon: <Database className="h-4 w-4" />,
    color: "bg-blue-500 text-white",
    textColor: "text-blue-500",
  },
};

const categoryConfig = {
  orphaned: {
    icon: <Trash2 className="h-4 w-4" />,
    label: "Orphaned",
    description: "Records linked to deleted parents",
  },
  missing: {
    icon: <FileQuestion className="h-4 w-4" />,
    label: "Missing",
    description: "Required data not present",
  },
  invalid: {
    icon: <AlertCircle className="h-4 w-4" />,
    label: "Invalid",
    description: "Data that doesn't meet requirements",
  },
  stale: {
    icon: <RefreshCw className="h-4 w-4" />,
    label: "Stale",
    description: "Data that hasn't been updated recently",
  },
  duplicate: {
    icon: <Database className="h-4 w-4" />,
    label: "Duplicate",
    description: "Redundant data entries",
  },
  sync: {
    icon: <Zap className="h-4 w-4" />,
    label: "Sync",
    description: "Synchronization issues",
  },
};

export default function DataIntegrityPage(): React.ReactElement {
  const [result, setResult] = useState<DataIntegrityResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [fixing, setFixing] = useState<string | null>(null);

  const runCheck = async (): Promise<void> => {
    setLoading(true);
    try {
      const response = await checkDataIntegrityAction({});
      if (response.success && response.data) {
        setResult(response.data);
      }
    } catch (error) {
      logError("[DataIntegrity] Error:", error);
      toast.error("Failed to check data integrity");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void runCheck();
  }, []);

  const handleFix = async (action: string): Promise<void> => {
    setFixing(action);
    try {
      const response = await fixDataIntegrityAction({
        action: action as never,
      });
      if (response.success && response.data) {
        toast.success(
          `${response.data.message} (${response.data.affected} affected)`,
        );
        // Re-run check to update counts
        await runCheck();
      } else {
        toast.error("Failed to fix issue");
      }
    } catch (error) {
      logError("[DataIntegrity] Fix error:", error);
      toast.error("Failed to apply fix");
    } finally {
      setFixing(null);
    }
  };

  const getHealthColor = (score: number): string => {
    if (score >= 90) return "text-green-500";
    if (score >= 70) return "text-yellow-500";
    return "text-red-500";
  };

  const groupByCategory = (
    issues: DataIntegrityIssue[],
  ): Record<string, DataIntegrityIssue[]> => {
    return issues.reduce(
      (acc, issue) => {
        if (acc[issue.category] === undefined) acc[issue.category] = [];
        acc[issue.category].push(issue);
        return acc;
      },
      {} as Record<string, DataIntegrityIssue[]>,
    );
  };

  const groupBySeverity = (
    issues: DataIntegrityIssue[],
  ): Record<string, DataIntegrityIssue[]> => {
    return issues.reduce(
      (acc, issue) => {
        if (acc[issue.severity] === undefined) acc[issue.severity] = [];
        acc[issue.severity].push(issue);
        return acc;
      },
      {} as Record<string, DataIntegrityIssue[]>,
    );
  };

  if ((loading ?? false) && (result === null || result === undefined)) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="text-center space-y-4">
          <Loader2 className="h-8 w-8 animate-spin mx-auto text-primary" />
          <p className="text-muted-foreground">Checking data integrity...</p>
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
          <h1 className="text-3xl font-bold tracking-tight">Data Integrity</h1>
          <p className="text-muted-foreground">
            Check and fix database consistency issues
          </p>
        </div>
        <Button
          onClick={() => void runCheck()}
          variant="outline"
          isLoading={loading}
          loadingText="Checking..."
        >
          <RefreshCw className="h-4 w-4 mr-2" />
          Run Check
        </Button>
      </div>

      {/* Score Card */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Data Integrity Score</CardTitle>
              <CardDescription>
                Based on {result?.issues?.length ?? 0} checks performed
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
              {result?.status === "ok"
                ? "Healthy"
                : result?.status === "warning"
                  ? "Warning"
                  : result?.status === "error"
                    ? "Error"
                    : "Critical"}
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

      {/* Database Stats */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        <Card>
          <CardContent className="pt-6">
            <div className="text-center">
              <Users className="h-5 w-5 mx-auto mb-2 text-muted-foreground" />
              <div className="text-2xl font-bold">
                {result?.stats?.totalProfiles ?? 0}
              </div>
              <div className="text-xs text-muted-foreground">Users</div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="text-center">
              <Globe className="h-5 w-5 mx-auto mb-2 text-muted-foreground" />
              <div className="text-2xl font-bold">
                {result?.stats?.totalAccounts ?? 0}
              </div>
              <div className="text-xs text-muted-foreground">
                Google Accounts
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="text-center">
              <Database className="h-5 w-5 mx-auto mb-2 text-muted-foreground" />
              <div className="text-2xl font-bold">
                {result?.stats?.totalLocations ?? 0}
              </div>
              <div className="text-xs text-muted-foreground">Locations</div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="text-center">
              <MessageSquare className="h-5 w-5 mx-auto mb-2 text-muted-foreground" />
              <div className="text-2xl font-bold">
                {result?.stats?.totalReviews ?? 0}
              </div>
              <div className="text-xs text-muted-foreground">Reviews</div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="text-center">
              <Shield className="h-5 w-5 mx-auto mb-2 text-muted-foreground" />
              <div className="text-2xl font-bold">
                {result?.stats?.totalBrandDna ?? 0}
              </div>
              <div className="text-xs text-muted-foreground">Brand DNA</div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="text-center">
              <FileQuestion className="h-5 w-5 mx-auto mb-2 text-muted-foreground" />
              <div className="text-2xl font-bold">
                {result?.stats?.totalKB ?? 0}
              </div>
              <div className="text-xs text-muted-foreground">KB Entries</div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Severity Summary */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card
          className={
            (bySeverity["critical"]?.length ?? 0) > 0 ? "border-red-500/50" : ""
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
              {bySeverity["critical"]?.reduce((sum, i) => sum + i.count, 0) ??
                0}
            </div>
          </CardContent>
        </Card>

        <Card
          className={
            (bySeverity["high"]?.length ?? 0) > 0 ? "border-orange-500/50" : ""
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
              {bySeverity["high"]?.reduce((sum, i) => sum + i.count, 0) ?? 0}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-2">
              <AlertCircle className="h-4 w-4 text-yellow-500" />
              Medium
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-yellow-500">
              {bySeverity["medium"]?.reduce((sum, i) => sum + i.count, 0) ?? 0}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-2">
              <Database className="h-4 w-4 text-blue-500" />
              Low
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-blue-500">
              {bySeverity["low"]?.reduce((sum, i) => sum + i.count, 0) ?? 0}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* No Issues */}
      {result?.totalIssues === 0 && (
        <Card className="border-green-500/50 bg-green-500/5">
          <CardContent className="flex items-center justify-center py-12">
            <div className="text-center">
              <CheckCircle className="h-12 w-12 text-green-500 mx-auto mb-4" />
              <h3 className="text-xl font-semibold text-green-600">
                Perfect Data Integrity!
              </h3>
              <p className="text-muted-foreground">
                No issues detected in your database
              </p>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Critical Issues Alert */}
      {(bySeverity["critical"]?.length ?? 0) > 0 && (
        <Alert variant="destructive">
          <AlertOctagon className="h-4 w-4" />
          <AlertTitle>Critical Issues Detected</AlertTitle>
          <AlertDescription>
            {bySeverity["critical"]?.reduce((sum, i) => sum + i.count, 0)}{" "}
            critical issues require immediate attention. These may affect system
            functionality.
          </AlertDescription>
        </Alert>
      )}

      {/* Issues by Category */}
      {result !== undefined &&
        result !== null &&
        (result.totalIssues ?? 0) > 0 && (
          <Tabs defaultValue="all" className="space-y-4">
            <TabsList className="flex-wrap h-auto gap-1">
              <TabsTrigger value="all" className="gap-1">
                All ({result.issues.length})
              </TabsTrigger>
              {Object.entries(grouped).map(([category, issues]) => (
                <TabsTrigger key={category} value={category} className="gap-1">
                  {
                    categoryConfig[category as keyof typeof categoryConfig]
                      ?.icon
                  }
                  {categoryConfig[category as keyof typeof categoryConfig]
                    ?.label || category}
                  ({issues.length})
                </TabsTrigger>
              ))}
            </TabsList>

            <TabsContent value="all">
              <Card>
                <CardHeader>
                  <CardTitle>All Issues</CardTitle>
                  <CardDescription>
                    {result.totalIssues} total items across{" "}
                    {result.issues.length} issue types
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <ScrollArea className="h-[500px]">
                    <div className="space-y-3">
                      {result.issues
                        .sort((a, b) => {
                          const order = {
                            critical: 0,
                            high: 1,
                            medium: 2,
                            low: 3,
                          };
                          return order[a.severity] - order[b.severity];
                        })
                        .map((issue) => (
                          <IssueCard
                            key={issue.id}
                            issue={issue}
                            onFix={handleFix}
                            fixing={fixing}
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
                      {
                        categoryConfig[category as keyof typeof categoryConfig]
                          ?.icon
                      }
                      {categoryConfig[category as keyof typeof categoryConfig]
                        ?.label || category}
                    </CardTitle>
                    <CardDescription>
                      {
                        categoryConfig[category as keyof typeof categoryConfig]
                          ?.description
                      }
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <ScrollArea className="h-[500px]">
                      <div className="space-y-3">
                        {issues
                          .sort((a, b) => {
                            const order = {
                              critical: 0,
                              high: 1,
                              medium: 2,
                              low: 3,
                            };
                            return order[a.severity] - order[b.severity];
                          })
                          .map((issue) => (
                            <IssueCard
                              key={issue.id}
                              issue={issue}
                              onFix={handleFix}
                              fixing={fixing}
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
  onFix,
  fixing,
}: {
  issue: DataIntegrityIssue;
  onFix: (action: string) => Promise<void>;
  fixing: string | null;
}): React.ReactElement {
  const severity = severityConfig[issue.severity];
  const category =
    categoryConfig[issue.category as keyof typeof categoryConfig];

  return (
    <div className="p-4 rounded-lg border bg-card hover:bg-accent/50 transition-colors">
      <div className="flex items-start justify-between gap-4">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-2 flex-wrap">
            <Badge className={severity.color}>
              {severity.icon}
              <span className="ml-1">{issue.severity}</span>
            </Badge>
            <span className="text-xs text-muted-foreground">
              {(category?.label ?? "").trim() !== ""
                ? category?.label
                : issue.category}
            </span>
            <Badge variant="outline" className="text-xs">
              {issue.count} items
            </Badge>
          </div>

          <h4 className="font-medium text-sm mb-1">{issue.name}</h4>
          <p className="text-xs text-muted-foreground">{issue.description}</p>
        </div>

        {(issue.fixable ?? false) === true &&
          (issue.fixAction ?? "").trim() !== "" && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => void onFix(issue.fixAction!)}
              isLoading={fixing === issue.fixAction}
              loadingText="Fixing..."
              className="shrink-0"
            >
              <Wrench className="h-4 w-4 mr-1" />
              Fix
            </Button>
          )}
      </div>
    </div>
  );
}
