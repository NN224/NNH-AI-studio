import type React from "react";
import {
  AlertCircle,
  CheckCircle,
  Clock,
  SkipForward,
  XCircle,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import type { DiagnosticSuiteResult } from "@/app/actions/owner/diagnostics";

function getScoreColor(score: number): string {
  if (score >= 80) return "text-success";
  if (score >= 60) return "text-warning";
  return "text-danger";
}

function getScoreBar(score: number): string {
  if (score >= 80) return "bg-success-bg";
  if (score >= 60) return "bg-warning-bg";
  return "bg-danger-bg";
}

/** Overall score and the passed / failed / warnings / skipped / time tiles. */
export function DiagnosticsSummary({
  result,
  scoreTitle,
}: {
  result: DiagnosticSuiteResult;
  scoreTitle: string;
}): React.ReactElement {
  return (
    <>
      {/* Score Card */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>{scoreTitle}</CardTitle>
              <CardDescription>
                Executed at {new Date(result.executedAt).toLocaleTimeString()}
              </CardDescription>
            </div>
            <Badge
              variant="outline"
              className={`tabular-nums ${getScoreColor(result.score)}`}
            >
              {result.summary.passed}/
              {result.summary.total - result.summary.skipped} Passed
            </Badge>
          </div>
        </CardHeader>
        <CardContent>
          <div className="flex items-center gap-6">
            <div
              className={`text-5xl font-bold tabular-nums ${getScoreColor(result.score)}`}
            >
              {result.score}%
            </div>
            <Progress
              value={result.score}
              className="h-3 flex-1"
              indicatorClassName={getScoreBar(result.score)}
            />
          </div>
        </CardContent>
      </Card>

      {/* Summary Stats */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        <Card
          className={
            result.summary.passed > 0 ? "border-success-border/30" : ""
          }
        >
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <CheckCircle className="h-8 w-8 text-success" />
              <div>
                <div className="text-2xl font-bold tabular-nums text-success">
                  {result.summary.passed}
                </div>
                <div className="text-xs text-muted-foreground">Passed</div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card
          className={result.summary.failed > 0 ? "border-danger-border/30" : ""}
        >
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <XCircle className="h-8 w-8 text-danger" />
              <div>
                <div className="text-2xl font-bold tabular-nums text-danger">
                  {result.summary.failed}
                </div>
                <div className="text-xs text-muted-foreground">Failed</div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card
          className={
            result.summary.warnings > 0 ? "border-warning-border/30" : ""
          }
        >
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <AlertCircle className="h-8 w-8 text-warning" />
              <div>
                <div className="text-2xl font-bold tabular-nums text-warning">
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
              <SkipForward className="h-8 w-8 text-muted-foreground" />
              <div>
                <div className="text-2xl font-bold tabular-nums text-muted-foreground">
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
                <div className="text-2xl font-bold tabular-nums">
                  {result.tests.reduce((sum, t) => sum + t.latency, 0)}ms
                </div>
                <div className="text-xs text-muted-foreground">Total Time</div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </>
  );
}
