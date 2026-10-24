import { CheckCircle, Clock, Copy, XCircle } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import type { HealthCheck } from "@/app/actions/owner/owner-health";

interface HealthCheckCardProps {
  check: HealthCheck;
  onCopyErrors: (check: HealthCheck) => void;
}

/** One health check: status, message and its errors to copy. */
export function HealthCheckCard({
  check,
  onCopyErrors,
}: HealthCheckCardProps): React.ReactElement {
  const failed = check.status === "fail";
  const errors = check.errors ?? [];

  return (
    <Card size="compact" className={failed ? "border-danger-border/30" : ""}>
      <div className="flex items-start gap-3">
        {failed ? (
          <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-danger" />
        ) : (
          <CheckCircle className="mt-0.5 h-5 w-5 shrink-0 text-success" />
        )}
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="font-medium">{check.name}</h3>
            <Badge
              variant="outline"
              className={failed ? "text-danger" : "text-success"}
            >
              {failed ? "FAIL" : "PASS"}
            </Badge>
            <span className="flex items-center gap-1 text-xs tabular-nums text-muted-foreground">
              <Clock className="h-3 w-3" />
              {check.duration}ms
            </span>
          </div>
          <p
            className={`mt-1 text-sm ${failed ? "text-danger" : "text-muted-foreground"}`}
          >
            {check.message}
          </p>

          {errors.length > 0 && (
            <div className="mt-3 rounded-lg bg-muted p-3">
              <div className="mb-2 flex items-center justify-between">
                <span className="text-xs font-medium text-danger">
                  Errors (copy and paste to AI):
                </span>
                <Button
                  size="xs"
                  variant="ghost"
                  onClick={() => onCopyErrors(check)}
                >
                  <Copy className="h-3 w-3" />
                  Copy
                </Button>
              </div>
              <pre className="overflow-x-auto whitespace-pre-wrap font-mono text-xs text-danger">
                {errors.join("\n")}
              </pre>
            </div>
          )}
        </div>
      </div>
    </Card>
  );
}
