import type React from "react";
import { MessageSquare, Star } from "lucide-react";
import { useTranslations } from "next-intl";
import { replyRatePercent, reviewsVerdict } from "@/lib/overview/hub-verdicts";
import { OverviewCard } from "./overview-card";

interface ReviewsCardProps {
  href: string;
  rating: number | null;
  starCounts: Record<1 | 2 | 3 | 4 | 5, number>;
  unreplied: number;
  unrepliedLowStar: number;
}

const STARS = [5, 4, 3, 2, 1] as const;

export function ReviewsCard({
  href,
  rating,
  starCounts,
  unreplied,
  unrepliedLowStar,
}: ReviewsCardProps): React.JSX.Element {
  const t = useTranslations("overview_hub");
  const total = STARS.reduce((sum, s) => sum + starCounts[s], 0);
  const max = Math.max(1, ...STARS.map((s) => starCounts[s]));
  const verdict = reviewsVerdict(unreplied);
  const rate = replyRatePercent(total, unreplied);
  const sentence =
    verdict === "good"
      ? t("reviews_good")
      : t("reviews_waiting", { count: unreplied, low: unrepliedLowStar });

  return (
    <OverviewCard
      icon={MessageSquare}
      tone="warning"
      title={t("reviews_title")}
      verdict={verdict}
      sentence={sentence}
      buttonLabel={t("reviews_button")}
      href={href}
      primary={verdict === "attention"}
    >
      <p className="text-sm text-muted-foreground">
        {rating !== null ? (
          <>
            <span className="text-lg font-semibold tabular-nums text-foreground">
              {rating.toFixed(1)}
            </span>{" "}
            {t("reviews_average")} ·{" "}
          </>
        ) : null}
        <span className="tabular-nums">
          {t("reviews_count", { count: total })}
        </span>
        {rate !== null ? (
          <>
            {" · "}
            {t("reviews_reply_rate")}{" "}
            <span className="tabular-nums">{rate}%</span>
          </>
        ) : null}
      </p>
      <ul className="space-y-1.5">
        {STARS.map((stars) => (
          <li
            key={stars}
            aria-label={t("reviews_star_aria", {
              stars,
              count: starCounts[stars],
            })}
            className="flex items-center gap-3"
          >
            <span
              aria-hidden="true"
              className="flex w-8 shrink-0 items-center gap-1 text-xs font-medium tabular-nums"
            >
              {stars}
              <Star className="size-3 fill-warning-bg text-warning-bg" />
            </span>
            <span
              aria-hidden="true"
              className="block h-1.5 flex-1 overflow-hidden rounded-full bg-muted"
            >
              <span
                className="block h-full rounded-full bg-warning-bg"
                style={{
                  width: `${Math.max(3, Math.round((starCounts[stars] / max) * 100))}%`,
                }}
              />
            </span>
            <span
              aria-hidden="true"
              className="w-9 shrink-0 text-end text-xs tabular-nums text-muted-foreground"
            >
              {starCounts[stars]}
            </span>
          </li>
        ))}
      </ul>
    </OverviewCard>
  );
}
