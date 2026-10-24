import type React from "react";
import {
  AlertCircle,
  CheckCircle,
  Copy,
  SkipForward,
  XCircle,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import type { DiagnosticTestResult } from "@/app/actions/owner/diagnostics";
import { copyError } from "./copy-errors";

function getStatusIcon(
  status: DiagnosticTestResult["status"],
): React.ReactElement {
  switch (status) {
    case "pass":
      return <CheckCircle className="h-5 w-5 text-success" />;
    case "fail":
      return <XCircle className="h-5 w-5 text-danger" />;
    case "warning":
      return <AlertCircle className="h-5 w-5 text-warning" />;
    case "skipped":
      return <SkipForward className="h-5 w-5 text-ui-7" />;
  }
}

function getStatusBadge(
  status: DiagnosticTestResult["status"],
): React.ReactElement {
  switch (status) {
    case "pass":
      return <Badge className="bg-success-bg">PASS</Badge>;
    case "fail":
      return <Badge variant="destructive">FAIL</Badge>;
    case "warning":
      return <Badge className="bg-warning-bg">WARNING</Badge>;
    case "skipped":
      return <Badge variant="outline">SKIPPED</Badge>;
  }
}

/** One test result: status, message, error to copy and raw details. */
export function DiagnosticTestRow({
  test,
}: {
  test: DiagnosticTestResult;
}): React.ReactElement {
  return (
    <Card
      size="compact"
      className={`transition-colors ${
        test.status === "fail"
          ? "bg-danger-bg/10 dark:bg-danger-bg/10 border-danger-border dark:border-danger-border"
          : test.status === "warning"
            ? "bg-warning-bg/10 dark:bg-warning-bg/10 border-warning-border dark:border-warning-border"
            : test.status === "skipped"
              ? "bg-ui-11 dark:bg-ui-1/20 border-ui-9 dark:border-ui-3"
              : ""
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
          <p
            className={`text-sm ${
              test.status === "fail"
                ? "text-danger dark:text-danger"
                : test.status === "warning"
                  ? "text-warning dark:text-warning"
                  : test.status === "skipped"
                    ? "text-ui-6"
                    : "text-muted-foreground"
            }`}
          >
            {test.message}
          </p>

          {(test.error ?? "").trim() !== "" && (
            <div className="mt-3 p-3 bg-danger-bg/10 dark:bg-danger-bg/10 rounded-lg">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-medium text-danger">
                  Error (copy and paste to AI):
                </span>
                <Button
                  size="sm"
                  variant="ghost"
                  className="h-6 text-xs"
                  onClick={() => void copyError(test)}
                >
                  <Copy className="h-3 w-3 me-1" />
                  Copy
                </Button>
              </div>
              <pre className="text-xs text-danger dark:text-danger whitespace-pre-wrap font-mono overflow-x-auto">
                {test.error}
              </pre>
            </div>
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
    </Card>
  );
}
