import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import type { DataIntegrityResult } from "@/app/actions/owner/owner-health";
import { getHealthColor } from "./integrity-helpers";

interface DataIntegrityScoreCardProps {
  result: DataIntegrityResult | null;
}

export function DataIntegrityScoreCard({
  result,
}: DataIntegrityScoreCardProps): React.ReactElement {
  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle>Data Integrity Score</CardTitle>
            <CardDescription>
              Based on {result?.issues?.length ?? 0} checks performed
            </CardDescription>
          </div>
          <Badge
            variant={
              (result?.score ?? 0) >= 90
                ? "default"
                : (result?.score ?? 0) >= 70
                  ? "secondary"
                  : "destructive"
            }
          >
            {result?.status === "ok"
              ? "Healthy"
              : result?.status === "warning"
                ? "Warning"
                : result?.status === "error"
                  ? "Error"
                  : "Critical"}
          </Badge>
        </div>
      </CardHeader>
      <CardContent>
        <div className="flex items-center gap-6">
          <div
            className={`text-6xl font-bold ${getHealthColor(result?.score ?? 0)}`}
          >
            {result?.score ?? 0}%
          </div>
          <Progress value={result?.score ?? 0} className="flex-1 h-4" />
        </div>
      </CardContent>
    </Card>
  );
}
