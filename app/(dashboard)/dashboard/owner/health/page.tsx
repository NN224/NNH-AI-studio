"use client";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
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
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { logError } from "@/lib/logger";
import { copyTextWithToast } from "@/lib/client/clipboard-feedback";
import { HealthCheckCard } from "./_components/health-check-card";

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
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="rounded-lg bg-muted p-2">
            <Shield className="h-6 w-6 text-foreground" />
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
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Zap className="h-4 w-4" />
            )}
            Quick Check
          </Button>
          <Button onClick={() => void runFullCheck()} disabled={loading}>
            {loadingType === "full" ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <RefreshCw className="h-4 w-4" />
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
            size="compact"
            className={
              result.overall === "healthy"
                ? "border-success-border/50"
                : "border-danger-border/50"
            }
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-4">
                {result.overall === "healthy" ? (
                  <CheckCircle className="h-10 w-10 text-success" />
                ) : (
                  <XCircle className="h-10 w-10 text-danger" />
                )}
                <div>
                  <h2
                    className={`text-3xl font-bold ${result.overall === "healthy" ? "text-success" : "text-danger"}`}
                  >
                    {result.overall === "healthy"
                      ? "All Systems Healthy"
                      : "Issues Detected"}
                  </h2>
                  <p className="tabular-nums text-muted-foreground">
                    {result.summary.passed}/{result.summary.total} checks passed
                  </p>
                </div>
              </div>
              {result.overall === "unhealthy" && (
                <Button
                  onClick={() => void copyAllErrors()}
                  variant="destructive"
                >
                  <Copy className="h-4 w-4" />
                  Copy All Errors
                </Button>
              )}
            </div>
          </Card>

          {/* Individual Checks */}
          <div className="space-y-3">
            {result.checks.map((check) => (
              <HealthCheckCard
                key={check.id}
                check={check}
                onCopyErrors={(c) => void copyErrors(c)}
              />
            ))}
          </div>

          {/* Timestamp */}
          <p className="text-center text-xs text-muted-foreground">
            Last checked: {new Date(result.checkedAt).toLocaleString()}
          </p>
        </>
      )}

      {/* Empty State: the header holds the two run buttons. */}
      {!result && !loading && (
        <Card size="compact">
          <EmptyState
            icon={Shield}
            title="No Health Check Run Yet"
            description="Run a health check to verify your system is working correctly. Quick Check: fast, connections only. Full Check: includes TypeScript and ESLint checks."
          />
        </Card>
      )}
    </div>
  );
}
