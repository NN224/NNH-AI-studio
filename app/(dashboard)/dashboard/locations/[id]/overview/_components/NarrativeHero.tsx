"use client";

import { useMemo } from "react";
import { ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatLocaleNumber } from "@/lib/utils";
import { useTranslations, useLocale } from "next-intl";
import type { LocationDetail } from "@/app/data/locations";
import type { PeriodComparison } from "@/lib/google/types/performance";

// ============================================================================
// Types
// ============================================================================

interface NarrativeHeroProps {
  location: LocationDetail;
  comparison: PeriodComparison | null;
  pendingReviews: number;
  mapsUri?: string | null;
}

// ============================================================================
// Helpers
// ============================================================================

function useNarrativeSegments(
  comparison: PeriodComparison | null,
  rating: number,
  pendingReviews: number,
  locale: string,
  t: (key: string, values?: Record<string, string | number>) => string,
):
  | {
      hasData: false;
    }
  | {
      hasData: true;
      views: string;
      actions: string;
      changeContext: string;
      viewsCompare: string;
      ratingText: string;
      reviewsText: string;
      viewsChange: number | null;
    } {
  return useMemo(() => {
    if (!comparison) {
      return { hasData: false as const };
    }

    const { currentPeriod, previousPeriod, changes } = comparison;
    const views = currentPeriod.views.total;
    const prevViews = previousPeriod.views.total;
    const viewsChange = changes.views.total;
    const actions = currentPeriod.actions.total;

    const viewsFormatted = formatLocaleNumber(views, locale);
    const prevViewsFormatted = formatLocaleNumber(prevViews, locale);
    const actionsFormatted = formatLocaleNumber(actions, locale);

    // Determine change context. null = no comparable previous week: say nothing
    // rather than invent a trend.
    let changeContext: string;
    if (viewsChange === null) {
      changeContext = "";
    } else if (viewsChange > 10) {
      changeContext = t("context_strong_growth");
    } else if (viewsChange > -10) {
      changeContext = t("context_stable");
    } else if (viewsChange > -25) {
      changeContext = t("context_slight_dip");
    } else if (viewsChange > -45) {
      changeContext = t("context_moderate_dip");
    } else {
      changeContext = t("context_significant_drop");
    }

    // Views comparison text
    const viewsCompare =
      viewsChange !== null && viewsChange !== 0
        ? t("vs_last_week_of", { previous: prevViewsFormatted })
        : "";

    // Rating text
    const ratingText =
      rating > 0 ? `${t("rating_holds_at")} ${rating.toFixed(1)}★` : "";

    // Reviews text
    const reviewsText =
      pendingReviews > 0
        ? t("pending_reviews_need_reply", { count: pendingReviews })
        : t("no_pending_reviews");

    return {
      hasData: true as const,
      views: viewsFormatted,
      actions: actionsFormatted,
      changeContext,
      viewsCompare,
      ratingText,
      reviewsText,
      viewsChange: viewsChange === null ? null : Math.round(viewsChange),
    };
  }, [comparison, rating, pendingReviews, locale, t]);
}

// ============================================================================
// Main Component
// ============================================================================

export function NarrativeHero({
  location,
  comparison,
  pendingReviews,
  mapsUri,
}: NarrativeHeroProps): React.JSX.Element {
  const t = useTranslations("narrative");
  const locale = useLocale();

  const rating =
    (location.averageRating ?? "") !== ""
      ? parseFloat(location.averageRating ?? "0")
      : 0;

  const narrative = useNarrativeSegments(
    comparison,
    rating,
    pendingReviews,
    locale,
    t,
  );

  const googleMapsUri =
    (mapsUri ?? "").trim() !== ""
      ? mapsUri!
      : (location.metadata?.mapsUri ?? "").trim() !== ""
        ? location.metadata!.mapsUri!
        : null;

  return (
    <div className="relative bg-gradient-to-br from-brand/5 via-ui-2/50 to-ui-2/50 border border-border/50 rounded-2xl p-5 lg:p-6 overflow-hidden">
      {/* Background glow */}
      <div className="absolute top-0 right-0 w-64 h-64 bg-brand/5 rounded-full blur-3xl pointer-events-none" />

      <div className="relative">
        {/* Top header row with Live indicator and optional Google Maps link */}
        <div className="flex items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-2">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
            </span>
            <span className="text-xs text-ui-6 font-medium">
              {t("live_data")}
            </span>
          </div>

          {googleMapsUri && (
            <Button
              asChild
              variant="outline"
              size="xs"
              className="gap-1.5"
            >
              <a
                href={googleMapsUri}
                target="_blank"
                rel="noopener noreferrer"
              >
                <span>{t("view_on_maps")}</span>
                <ExternalLink className="size-3 text-ui-7" />
              </a>
            </Button>
          )}
        </div>

        {/* Narrative paragraph */}
        {narrative.hasData ? (
          <p className="text-md lg:text-base leading-relaxed text-ui-8">
            {t("views_intro")}{" "}
            <span className="text-ui-12 font-semibold bg-ui-12/5 px-1.5 py-0.5 rounded">
              {narrative.views}
            </span>{" "}
            {t("people_found_you")}
            {narrative.viewsCompare !== "" && (
              <>
                {" "}
                <span className="text-ui-6 text-sm">
                  — {narrative.viewsCompare}
                </span>
              </>
            )}
            {". "}
            <span className="text-ui-7 text-sm">
              {narrative.changeContext}
            </span>{" "}
            {narrative.actions !== "0" && (
              <>
                {t("customers_took")}{" "}
                <span className="text-ui-12 font-semibold bg-ui-12/5 px-1.5 py-0.5 rounded">
                  {narrative.actions}
                </span>{" "}
                {t("actions_this_week")}{" "}
              </>
            )}
            {narrative.ratingText !== "" && <>{narrative.ratingText} </>}
            {narrative.reviewsText}
          </p>
        ) : (
          <p className="text-md text-ui-7">
            {t("no_data_first_sync_notice")}
          </p>
        )}
      </div>
    </div>
  );
}
