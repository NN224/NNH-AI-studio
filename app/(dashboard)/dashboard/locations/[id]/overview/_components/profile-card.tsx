import type React from "react";
import { Store } from "lucide-react";
import { useTranslations } from "next-intl";
import type { ProfileImprovement } from "@/lib/profile/score-calculator";
import { profileVerdict } from "@/lib/overview/hub-verdicts";
import { OverviewCard, WarningRow } from "./overview-card";

const MAX_ROWS = 3;

interface ProfileCardProps {
  href: string;
  percentage: number;
  improvements: ProfileImprovement[];
}

export function ProfileCard({
  href,
  percentage,
  improvements,
}: ProfileCardProps): React.JSX.Element {
  const t = useTranslations("overview_hub");
  const verdict = profileVerdict(percentage);
  // Two improvements can share an id's wording; show each gap once, biggest first.
  const unique = [...improvements]
    .sort((a, b) => b.points - a.points)
    .filter((item, i, all) => all.findIndex((o) => o.id === item.id) === i);
  const rows = unique.slice(0, MAX_ROWS);

  return (
    <OverviewCard
      icon={Store}
      title={t("profile_title")}
      verdict={verdict}
      sentence={t("profile_sentence", { percent: percentage })}
      buttonLabel={t("profile_button")}
      href={href}
    >
      <div
        role="progressbar"
        aria-label={t("profile_progress_aria")}
        aria-valuenow={percentage}
        aria-valuemin={0}
        aria-valuemax={100}
        className="h-1.5 overflow-hidden rounded-full bg-muted"
      >
        <div
          className="h-full rounded-full bg-foreground"
          style={{ width: `${percentage}%` }}
        />
      </div>
      {rows.length > 0 ? (
        <ul className="space-y-1.5">
          {rows.map((item) => (
            <WarningRow key={item.id}>
              {t.has(`profile_missing.${item.id.replace(/-/g, "_")}`)
                ? t(`profile_missing.${item.id.replace(/-/g, "_")}`)
                : item.title}
            </WarningRow>
          ))}
          {unique.length > MAX_ROWS ? (
            <li className="text-xs text-muted-foreground">
              {t("profile_more", { count: unique.length - MAX_ROWS })}
            </li>
          ) : null}
        </ul>
      ) : null}
    </OverviewCard>
  );
}
