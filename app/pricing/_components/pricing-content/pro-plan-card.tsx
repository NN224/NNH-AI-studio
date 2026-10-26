"use client";

import { LocalizedLink as Link } from "@/components/i18n/localized-link";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Slider } from "@/components/ui/slider";
import {
  PRO_PRICING,
  calculateProPrice,
} from "@/lib/config/subscription-plans";
import {
  MIN_LOCATIONS,
  PlanFeature,
  ProPlanCardProps,
} from "./pricing-content-shared";
import { FeatureList } from "./feature-list";
import { IntervalToggle } from "./interval-toggle";

const MAX_LOCATIONS = 10;

function formatUsd(cents: number): string {
  return `$${(cents / 100).toLocaleString("en-US")}`;
}

export function ProPlanCard({
  interval,
  onIntervalChange,
  locations,
  onLocationsChange,
  onSubscribe,
  isLoading,
  hasPaidPlan = false,
  t,
  tp,
}: ProPlanCardProps): React.ReactElement {
  const isYearly = interval === "year";
  const firstPrice = isYearly
    ? PRO_PRICING.firstLocationYearly
    : PRO_PRICING.firstLocationMonthly;
  const additionalPrice = isYearly
    ? PRO_PRICING.additionalLocationYearly
    : PRO_PRICING.additionalLocationMonthly;
  const period = isYearly ? t("per_year") : t("per_month");
  const total = calculateProPrice(locations, interval);
  const intervalUnit = isYearly
    ? t("interval_unit_year")
    : t("interval_unit_month");

  const features: PlanFeature[] = [
    { text: t("feature_unlimited_ai"), included: true, highlight: true },
    { text: t("feature_auto_reply"), included: true, highlight: true },
    { text: t("feature_review_analysis"), included: true },
    { text: t("feature_daily_brief"), included: true },
    { text: t("feature_ai_posts"), included: true },
    { text: t("feature_semantic_search"), included: true },
    { text: t("feature_description_optimizer"), included: true },
    { text: t("feature_hourly_sync"), included: true },
    { text: t("feature_team_3"), included: true, comingSoon: true },
    { text: t("feature_priority_support"), included: true },
  ];

  return (
    <>
      <h3 className="flex items-center gap-2 text-xs font-medium tracking-wide text-muted-foreground">
        {t("pro_title")}
        <Badge variant="outline" className="font-medium">
          {t("most_popular")}
        </Badge>
      </h3>
      <IntervalToggle
        interval={interval}
        onIntervalChange={onIntervalChange}
        t={t}
      />
      <p className="text-5xl font-semibold tracking-tight text-foreground">
        {formatUsd(firstPrice)}
        <span className="ms-1 text-base font-normal text-muted-foreground">
          {period}
        </span>
      </p>
      <p className="text-sm text-muted-foreground">
        {t("first_location_price")} · + {formatUsd(additionalPrice)}
        {period} {t("additional_location_price")}
      </p>
      <p className="text-sm text-muted-foreground">{t("pro_desc")}</p>

      <div className="flex flex-col gap-3 rounded-sm border border-dashed border-border bg-background p-4">
        <div className="flex items-center justify-between text-sm">
          <span className="font-medium text-foreground">
            {tp("calculator_title")}
          </span>
          <span className="text-muted-foreground">
            {t("calculator_locations", { count: locations })}
          </span>
        </div>
        <Slider
          min={MIN_LOCATIONS}
          max={MAX_LOCATIONS}
          step={1}
          value={[locations]}
          onValueChange={(values) =>
            onLocationsChange(values[0] ?? MIN_LOCATIONS)
          }
          aria-label={tp("calculator_title")}
        />
        <div className="flex items-baseline justify-between">
          <span className="text-sm text-muted-foreground">
            {tp("calculator_total", { interval: intervalUnit })}
          </span>
          <span
            className="text-2xl font-semibold text-foreground"
            aria-live="polite"
          >
            {formatUsd(total)}
          </span>
        </div>
      </div>

      <div className="my-2 flex-1">
        <FeatureList features={features} t={t} />
      </div>

      {hasPaidPlan ? (
        <Button variant="outline" size="lg" className="w-fit" asChild>
          <Link href="/dashboard/settings?tab=billing">
            {t("manage_subscription")}
          </Link>
        </Button>
      ) : (
        <Button
          size="lg"
          className="w-fit"
          disabled={isLoading}
          onClick={onSubscribe}
        >
          {isLoading ? (
            <>
              <Loader2 className="me-2 size-4 animate-spin" />
              {t("processing")}
            </>
          ) : (
            t("cta_subscribe")
          )}
        </Button>
      )}
      <p className="text-xs text-muted-foreground">{t("billing_hint")}</p>
    </>
  );
}
