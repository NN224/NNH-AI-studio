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
      return <CheckCircle className="h-5 w-5 text-green-500" />;
    case "fail":
      return <XCircle className="h-5 w-5 text-red-500" />;
    case "warning":
      return <AlertCircle className="h-5 w-5 text-yellow-500" />;
    case "skipped":
      return <SkipForward className="h-5 w-5 text-ui-7" />;
  }
}

function getStatusBadge(
  status: DiagnosticTestResult["status"],
): React.ReactElement {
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
          ? "bg-red-50 dark:bg-red-950/20 border-red-200 dark:border-red-800"
          : test.status === "warning"
            ? "bg-yellow-50 dark:bg-yellow-950/20 border-yellow-200 dark:border-yellow-800"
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
                ? "text-red-600 dark:text-red-400"
                : test.status === "warning"
                  ? "text-yellow-600 dark:text-yellow-400"
                  : test.status === "skipped"
                    ? "text-ui-6"
                    : "text-muted-foreground"
            }`}
          >
            {test.message}
          </p>

          {(test.error ?? "").trim() !== "" && (
            <div className="mt-3 p-3 bg-red-100 dark:bg-red-950/30 rounded-lg">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-medium text-red-600">
                  Error (copy and paste to AI):
                </span>
                <Button
                  size="sm"
                  variant="ghost"
                  className="h-6 text-xs"
                  onClick={() => void copyError(test)}
                >
                  <Copy className="h-3 w-3 mr-1" />
                  Copy
                </Button>
              </div>
              <pre className="text-xs text-red-700 dark:text-red-400 whitespace-pre-wrap font-mono overflow-x-auto">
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
