"use client";

import { useMemo, useState } from "react";
import { useTranslations, useLocale } from "next-intl";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Trash2, TrendingUp, TrendingDown, Minus, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { removeCompetitor } from "@/app/actions/competitors";
import { cn } from "@/lib/utils";
import { logError } from "@/lib/logger/newrelic";

type CompetitorTrend = "up" | "down" | "stable";

interface CompetitorCardProps {
  competitor: {
    id: string;
    competitorName: string;
    currentRating: string | number | null;
    currentReviewCount: number | null;
    trend?: CompetitorTrend;
  };
  locationId: string;
  onRefresh?: () => void;
}

export function CompetitorCard({
  competitor,
  locationId,
  onRefresh,
}: CompetitorCardProps): React.JSX.Element {
  const t = useTranslations("insights");
  const locale = useLocale();
  const numberFormat = useMemo(() => new Intl.NumberFormat(locale), [locale]);
  const ratingFormat = useMemo(
    () =>
      new Intl.NumberFormat(locale, {
        minimumFractionDigits: 1,
        maximumFractionDigits: 1,
      }),
    [locale],
  );
  const [isDeleting, setIsDeleting] = useState(false);

  const handleDelete = async (): Promise<void> => {
    if (!window.confirm(t("competitor_remove_confirm"))) return;

    setIsDeleting(true);
    try {
      const result = await removeCompetitor({
        trackingId: competitor.id,
        locationId,
      });
      if (result.success) {
        toast.success(t("competitor_removed_success"));
        onRefresh?.();
      } else {
        toast.error(result.error ?? t("competitor_remove_failed"));
      }
    } catch (error) {
      logError("[CompetitorCard] remove error", error);
      toast.error(t("competitor_remove_error"));
    } finally {
      setIsDeleting(false);
    }
  };

  const trend = competitor.trend ?? "stable";
  const trendIcon = {
    up: <TrendingUp className="h-4 w-4 text-emerald-500" />,
    down: <TrendingDown className="h-4 w-4 text-red-500" />,
    stable: <Minus className="h-4 w-4 text-muted-foreground" />,
  }[trend] ?? <Minus className="h-4 w-4" />;
  const trendLabel =
    trend === "stable" ? t("trend_stable") : t(`trend_${trend}`);

  const ratingValue =
    competitor.currentRating !== null && competitor.currentRating !== undefined
      ? ratingFormat.format(Number(competitor.currentRating))
      : "—";

  const reviewsValue =
    competitor.currentReviewCount !== null &&
    competitor.currentReviewCount !== undefined
      ? numberFormat.format(competitor.currentReviewCount)
      : numberFormat.format(0);

  return (
    <Card>
      <CardContent className="p-4 space-y-4">
        <div className="flex justify-between items-start">
          <h3
            className="font-semibold truncate pr-4"
            title={competitor.competitorName}
          >
            {competitor.competitorName}
          </h3>
          <Button
            variant="ghost"
            size="icon"
            className="h-6 w-6 -mr-2 text-muted-foreground hover:text-destructive"
            onClick={() => {
              void handleDelete();
            }}
            disabled={isDeleting}
            aria-label={`Delete ${competitor.competitorName}`}
          >
            {isDeleting ? (
              <Loader2 className="h-3 w-3 animate-spin" />
            ) : (
              <Trash2 className="h-3 w-3" />
            )}
          </Button>
        </div>

        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="text-2xl font-bold">{ratingValue}</span>
            <div className="text-xs text-muted-foreground flex flex-col leading-tight">
              <span>⭐</span>
              <span>{t("rating_label")}</span>
            </div>
          </div>
          <div className="h-8 w-px bg-border mx-2" />
          <div className="flex items-center gap-2">
            <span className="text-xl font-semibold">{reviewsValue}</span>
            <div className="text-xs text-muted-foreground flex flex-col leading-tight">
              <span>💬</span>
              <span>{t("reviews_label")}</span>
            </div>
          </div>
        </div>

        <div
          className={cn(
            "flex items-center justify-between text-xs text-muted-foreground bg-muted/50 p-2 rounded",
          )}
        >
          <span>{t("trend_30d")}</span>
          <div className="flex items-center gap-1">
            {trendIcon}
            <span className="capitalize">{trendLabel}</span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
