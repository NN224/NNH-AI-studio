import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { getHealthColor } from "./integration-helpers";

interface IntegrationsScoreCardProps {
  score: number | undefined;
}

export function IntegrationsScoreCard({
  score,
}: IntegrationsScoreCardProps): React.ReactElement {
  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle>Integration Health Score</CardTitle>
            <CardDescription>
              Overall status of all connected services
            </CardDescription>
          </div>
          <Badge
            variant={
              (score ?? 0) >= 90
                ? "default"
                : (score ?? 0) >= 70
                  ? "secondary"
                  : "destructive"
            }
          >
            {(score ?? 0) >= 90
              ? "All Systems Go"
              : (score ?? 0) >= 70
                ? "Some Issues"
                : "Critical Issues"}
          </Badge>
        </div>
      </CardHeader>
      <CardContent>
        <div className="flex items-center gap-6">
          <div className={`text-6xl font-bold ${getHealthColor(score ?? 0)}`}>
            {score ?? 0}%
          </div>
          <Progress value={score ?? 0} className="flex-1 h-4" />
        </div>
      </CardContent>
    </Card>
  );
}
