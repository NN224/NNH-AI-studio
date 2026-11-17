import type React from "react";
import { AlertCircle, Check } from "lucide-react";
import { useTranslations } from "next-intl";
import { Card } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { profileVerdict } from "@/lib/overview/hub-verdicts";
import type { ProfileCompleteness } from "@/lib/profile/completeness";

/** The one percentage and one sentence: what needs the owner, or that all is good. */
export function VerdictCard({
  completeness,
}: {
  completeness: ProfileCompleteness;
}): React.JSX.Element {
  const t = useTranslations("profile_page");
  const good = profileVerdict(completeness.importantCount) === "good";
  const Icon = good ? Check : AlertCircle;
  return (
    <Card size="compact" className="space-y-3 p-5">
      <span
        className={
          good
            ? "inline-flex w-fit items-center gap-1 rounded-full bg-success-bg/15 px-2.5 py-1 text-xs font-medium text-success"
            : "inline-flex w-fit items-center gap-1 rounded-full bg-warning-bg/15 px-2.5 py-1 text-xs font-medium text-warning"
        }
      >
        <Icon className="size-3.5" aria-hidden="true" />
        {good ? t("pill_good") : t("pill_attention")}
      </span>
      <p className="text-base font-medium text-foreground">
        {good
          ? t("summary_good", { percent: completeness.percentage })
          : t("summary_needs", {
              percent: completeness.percentage,
              count: completeness.importantCount,
            })}
      </p>
      <Progress
        value={completeness.percentage}
        aria-label={t("progress_aria")}
        className="h-1.5"
        indicatorClassName={
          completeness.percentage >= 100 ? "bg-success-bg" : undefined
        }
      />
    </Card>
  );
}
