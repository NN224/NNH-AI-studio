"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  runDatabaseDiagnosticsAction,
  type DiagnosticSuiteResult,
  type DiagnosticTestResult,
} from "@/app/actions/owner/diagnostics";
import {
  AlertCircle,
  CheckCircle,
  Clock,
  Database,
  Loader2,
  PlayCircle,
  SkipForward,
  XCircle,
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

export default function DatabaseDiagnosticsPage() {
  const [result, setResult] = useState<DiagnosticSuiteResult | null>(null);
  const [loading, setLoading] = useState(false);

  const runTests = async () => {
    setLoading(true);
    toast.info("Running database diagnostics...");

    try {
      const response = await runDatabaseDiagnosticsAction({});
      if (response.success && response.data) {
        setResult(response.data);
        const { summary } = response.data;
        if (summary.failed > 0) {
          toast.error(`${summary.failed} test(s) failed`);
        } else if (summary.warnings > 0) {
          toast.warning(`${summary.warnings} warning(s)`);
        } else {
          toast.success("All tests passed!");
        }
      }
    } catch (error) {
      console.error("[DatabaseDiagnostics] Error:", error);
      toast.error("Failed to run diagnostics");
    } finally {
      setLoading(false);
    }
  };

  const getScoreColor = (score: number) => {
    if (score >= 80) return "text-green-500";
    if (score >= 60) return "text-yellow-500";
    return "text-red-500";
  };

  const getStatusIcon = (status: DiagnosticTestResult["status"]) => {
    switch (status) {
      case "pass":
        return <CheckCircle className="h-5 w-5 text-green-500" />;
      case "fail":
        return <XCircle className="h-5 w-5 text-red-500" />;
      case "warning":
        return <AlertCircle className="h-5 w-5 text-yellow-500" />;
      case "skipped":
        return <SkipForward className="h-5 w-5 text-gray-400" />;
    }
  };

  const getStatusBadge = (status: DiagnosticTestResult["status"]) => {
    switch (status) {
      case "pass":
        return <Badge className="bg-green-500">PASS</Badge>;
      case "fail":
        return <Badge variant="destructive">FAIL</Badge>;
      case "warning":
        return <Badge className="bg-yellow-500">WARNING</Badge>;
      case "skipped":
        return <Badge variant="outline">SKIPPED</Badge>;
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-lg bg-green-500/10">
            <Database className="h-6 w-6 text-green-500" />
          </div>
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Database Tests</h1>
            <p className="text-muted-foreground">
              PostgreSQL and Redis connectivity and performance
            </p>
          </div>
        </div>
        <Button onClick={runTests} disabled={loading} size="lg">
          {loading ? (
            <>
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              Running...
            </>
          ) : (
            <>
              <PlayCircle className="h-4 w-4 mr-2" />
              Run All Tests
            </>
          )}
        </Button>
      </div>

      {/* Results */}
      {result && (
        <>
          {/* Score Card */}
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle>Test Results</CardTitle>
                  <CardDescription>
                    Executed at {new Date(result.executedAt).toLocaleTimeString()}
                  </CardDescription>
                </div>
                <Badge
                  variant={
                    result.score >= 80 ? "default" :
                    result.score >= 60 ? "secondary" : "destructive"
                  }
                >
                  {result.summary.passed}/{result.summary.total - result.summary.skipped} Passed
                </Badge>
              </div>
            </CardHeader>
            <CardContent>
              <div className="flex items-center gap-6">
                <div className={`text-5xl font-bold ${getScoreColor(result.score)}`}>
                  {result.score}%
                </div>
                <Progress value={result.score} className="flex-1 h-3" />
              </div>
            </CardContent>
          </Card>

          {/* Summary Stats */}
          <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
            <Card className={result.summary.passed > 0 ? "border-green-500/30" : ""}>
              <CardContent className="pt-6">
                <div className="flex items-center gap-3">
                  <CheckCircle className="h-8 w-8 text-green-500" />
                  <div>
                    <div className="text-2xl font-bold text-green-500">
                      {result.summary.passed}
                    </div>
                    <div className="text-xs text-muted-foreground">Passed</div>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className={result.summary.failed > 0 ? "border-red-500/30" : ""}>
              <CardContent className="pt-6">
                <div className="flex items-center gap-3">
                  <XCircle className="h-8 w-8 text-red-500" />
                  <div>
                    <div className="text-2xl font-bold text-red-500">
                      {result.summary.failed}
                    </div>
                    <div className="text-xs text-muted-foreground">Failed</div>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className={result.summary.warnings > 0 ? "border-yellow-500/30" : ""}>
              <CardContent className="pt-6">
                <div className="flex items-center gap-3">
                  <AlertCircle className="h-8 w-8 text-yellow-500" />
                  <div>
                    <div className="text-2xl font-bold text-yellow-500">
                      {result.summary.warnings}
                    </div>
                    <div className="text-xs text-muted-foreground">Warnings</div>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center gap-3">
                  <SkipForward className="h-8 w-8 text-gray-400" />
                  <div>
                    <div className="text-2xl font-bold text-gray-500">
                      {result.summary.skipped}
                    </div>
                    <div className="text-xs text-muted-foreground">Skipped</div>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center gap-3">
                  <Clock className="h-8 w-8 text-muted-foreground" />
                  <div>
                    <div className="text-2xl font-bold">
                      {result.tests.reduce((sum, t) => sum + t.latency, 0)}ms
                    </div>
                    <div className="text-xs text-muted-foreground">Total Time</div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Test Details */}
          <Card>
            <CardHeader>
              <CardTitle>Test Details</CardTitle>
              <CardDescription>
                {result.tests.length} tests executed
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ScrollArea className="h-[400px]">
                <div className="space-y-3">
                  {result.tests.map((test) => (
                    <div
                      key={test.id}
                      className={`p-4 rounded-lg border transition-colors ${
                        test.status === "fail"
                          ? "bg-red-50 dark:bg-red-950/20 border-red-200 dark:border-red-800"
                          : test.status === "warning"
                          ? "bg-yellow-50 dark:bg-yellow-950/20 border-yellow-200 dark:border-yellow-800"
                          : test.status === "skipped"
                          ? "bg-gray-50 dark:bg-gray-950/20 border-gray-200 dark:border-gray-800"
                          : "bg-card"
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <div className="mt-0.5">{getStatusIcon(test.status)}</div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-1">
                            <h4 className="font-medium text-sm">{test.name}</h4>
                            {getStatusBadge(test.status)}
                            {test.latency > 0 && (
                              <span className="text-xs text-muted-foreground">
                                {test.latency}ms
                              </span>
                            )}
                          </div>
                          <p className={`text-sm ${
                            test.status === "fail" ? "text-red-600 dark:text-red-400" :
                            test.status === "warning" ? "text-yellow-600 dark:text-yellow-400" :
                            test.status === "skipped" ? "text-gray-500" :
                            "text-muted-foreground"
                          }`}>
                            {test.message}
                          </p>

                          {test.error && (
                            <p className="text-xs text-red-500 mt-2 font-mono bg-red-100 dark:bg-red-900/30 p-2 rounded">
                              {test.error}
                            </p>
                          )}

                          {test.details && (
                            <details className="mt-2">
                              <summary className="text-xs text-muted-foreground cursor-pointer hover:text-foreground">
                                View Details
                              </summary>
                              <pre className="mt-2 p-2 bg-muted rounded text-xs overflow-x-auto">
                                {JSON.stringify(test.details, null, 2)}
                              </pre>
                            </details>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </ScrollArea>
            </CardContent>
          </Card>
        </>
      )}

      {/* Empty State */}
      {!result && !loading && (
        <Card className="border-dashed">
          <CardContent className="flex flex-col items-center justify-center py-16">
            <Database className="h-16 w-16 text-muted-foreground/50 mb-4" />
            <h3 className="text-lg font-medium mb-2">No Tests Run Yet</h3>
            <p className="text-sm text-muted-foreground mb-6 text-center max-w-md">
              Click "Run All Tests" to test PostgreSQL connection and query performance,
              Redis PING, and SET/GET operations.
            </p>
            <Button onClick={runTests} size="lg">
              <PlayCircle className="h-4 w-4 mr-2" />
              Run All Tests
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
