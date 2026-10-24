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
      return <SkipForward className="h-5 w-5 text-muted-foreground" />;
  }
}

function getStatusBadge(
  status: DiagnosticTestResult["status"],
): React.ReactElement {
  switch (status) {
    case "pass":
      return (
        <Badge variant="outline" className="text-success">
          PASS
        </Badge>
      );
    case "fail":
      return (
        <Badge variant="outline" className="text-danger">
          FAIL
        </Badge>
      );
    case "warning":
      return (
        <Badge variant="outline" className="text-warning">
          WARNING
        </Badge>
      );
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
      className={
        test.status === "fail"
          ? "border-danger-border/30"
          : test.status === "warning"
            ? "border-warning-border/30"
            : ""
      }
    >
      <div className="flex items-start gap-3">
        <div className="mt-0.5">{getStatusIcon(test.status)}</div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <h4 className="font-medium text-sm">{test.name}</h4>
            {getStatusBadge(test.status)}
            {test.latency > 0 && (
              <span className="text-xs tabular-nums text-muted-foreground">
                {test.latency}ms
              </span>
            )}
          </div>
          <p
            className={`text-sm ${
              test.status === "fail"
                ? "text-danger"
                : test.status === "warning"
                  ? "text-warning"
                  : "text-muted-foreground"
            }`}
          >
            {test.message}
          </p>

          {(test.error ?? "").trim() !== "" && (
            <div className="mt-3 rounded-lg bg-muted p-3">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-medium text-danger">
                  Error (copy and paste to AI):
                </span>
                <Button
                  size="xs"
                  variant="ghost"
                  onClick={() => void copyError(test)}
                >
                  <Copy className="h-3 w-3" />
                  Copy
                </Button>
              </div>
              <pre className="overflow-x-auto whitespace-pre-wrap font-mono text-xs text-danger">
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
