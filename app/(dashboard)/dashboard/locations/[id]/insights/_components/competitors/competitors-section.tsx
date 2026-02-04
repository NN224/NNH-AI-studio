"use client";

import {
  useEffect,
  useState,
  useCallback,
  useMemo,
  useTransition,
} from "react";
import { useTranslations, useLocale } from "next-intl";
import { getCompetitors } from "@/app/actions/competitors";
import { AddCompetitorDialog } from "./add-competitor-dialog";
import { CompetitorCard } from "./competitor-card";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Loader2 } from "lucide-react";
import { CompetitorsSectionErrorBoundary as _CompetitorsSectionErrorBoundary } from "./competitors-error-boundary";
import { logError } from "@/lib/logger/newrelic";

interface CompetitorsSectionProps {
  locationId: string;
}

type CompetitorTrend = "up" | "down" | "stable";

interface CompetitorEntry {
  id: string;
  competitorName: string;
  currentRating: string | number | null;
  currentReviewCount: number | null;
  trend?: CompetitorTrend;
}

interface CompetitorComparisonData {
  yourBusiness?: {
    name?: string | null;
    rating?: string | number | null;
    reviews?: number | null;
  };
  competitors?: CompetitorEntry[];
}

export function CompetitorsSection({ locationId }: CompetitorsSectionProps) {
  const t = useTranslations("insights");
  const locale = useLocale();
  const ratingFormat = useMemo(
    () =>
      new Intl.NumberFormat(locale, {
        minimumFractionDigits: 1,
        maximumFractionDigits: 1,
      }),
    [locale],
  );
  const reviewsFormat = useMemo(() => new Intl.NumberFormat(locale), [locale]);
  const [data, setData] = useState<CompetitorComparisonData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [_isPending, startTransition] = useTransition();

  const loadData = useCallback(async () => {
    setError(null);
    setLoading(true);
    setIsRefreshing(true);
    startTransition(() => {
      getCompetitors({ locationId })
        .then((result) => {
          if (result.success && result.data?.data) {
            setData(result.data.data);
          } else {
            setData(null);
            setError(result.error || t("competitors_load_failed"));
          }
        })
        .catch((error) => {
          logError("[CompetitorsSection] Failed to load competitors", error);
          setData(null);
          setError(t("competitors_load_failed"));
        })
        .finally(() => {
          setLoading(false);
          setIsRefreshing(false);
        });
    });
  }, [locationId, t]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  if (loading) {
    return (
      <div className="flex justify-center py-12">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold">
            {t("competitor_analysis_title")}
          </h2>
          <p className="text-sm text-muted-foreground">
            {t("competitor_analysis_desc")}
          </p>
        </div>
        <div className="flex items-center gap-3">
          {isRefreshing && (
            <span className="text-xs text-muted-foreground">
              {t("updating")}
            </span>
          )}
          <AddCompetitorDialog
            locationId={locationId}
            onSuccess={loadData}
            disabled={(data?.competitors?.length ?? 0) >= 10}
          />
        </div>
      </div>

      {error && (
        <Card className="border-destructive/40 bg-destructive/5">
          <CardContent className="py-4 flex items-center justify-between">
            <span className="text-sm text-destructive">{error}</span>
            <Button size="sm" variant="outline" onClick={loadData}>
              {t("retry")}
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Your Business Stats Highlight */}
      {data?.yourBusiness && (
        <Card className="bg-primary/5 border-primary/20">
          <CardHeader className="pb-2">
            <CardTitle className="text-base">
              {t("your_business_label", {
                name: data.yourBusiness.name || t("not_available"),
              })}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex gap-6">
              <div>
                <div className="text-2xl font-bold">
                  {data.yourBusiness.rating !== null &&
                  data.yourBusiness.rating !== undefined &&
                  data.yourBusiness.rating !== ""
                    ? ratingFormat.format(Number(data.yourBusiness.rating))
                    : t("not_available")}
                </div>
                <div className="text-xs text-muted-foreground">
                  {t("avg_rating")}
                </div>
              </div>
              <div>
                <div className="text-2xl font-bold">
                  {reviewsFormat.format(data.yourBusiness.reviews ?? 0)}
                </div>
                <div className="text-xs text-muted-foreground">
                  {t("total_reviews")}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Competitors Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {data?.competitors?.map((comp) => (
          <CompetitorCard
            key={comp.id}
            competitor={comp}
            locationId={locationId}
            onRefresh={loadData}
          />
        ))}

        {(!data?.competitors || data?.competitors?.length === 0) && (
          <div className="col-span-full border-2 border-dashed rounded-lg p-12 text-center text-muted-foreground">
            {t("competitors_empty_state")}
          </div>
        )}
      </div>
    </div>
  );
}
