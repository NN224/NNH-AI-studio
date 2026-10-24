"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  runSystemHealthAction,
  runQuickHealthAction,
  type SystemHealthResult,
  type HealthCheck,
} from "@/app/actions/owner/owner-health";
import {
  CheckCircle,
  XCircle,
  Copy,
  Loader2,
  RefreshCw,
  Zap,
  Shield,
  Clock,
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { logError } from "@/lib/logger";
import { copyTextWithToast } from "@/lib/client/clipboard-feedback";

export default function SystemHealthPage(): React.ReactElement {
  const [result, setResult] = useState<SystemHealthResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [loadingType, setLoadingType] = useState<"quick" | "full" | null>(null);

  const runQuickCheck = async (): Promise<void> => {
    setLoading(true);
    setLoadingType("quick");
    toast.info("Running quick health check...");

    try {
      const response = await runQuickHealthAction({});
      if (
        response.success === true &&
        response.data !== undefined &&
        response.data !== null
      ) {
        setResult(response.data);
        if (response.data.overall === "healthy") {
          toast.success("All systems healthy!");
        } else {
          toast.error(`${response.data.summary.failed} check(s) failed`);
        }
      }
    } catch (error) {
      logError("[HealthCheck] Error:", error);
      toast.error("Failed to run health check");
    } finally {
      setLoading(false);
      setLoadingType(null);
    }
  };

  const runFullCheck = async (): Promise<void> => {
    setLoading(true);
    setLoadingType("full");
    toast.info("Running full health check (this may take a minute)...");

    try {
      const response = await runSystemHealthAction({ skipBuild: true });
      if (
        response.success === true &&
        response.data !== undefined &&
        response.data !== null
      ) {
        setResult(response.data);
        if (response.data.overall === "healthy") {
          toast.success("All systems healthy!");
        } else {
          toast.error(`${response.data.summary.failed} check(s) failed`);
        }
      }
    } catch (error) {
      logError("[HealthCheck] Error:", error);
      toast.error("Failed to run health check");
    } finally {
      setLoading(false);
      setLoadingType(null);
    }
  };

  const copyErrors = async (check: HealthCheck): Promise<void> => {
    if (
      check.errors === undefined ||
      check.errors === null ||
      check.errors.length === 0
    )
      return;

    const errorText = `## ${check.name} Errors\n\n${check.errors.join("\n")}`;
    await copyTextWithToast(errorText, {
      success: "Errors copied to clipboard - paste to AI to fix!",
    });
  };

  const copyAllErrors = async (): Promise<void> => {
    if (result === null || result === undefined) return;

    const failedChecks = result.checks.filter(
      (c) =>
        c.status === "fail" &&
        c.errors !== undefined &&
        c.errors !== null &&
        c.errors.length > 0,
    );
    if (failedChecks.length === 0) {
      toast.info("No errors to copy");
      return;
    }

    let errorText = "# System Health Errors\n\n";
    for (const check of failedChecks) {
      errorText += `## ${check.name}\n`;
      errorText += `${check.errors?.join("\n")}\n\n`;
    }

    await copyTextWithToast(errorText, {
      success: "All errors copied - paste to AI to fix!",
    });
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-lg bg-primary/10">
            <Shield className="h-6 w-6 text-primary" />
          </div>
          <div>
            <h1 className="text-3xl font-bold tracking-tight">System Health</h1>
            <p className="text-muted-foreground">
              Real checks that tell the truth
            </p>
          </div>
        </div>
        <div className="flex gap-2">
          <Button
            onClick={() => void runQuickCheck()}
            disabled={loading}
            variant="outline"
          >
            {loadingType === "quick" ? (
              <Loader2 className="h-4 w-4 me-2 animate-spin" />
            ) : (
              <Zap className="h-4 w-4 me-2" />
            )}
            Quick Check
          </Button>
          <Button onClick={() => void runFullCheck()} disabled={loading}>
            {loadingType === "full" ? (
              <Loader2 className="h-4 w-4 me-2 animate-spin" />
            ) : (
              <RefreshCw className="h-4 w-4 me-2" />
            )}
            Full Check
          </Button>
        </div>
      </div>

      {/* Results */}
      {result !== null && result !== undefined && (
        <>
          {/* Overall Status */}
          <Card
            className={
              result.overall === "healthy"
                ? "border-success-border/50"
                : "border-danger-border/50"
            }
          >
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  {result.overall === "healthy" ? (
                    <div className="p-3 rounded-full bg-success-bg/10">
                      <CheckCircle className="h-10 w-10 text-success" />
                    </div>
                  ) : (
                    <div className="p-3 rounded-full bg-danger-bg/10">
                      <XCircle className="h-10 w-10 text-danger" />
                    </div>
                  )}
                  <div>
                    <h2
                      className={`text-3xl font-bold ${result.overall === "healthy" ? "text-success" : "text-danger"}`}
                    >
                      {result.overall === "healthy"
                        ? "All Systems Healthy"
                        : "Issues Detected"}
                    </h2>
                    <p className="text-muted-foreground">
                      {result.summary.passed}/{result.summary.total} checks
                      passed
                    </p>
                  </div>
                </div>
                {result.overall === "unhealthy" && (
                  <Button
                    onClick={() => void copyAllErrors()}
                    variant="destructive"
                  >
                    <Copy className="h-4 w-4 me-2" />
                    Copy All Errors
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Individual Checks */}
          <div className="space-y-3">
            {result.checks.map((check) => (
              <Card
                key={check.id}
                className={
                  check.status === "fail"
                    ? "border-danger-border/30 bg-danger-bg/5"
                    : ""
                }
              >
                <CardContent className="pt-4 pb-4">
                  <div className="flex items-start justify-between">
                    <div className="flex items-start gap-3">
                      {check.status === "pass" ? (
                        <CheckCircle className="h-5 w-5 text-success mt-0.5" />
                      ) : (
                        <XCircle className="h-5 w-5 text-danger mt-0.5" />
                      )}
                      <div>
                        <div className="flex items-center gap-2">
                          <h3 className="font-medium">{check.name}</h3>
                          <Badge
                            variant={
                              check.status === "pass"
                                ? "default"
                                : "destructive"
                            }
                          >
                            {check.status === "pass" ? "PASS" : "FAIL"}
                          </Badge>
                          <span className="text-xs text-muted-foreground flex items-center gap-1">
                            <Clock className="h-3 w-3" />
                            {check.duration}ms
                          </span>
                        </div>
                        <p
                          className={`text-sm mt-1 ${check.status === "fail" ? "text-danger" : "text-muted-foreground"}`}
                        >
                          {check.message}
                        </p>

                        {/* Errors List */}
                        {check.errors && check.errors.length > 0 && (
                          <div className="mt-3 p-3 bg-danger-bg/10 dark:bg-danger-bg/10 rounded-lg">
                            <div className="flex items-center justify-between mb-2">
                              <span className="text-xs font-medium text-danger">
                                Errors (copy and paste to AI):
                              </span>
                              <Button
                                size="sm"
                                variant="ghost"
                                className="h-6 text-xs"
                                onClick={() => void copyErrors(check)}
                              >
                                <Copy className="h-3 w-3 me-1" />
                                Copy
                              </Button>
                            </div>
                            <pre className="text-xs text-danger dark:text-danger whitespace-pre-wrap font-mono overflow-x-auto">
                              {check.errors.join("\n")}
                            </pre>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          {/* Timestamp */}
          <p className="text-xs text-muted-foreground text-center">
            Last checked: {new Date(result.checkedAt).toLocaleString()}
          </p>
        </>
      )}

      {/* Empty State */}
      {!result && !loading && (
        <Card className="border-dashed">
          <CardContent className="flex flex-col items-center justify-center py-16">
            <Shield className="h-16 w-16 text-muted-foreground/50 mb-4" />
            <h3 className="text-lg font-medium mb-2">
              No Health Check Run Yet
            </h3>
            <p className="text-sm text-muted-foreground mb-6 text-center max-w-md">
              Run a health check to verify your system is working correctly.
              <br />
              <strong>Quick Check:</strong> Fast - checks connections only
              <br />
              <strong>Full Check:</strong> Includes TypeScript and ESLint checks
            </p>
            <div className="flex gap-3">
              <Button onClick={() => void runQuickCheck()} variant="outline">
                <Zap className="h-4 w-4 me-2" />
                Quick Check
              </Button>
              <Button onClick={() => void runFullCheck()}>
                <RefreshCw className="h-4 w-4 me-2" />
                Full Check
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
