import type React from "react";
import { Store } from "lucide-react";
import { useTranslations } from "next-intl";
import type { ProfileCompleteness } from "@/lib/profile/completeness";
import { profileVerdict } from "@/lib/overview/hub-verdicts";
import { OverviewCard, WarningRow } from "./overview-card";

const MAX_ROWS = 3;

interface ProfileCardProps {
  href: string;
  completeness: ProfileCompleteness;
}

export function ProfileCard({
  href,
  completeness,
}: ProfileCardProps): React.JSX.Element {
  const t = useTranslations("overview_hub");
  const tGaps = useTranslations("profile_page");
  const { percentage, gaps } = completeness;
  const rows = gaps.slice(0, MAX_ROWS);

  return (
    <OverviewCard
      icon={Store}
      tone="success"
      title={t("profile_title")}
      verdict={profileVerdict(completeness.importantCount)}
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
          className={
            percentage >= 100
              ? "h-full rounded-full bg-success-bg"
              : "h-full rounded-full bg-primary"
          }
          style={{ width: `${percentage}%` }}
        />
      </div>
      {rows.length > 0 ? (
        <ul className="space-y-1.5">
          {rows.map((gap) => (
            <WarningRow key={gap.id}>
              {tGaps(`gaps.${gap.id}.title`)}
            </WarningRow>
          ))}
          {gaps.length > MAX_ROWS ? (
            <li className="text-xs text-muted-foreground">
              {t("profile_more", { count: gaps.length - MAX_ROWS })}
            </li>
          ) : null}
        </ul>
      ) : null}
    </OverviewCard>
  );
}
