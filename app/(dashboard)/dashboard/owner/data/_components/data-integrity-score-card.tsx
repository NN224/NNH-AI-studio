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
import {
  getHealthBar,
  getHealthColor,
  getStatusText,
} from "./integrity-helpers";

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
          <Badge variant="outline" className={getStatusText(result?.status)}>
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
            className={`text-6xl font-bold tabular-nums ${getHealthColor(result?.score ?? 0)}`}
          >
            {result?.score ?? 0}%
          </div>
          <Progress
            value={result?.score ?? 0}
            className="h-4 flex-1"
            indicatorClassName={getHealthBar(result?.score ?? 0)}
          />
        </div>
      </CardContent>
    </Card>
  );
}
