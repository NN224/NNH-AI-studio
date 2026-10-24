import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { useTranslations } from "next-intl";
import { getHealthBadge, getHealthBar, getHealthColor } from "./owner-helpers";

interface OverallHealthCardProps {
  score: number;
}

export function OverallHealthCard({
  score,
}: OverallHealthCardProps): React.ReactElement {
  const t = useTranslations("owner");

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle>{t("overall_system_health")}</CardTitle>
            <CardDescription>{t("combined_health_score")}</CardDescription>
          </div>
          <Badge variant="outline" className={getHealthBadge(score).className}>
            {t(getHealthBadge(score).textKey)}
          </Badge>
        </div>
      </CardHeader>
      <CardContent>
        <div className="flex items-center gap-6">
          <div
            className={`text-5xl font-bold tabular-nums ${getHealthColor(score)}`}
          >
            {score}%
          </div>
          <Progress
            value={score}
            className="h-3 flex-1"
            indicatorClassName={getHealthBar(score)}
          />
        </div>
      </CardContent>
    </Card>
  );
}
