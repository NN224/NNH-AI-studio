"use client";

import { LocalizedLink as Link } from "@/components/i18n/localized-link";
import { motion } from "framer-motion";
import { Loader2, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Slider } from "@/components/ui/slider";
import {
  PRO_PRICING,
  calculateProPrice,
} from "@/lib/config/subscription-plans";
import {
  MIN_LOCATIONS,
  cardVariants,
  PlanFeature,
  ProPlanCardProps,
} from "./pricing-content-shared";
import { FeatureList } from "./feature-list";
import { PlanIcon } from "./plan-icon";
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
    <motion.div variants={cardVariants} className="h-full">
      <Card className="relative h-full flex flex-col transition-all duration-300 border-2 border-primary shadow-[0_0_40px_rgba(255,107,0,0.15)] bg-gradient-to-b from-primary/5 to-background scale-[1.02] z-10">
        <div className="absolute -top-3 left-1/2 -translate-x-1/2">
          <Badge className="bg-primary hover:bg-primary text-primary-foreground px-3 py-1 text-xs font-semibold">
            {t("most_popular")}
          </Badge>
        </div>

        <CardHeader className="pb-4">
          <PlanIcon icon={Sparkles} accent />
          <CardTitle className="text-xl font-semibold">
            {t("pro_title")}
          </CardTitle>
          <CardDescription className="text-sm">{t("pro_desc")}</CardDescription>
        </CardHeader>

        <CardContent className="flex-grow">
          <div className="mb-4">
            <IntervalToggle
              interval={interval}
              onIntervalChange={onIntervalChange}
              t={t}
            />
          </div>

          <div className="mb-1">
            <span className="text-4xl font-bold">{formatUsd(firstPrice)}</span>
            <span className="text-muted-foreground text-sm">{period}</span>
            <span className="text-muted-foreground text-sm ms-1">
              {t("first_location_price")}
            </span>
          </div>
          <p className="text-sm text-muted-foreground mb-6">
            + {formatUsd(additionalPrice)}
            {period} {t("additional_location_price")}
          </p>

          <div className="rounded-xl border bg-muted/30 p-4 mb-6 space-y-3">
            <div className="flex items-center justify-between text-sm">
              <span className="font-medium">{tp("calculator_title")}</span>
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
              <span className="text-2xl font-bold" aria-live="polite">
                {formatUsd(total)}
              </span>
            </div>
          </div>

          <Separator className="mb-6" />
          <FeatureList features={features} accent t={t} />
        </CardContent>

        <CardFooter className="pt-4 flex-col gap-2">
          {hasPaidPlan ? (
            <Button
              className="w-full h-11 font-medium"
              variant="outline"
              asChild
            >
              <Link href="/dashboard/settings?tab=billing">
                {t("manage_subscription")}
              </Link>
            </Button>
          ) : (
            <Button
              className="w-full h-11 font-medium transition-all shadow-[0_0_20px_rgba(255,107,0,0.3)]"
              disabled={isLoading}
              onClick={onSubscribe}
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-4 h-4 me-2 animate-spin" />
                  {t("processing")}
                </>
              ) : (
                t("cta_subscribe")
              )}
            </Button>
          )}
          <p className="text-xs text-muted-foreground text-center">
            {t("billing_hint")}
          </p>
        </CardFooter>
      </Card>
    </motion.div>
  );
}
