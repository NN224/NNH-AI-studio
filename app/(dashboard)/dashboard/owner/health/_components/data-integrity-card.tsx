"use client";

import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import {
  checkDataIntegrityAction,
  type DataIntegrityResult,
  type DataIntegrityIssue,
} from "@/app/actions/owner/health-check";
import {
  RefreshCw,
  XCircle,
  CheckCircle2,
  AlertTriangle,
  Database,
} from "lucide-react";

function SeverityBadge({ severity }: { severity: DataIntegrityIssue["severity"] }) {
  const styles = {
    low: "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300",
    medium: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300",
    high: "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300",
  };

  return (
    <span className={`text-xs px-2 py-0.5 rounded-full ${styles[severity]}`}>
      {severity}
    </span>
  );
}

function IssueRow({ issue }: { issue: DataIntegrityIssue }) {
  return (
    <div className="flex items-center justify-between py-3 border-b last:border-0">
      <div className="flex items-center gap-3">
        <AlertTriangle className="h-5 w-5 text-yellow-500" />
        <div>
          <p className="font-medium">{issue.name}</p>
          <p className="text-sm text-muted-foreground">{issue.description}</p>
        </div>
      </div>
      <div className="flex items-center gap-3">
        <SeverityBadge severity={issue.severity} />
        <span className="text-sm font-medium text-red-600 dark:text-red-400">
          {issue.count} {issue.count === 1 ? "issue" : "issues"}
        </span>
        <Button variant="outline" size="sm" disabled>
          Fix Issues
        </Button>
      </div>
    </div>
  );
}

function HealthyRow({ name, description }: { name: string; description: string }) {
  return (
    <div className="flex items-center justify-between py-3 border-b last:border-0">
      <div className="flex items-center gap-3">
        <CheckCircle2 className="h-5 w-5 text-green-500" />
        <div>
          <p className="font-medium">{name}</p>
          <p className="text-sm text-muted-foreground">{description}</p>
        </div>
      </div>
      <span className="text-sm text-green-600 dark:text-green-400">
        No issues
      </span>
    </div>
  );
}

export function DataIntegrityCard() {
  const [result, setResult] = useState<DataIntegrityResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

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

  // Calculate health score (100% = no issues)
  // We'll use a simple calculation based on issue counts
  const maxExpectedIssues = 100; // Arbitrary baseline
  const healthScore = Math.max(
    0,
    Math.round(100 - (result.totalIssues / maxExpectedIssues) * 100)
  );

  // Define all checks to display
  const allChecks = [
    {
      name: "Orphaned Locations",
      description: "Locations with accountId referencing non-existent Google accounts",
    },
    {
      name: "Reviews Missing Embeddings",
      description: "Reviews that have not been processed for semantic search",
    },
    {
      name: "Knowledge Base Missing Embeddings",
      description: "Knowledge base entries that have not been processed for semantic search",
    },
  ];

  // Map issues by name for easy lookup
  const issueMap = new Map(result.issues.map((i) => [i.name, i]));

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <span className="text-sm text-muted-foreground">
          Last checked: {new Date(result.checkedAt).toLocaleTimeString()}
        </span>
        <Button onClick={checkDataIntegrity} variant="outline" size="sm">
          <RefreshCw className="h-4 w-4 mr-2" />
          Refresh
        </Button>
      </div>

      {/* Health Score Card */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">
            Total Database Health Score
          </CardTitle>
          <Database className="h-4 w-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-3xl font-bold">
                {result.totalIssues === 0 ? "100" : healthScore}%
              </span>
              {result.status === "ok" ? (
                <span className="flex items-center gap-1 text-green-600 dark:text-green-400 text-sm">
                  <CheckCircle2 className="h-4 w-4" />
                  Healthy
                </span>
              ) : result.status === "warning" ? (
                <span className="flex items-center gap-1 text-yellow-600 dark:text-yellow-400 text-sm">
                  <AlertTriangle className="h-4 w-4" />
                  Needs Attention
                </span>
              ) : (
                <span className="flex items-center gap-1 text-red-600 dark:text-red-400 text-sm">
                  <XCircle className="h-4 w-4" />
                  Critical Issues
                </span>
              )}
            </div>
            <Progress
              value={result.totalIssues === 0 ? 100 : healthScore}
              className={
                result.status === "ok"
                  ? "[&>div]:bg-green-500"
                  : result.status === "warning"
                    ? "[&>div]:bg-yellow-500"
                    : "[&>div]:bg-red-500"
              }
            />
            <p className="text-sm text-muted-foreground">
              {result.totalIssues === 0
                ? "All data integrity checks passed successfully."
                : `${result.totalIssues} total ${result.totalIssues === 1 ? "issue" : "issues"} found across ${result.issues.length} ${result.issues.length === 1 ? "category" : "categories"}.`}
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Checks List */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Integrity Checks</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="divide-y">
            {allChecks.map((check) => {
              const issue = issueMap.get(check.name);
              if (issue) {
                return <IssueRow key={check.name} issue={issue} />;
              }
              return (
                <HealthyRow
                  key={check.name}
                  name={check.name}
                  description={check.description}
                />
              );
            })}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
