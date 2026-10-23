import { AlertCircle, AlertOctagon, AlertTriangle, Database } from "lucide-react";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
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
          (bySeverity["critical"]?.length ?? 0) > 0 ? "border-red-500/50" : ""
        }
      >
        <CardHeader className="pb-2">
          <CardTitle className="text-sm flex items-center gap-2">
            <AlertOctagon className="h-4 w-4 text-red-500" />
            Critical
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-3xl font-bold text-red-500">
            {bySeverity["critical"]?.reduce((sum, i) => sum + i.count, 0) ??
              0}
          </div>
        </CardContent>
      </Card>

      <Card
        className={
          (bySeverity["high"]?.length ?? 0) > 0 ? "border-brand-500/50" : ""
        }
      >
        <CardHeader className="pb-2">
          <CardTitle className="text-sm flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 text-brand-500" />
            High
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-3xl font-bold text-brand-500">
            {bySeverity["high"]?.reduce((sum, i) => sum + i.count, 0) ?? 0}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm flex items-center gap-2">
            <AlertCircle className="h-4 w-4 text-yellow-500" />
            Medium
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-3xl font-bold text-yellow-500">
            {bySeverity["medium"]?.reduce((sum, i) => sum + i.count, 0) ?? 0}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm flex items-center gap-2">
            <Database className="h-4 w-4 text-blue-500" />
            Low
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-3xl font-bold text-blue-500">
            {bySeverity["low"]?.reduce((sum, i) => sum + i.count, 0) ?? 0}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
