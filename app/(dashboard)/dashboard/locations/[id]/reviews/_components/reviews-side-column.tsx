import type React from "react";
import { Star } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { Card } from "@/components/ui/card";
import type { LocationReviewStats } from "@/app/data/review-stats";

const STAR_LEVELS = [5, 4, 3, 2, 1] as const;

function getReviewsTranslator(): ReturnType<
  typeof getTranslations<"reviews_page">
> {
  return getTranslations("reviews_page");
}

type ReviewsTranslator = Awaited<ReturnType<typeof getReviewsTranslator>>;

interface ReviewsSideColumnProps {
  stats: LocationReviewStats | null;
  averageRating: number;
  totalCount: number;
  repliedCount: number;
}

function barPercentage(count: number, total: number): number {
  if (total <= 0 || count <= 0) {
    return 0;
  }
  return Math.max(3, Math.round((count / total) * 100));
}

function RatingCard({
  averageRating,
  totalCount,
  t,
}: {
  averageRating: number;
  totalCount: number;
  t: ReviewsTranslator;
}): React.JSX.Element {
  return (
    <Card size="compact" className="gap-2 p-5">
      <p className="text-xs font-semibold text-muted-foreground">
        {t("sidebar_rating")}
      </p>
      <div className="flex items-baseline gap-2">
        <Star className="size-5 self-center fill-warning-bg text-warning" />
        <span className="text-3xl font-semibold tabular-nums text-foreground">
          {averageRating.toFixed(1)}
        </span>
        <span className="text-xs text-muted-foreground">
          {t("total_reviews_count", { count: totalCount })}
        </span>
      </div>
    </Card>
  );
}

function StarDistributionCard({
  starCounts,
  starTotal,
  t,
}: {
  starCounts: LocationReviewStats["starCounts"];
  starTotal: number;
  t: ReviewsTranslator;
}): React.JSX.Element {
  return (
    <Card size="compact" className="gap-3 p-5">
      <p className="text-xs font-semibold text-muted-foreground">
        {t("sidebar_star_distribution")}
      </p>
      <ul className="space-y-2.5">
        {STAR_LEVELS.map((stars) => {
          const count = starCounts[stars];
          const width = barPercentage(count, starTotal);
          return (
            <li key={stars} className="flex items-center gap-3">
              <span className="sr-only">
                {t("sidebar_star_row_label", { stars })}
              </span>
              <span
                aria-hidden="true"
                className="flex w-8 shrink-0 items-center gap-1 text-xs font-medium tabular-nums text-foreground"
              >
                <span>{stars}</span>
                <Star className="size-3 shrink-0 fill-foreground text-foreground" />
              </span>
              <span
                aria-hidden="true"
                className="block h-1.5 flex-1 overflow-hidden rounded-full bg-muted"
              >
                <span
                  className="block h-full rounded-full bg-foreground"
                  style={{ width: `${width}%` }}
                />
              </span>
              <span className="w-9 shrink-0 text-end text-xs tabular-nums text-muted-foreground">
                {count}
              </span>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}

function ReplyRateCard({
  replyRate,
  repliedCount,
  totalCount,
  t,
}: {
  replyRate: number;
  repliedCount: number;
  totalCount: number;
  t: ReviewsTranslator;
}): React.JSX.Element {
  return (
    <Card size="compact" className="gap-3 p-5">
      <p className="text-xs font-semibold text-muted-foreground">
        {t("sidebar_reply_rate")}
      </p>
      <div className="flex items-baseline gap-2">
        <span className="text-3xl font-semibold tabular-nums text-foreground">
          {replyRate}%
        </span>
      </div>
      <span className="block h-1.5 overflow-hidden rounded-full bg-muted">
        <span
          className="block h-full rounded-full bg-foreground"
          style={{ width: `${replyRate > 0 ? Math.max(3, replyRate) : 0}%` }}
        />
      </span>
      <p className="text-xs tabular-nums text-muted-foreground">
        {t("sidebar_replied_of_total", {
          replied: repliedCount,
          total: totalCount,
        })}
      </p>
    </Card>
  );
}

function TopTemplatesCard({
  templates,
  t,
}: {
  templates: LocationReviewStats["topTemplates"];
  t: ReviewsTranslator;
}): React.JSX.Element {
  return (
    <Card size="compact" className="gap-3 p-5">
      <p className="text-xs font-semibold text-muted-foreground">
        {t("sidebar_top_templates")}
      </p>
      <ul className="space-y-2.5">
        {templates.map((template) => (
          <li
            key={template.id}
            className="flex items-center justify-between gap-3 text-sm"
          >
            <span
              dir="auto"
              className="min-w-0 truncate font-medium text-foreground"
            >
              {template.name}
            </span>
            <span className="shrink-0 text-xs tabular-nums text-muted-foreground">
              {t("sidebar_template_uses", { count: template.usageCount })}
            </span>
          </li>
        ))}
      </ul>
    </Card>
  );
}

/**
 * Sticky side column for the Reviews tab:
 * (0) Rating with review count
 * (1) Star distribution 5 to 1 with counts and ink bars
 * (2) Reply rate percentage (when stored reviews exist)
 * (3) Average reply time is omitted because reply timestamps are not stored on reviews
 * (4) Up to three most used reply templates by name (when used templates exist)
 */
export async function ReviewsSideColumn({
  stats,
  averageRating,
  totalCount,
  repliedCount,
}: ReviewsSideColumnProps): Promise<React.JSX.Element | null> {
  if (stats === null) {
    return null;
  }

  const t = await getReviewsTranslator();
  const starTotal = STAR_LEVELS.reduce(
    (sum, rating) => sum + stats.starCounts[rating],
    0,
  );
  const replyRate =
    totalCount > 0 ? Math.round((repliedCount / totalCount) * 100) : null;

  return (
    <div className="space-y-4">
      <RatingCard averageRating={averageRating} totalCount={totalCount} t={t} />
      <StarDistributionCard
        starCounts={stats.starCounts}
        starTotal={starTotal}
        t={t}
      />
      {replyRate !== null ? (
        <ReplyRateCard
          replyRate={replyRate}
          repliedCount={repliedCount}
          totalCount={totalCount}
          t={t}
        />
      ) : null}
      {stats.topTemplates.length > 0 ? (
        <TopTemplatesCard templates={stats.topTemplates} t={t} />
      ) : null}
    </div>
  );
}
