import {
  AlertCircle,
  AlertOctagon,
  AlertTriangle,
  Database,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { DataIntegrityIssue } from "@/app/actions/owner/owner-health";

interface SeveritySummaryGridProps {
  bySeverity: Record<string, DataIntegrityIssue[]>;
}

export function SeveritySummaryGrid({
  bySeverity,
}: SeveritySummaryGridProps): React.ReactElement {
  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
      <Card
        className={
          (bySeverity["critical"]?.length ?? 0) > 0
            ? "border-danger-border/50"
            : ""
        }
      >
        <CardHeader className="pb-2">
          <CardTitle className="text-sm flex items-center gap-2">
            <AlertOctagon className="h-4 w-4 text-danger" />
            Critical
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-3xl font-bold tabular-nums text-danger">
            {bySeverity["critical"]?.reduce((sum, i) => sum + i.count, 0) ?? 0}
          </div>
        </CardContent>
      </Card>

      <Card
        className={
          (bySeverity["high"]?.length ?? 0) > 0 ? "border-danger-border/50" : ""
        }
      >
        <CardHeader className="pb-2">
          <CardTitle className="text-sm flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 text-danger" />
            High
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-3xl font-bold tabular-nums text-danger">
            {bySeverity["high"]?.reduce((sum, i) => sum + i.count, 0) ?? 0}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm flex items-center gap-2">
            <AlertCircle className="h-4 w-4 text-warning" />
            Medium
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-3xl font-bold tabular-nums text-warning">
            {bySeverity["medium"]?.reduce((sum, i) => sum + i.count, 0) ?? 0}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm flex items-center gap-2">
            <Database className="h-4 w-4 text-info" />
            Low
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-3xl font-bold tabular-nums text-info">
            {bySeverity["low"]?.reduce((sum, i) => sum + i.count, 0) ?? 0}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
