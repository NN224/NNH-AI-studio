"use client";

import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { LocalizedLink as Link } from "@/components/i18n/localized-link";
import Image from "next/image";
import { motion } from "framer-motion";
import {
  Check,
  X,
  Loader2,
  ArrowLeft,
  ArrowRight,
  Sparkles,
  Building2,
  Shield,
  Clock,
  BarChart3,
  MessageSquare,
  RefreshCw,
} from "lucide-react";
import { useTranslations } from "next-intl";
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
import { createCheckoutSession } from "@/app/actions/stripe";
import { cn } from "@/lib/utils";
import {
  PRO_PRICING,
  calculateProPrice,
  type BillingInterval,
} from "@/lib/config/subscription-plans";
import { buildPostLoginPath } from "@/lib/auth/redirect-utils";

type Translate = (
  key: string,
  values?: Record<string, string | number>,
) => string;

const MIN_LOCATIONS = 1;
const MAX_LOCATIONS = 10;

// `?plan=` values that trigger auto-checkout after login. Legacy plan ids
// (starter/growth) still arrive from old links and map to monthly Pro.
const PLAN_PARAM_INTERVALS: Record<string, BillingInterval> = {
  starter: "month",
  pro: "month",
  growth: "month",
  pro_yearly: "year",
};

function formatUsd(cents: number): string {
  return `$${(cents / 100).toLocaleString("en-US")}`;
}

// ============================================================================
// Animation Variants
// ============================================================================
const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.1,
      delayChildren: 0.2,
    },
  },
};

const cardVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.5,
      ease: "easeOut" as const,
    },
  },
};

// ============================================================================
// Shared card pieces
// ============================================================================
interface PlanFeature {
  text: string;
  included: boolean;
  highlight?: boolean;
  comingSoon?: boolean;
}

function FeatureList({
  features,
  accent,
  t,
}: {
  features: PlanFeature[];
  accent: boolean;
  t?: Translate;
}): React.ReactElement {
  return (
    <ul className="space-y-3">
      {features.map((feature) => (
        <li key={feature.text} className="flex items-start gap-3 text-sm">
          {feature.included ? (
            <Check
              className={cn(
                "w-4 h-4 mt-0.5 flex-shrink-0",
                accent || feature.highlight === true
                  ? "text-primary"
                  : "text-green-500",
              )}
            />
          ) : (
            <X className="w-4 h-4 mt-0.5 flex-shrink-0 text-muted-foreground/40" />
          )}
          <span
            className={cn(
              "flex-1 flex items-center justify-between gap-2",
              feature.included
                ? feature.highlight === true
                  ? "text-foreground font-medium"
                  : "text-foreground"
                : "text-muted-foreground/60",
            )}
          >
            <span>{feature.text}</span>
            {feature.comingSoon && t && (
              <span className="text-[10px] font-medium px-1.5 py-0.5 rounded-full bg-muted text-muted-foreground border shrink-0">
                {t("coming_soon")}
              </span>
            )}
          </span>
        </li>
      ))}
    </ul>
  );
}

function PlanIcon({
  icon: Icon,
  accent,
}: {
  icon: React.ElementType;
  accent: boolean;
}): React.ReactElement {
  return (
    <div
      className={cn(
        "w-12 h-12 rounded-xl flex items-center justify-center mb-4",
        accent
          ? "bg-primary/20 text-primary"
          : "bg-muted text-muted-foreground",
      )}
    >
      <Icon className="w-6 h-6" />
    </div>
  );
}

// ============================================================================
// Free & Agency cards
// ============================================================================
interface SimplePlanCardProps {
  icon: React.ElementType;
  name: string;
  description: string;
  price: string;
  features: PlanFeature[];
  cta: React.ReactNode;
  t?: Translate;
}

function SimplePlanCard({
  icon,
  name,
  description,
  price,
  features,
  cta,
  t,
}: SimplePlanCardProps): React.ReactElement {
  return (
    <motion.div variants={cardVariants} className="h-full">
      <Card className="relative h-full flex flex-col transition-all duration-300 border-border hover:border-muted-foreground/30 bg-card">
        <CardHeader className="pb-4">
          <PlanIcon icon={icon} accent={false} />
          <CardTitle className="text-xl font-semibold">{name}</CardTitle>
          <CardDescription className="text-sm">{description}</CardDescription>
        </CardHeader>
        <CardContent className="flex-grow">
          <div className="mb-6">
            <span className="text-4xl font-bold">{price}</span>
          </div>
          <Separator className="mb-6" />
          <FeatureList features={features} accent={false} t={t} />
        </CardContent>
        <CardFooter className="pt-4">{cta}</CardFooter>
      </Card>
    </motion.div>
  );
}

// ============================================================================
// Pro card with interval toggle and locations calculator
// ============================================================================
interface ProPlanCardProps {
  interval: BillingInterval;
  onIntervalChange: (interval: BillingInterval) => void;
  locations: number;
  onLocationsChange: (locations: number) => void;
  onSubscribe: () => void;
  isLoading: boolean;
  hasPaidPlan?: boolean;
  t: Translate;
  tp: Translate;
}

function IntervalToggle({
  interval,
  onIntervalChange,
  t,
}: Pick<
  ProPlanCardProps,
  "interval" | "onIntervalChange" | "t"
>): React.ReactElement {
  const options: { value: BillingInterval; label: string }[] = [
    { value: "month", label: t("billing_monthly") },
    { value: "year", label: t("billing_yearly") },
  ];

  return (
    <div
      role="radiogroup"
      className="inline-flex rounded-full border bg-muted/50 p-1 text-xs font-medium"
    >
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          role="radio"
          aria-checked={interval === option.value}
          onClick={() => onIntervalChange(option.value)}
          className={cn(
            "rounded-full px-3 py-1.5 transition-colors",
            interval === option.value
              ? "bg-primary text-primary-foreground"
              : "text-muted-foreground hover:text-foreground",
          )}
        >
          {option.label}
          {option.value === "year" && (
            <span className="ms-1 opacity-80">({t("yearly_save")})</span>
          )}
        </button>
      ))}
    </div>
  );
}

function ProPlanCard({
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

// ============================================================================
// Comparison table
// ============================================================================
type CompareCell = string | boolean;

interface CompareRow {
  labelKey: string;
  cells: [CompareCell, CompareCell, CompareCell];
}

function CompareCellView({
  cell,
  accent,
}: {
  cell: CompareCell;
  accent: boolean;
}): React.ReactElement {
  if (cell === true) {
    return (
      <Check
        className={cn(
          "w-4 h-4 mx-auto",
          accent ? "text-primary" : "text-green-500",
        )}
      />
    );
  }
  if (cell === false) {
    return <X className="w-4 h-4 mx-auto text-muted-foreground/40" />;
  }
  return <span className={cn("text-sm", accent && "font-medium")}>{cell}</span>;
}

function ComparisonTable({
  t,
  tp,
}: {
  t: Translate;
  tp: Translate;
}): React.ReactElement {
  const rows: CompareRow[] = [
    {
      labelKey: "compare_locations",
      cells: ["1", tp("per_location"), t("compare_unlimited")],
    },
    {
      labelKey: "compare_ai_replies",
      cells: [t("compare_limited"), true, true],
    },
    {
      labelKey: "compare_auto_sync",
      cells: [t("compare_daily"), t("compare_hourly"), t("compare_hourly")],
    },
    {
      labelKey: "compare_manual_sync",
      cells: [
        t("compare_manual_sync_free"),
        t("compare_manual_sync_pro"),
        t("compare_manual_sync_pro"),
      ],
    },
    {
      labelKey: "compare_support",
      cells: [false, t("compare_priority"), t("compare_dedicated")],
    },
    { labelKey: "compare_white_label", cells: [false, false, true] },
    { labelKey: "compare_api", cells: [false, false, true] },
  ];

  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse">
        <thead>
          <tr className="border-b">
            <th className="text-start py-4 px-4 font-medium text-muted-foreground">
              {t("compare_feature")}
            </th>
            <th className="text-center py-4 px-4 font-semibold">
              {tp("free")}
            </th>
            <th className="text-center py-4 px-4 font-semibold text-primary">
              {tp("pro")}
            </th>
            <th className="text-center py-4 px-4 font-semibold">
              {tp("agency")}
            </th>
          </tr>
        </thead>
        <tbody className="divide-y">
          {rows.map((row) => (
            <tr
              key={row.labelKey}
              className="hover:bg-muted/50 transition-colors"
            >
              <td className="py-4 px-4 text-sm">
                <span className="inline-flex items-center gap-2">
                  <span>{t(row.labelKey)}</span>
                  {(row.labelKey === "compare_white_label" ||
                    row.labelKey === "compare_api") && (
                    <span className="text-[10px] font-medium px-1.5 py-0.5 rounded-full bg-muted text-muted-foreground border">
                      {t("coming_soon")}
                    </span>
                  )}
                </span>
              </td>
              {row.cells.map((cell, index) => (
                <td key={index} className="py-4 px-4 text-center">
                  <CompareCellView cell={cell} accent={index === 1} />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// ============================================================================
// Feature Highlights Section
// ============================================================================
interface Highlight {
  icon: React.ElementType;
  titleKey: string;
  descriptionKey: string;
}

const highlights: Highlight[] = [
  {
    icon: MessageSquare,
    titleKey: "highlight_ai_replies_title",
    descriptionKey: "highlight_ai_replies_desc",
  },
  {
    icon: RefreshCw,
    titleKey: "highlight_auto_sync_title",
    descriptionKey: "highlight_auto_sync_desc",
  },
  {
    icon: BarChart3,
    titleKey: "highlight_analytics_title",
    descriptionKey: "highlight_analytics_desc",
  },
  {
    icon: Clock,
    titleKey: "highlight_monitoring_title",
    descriptionKey: "highlight_monitoring_desc",
  },
];

// FAQ keys are defined in the translation files (faq_q1-4, faq_a1-4)

// ============================================================================
// Main Pricing Content Component
// ============================================================================
export function PricingContent({
  hasPaidPlan = false,
}: {
  hasPaidPlan?: boolean;
} = {}): React.ReactElement {
  const t = useTranslations("pricing_page");
  const tp = useTranslations("plan");
  const router = useRouter();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();
  const [isCheckoutLoading, setIsCheckoutLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [billingInterval, setBillingInterval] =
    useState<BillingInterval>("month");
  const [locations, setLocations] = useState(MIN_LOCATIONS);
  const autoCheckoutTriggeredRef = useRef(false);

  const requestedPlanId = searchParams.get("plan");

  const handleSubscribe = useCallback(
    (checkoutInterval: BillingInterval, checkoutLocations?: number): void => {
      setError(null);
      setIsCheckoutLoading(true);

      startTransition(async () => {
        try {
          const result = await createCheckoutSession({
            interval: checkoutInterval,
            locations: checkoutLocations ?? locations,
          });

          const checkoutUrl = result.data?.url;

          if (
            result.success &&
            typeof checkoutUrl === "string" &&
            checkoutUrl !== ""
          ) {
            window.location.href = checkoutUrl;
          } else if ((result.error ?? "") === "Unauthorized") {
            const planParam =
              checkoutInterval === "year" ? "pro_yearly" : "pro";
            router.push(
              `/login?redirect=${encodeURIComponent(buildPostLoginPath("/pricing", planParam))}`,
            );
          } else {
            setError(
              (result.error ?? "").trim() !== ""
                ? (result.error as string)
                : t("something_went_wrong"),
            );
          }
        } catch {
          setError(t("something_went_wrong"));
        } finally {
          setIsCheckoutLoading(false);
        }
      });
    },
    [locations, router, startTransition, t],
  );

  useEffect(() => {
    if (autoCheckoutTriggeredRef.current || requestedPlanId === null) {
      return;
    }

    const requestedInterval = PLAN_PARAM_INTERVALS[requestedPlanId];
    if (requestedInterval === undefined) {
      return;
    }

    autoCheckoutTriggeredRef.current = true;
    setBillingInterval(requestedInterval);
    handleSubscribe(requestedInterval, MIN_LOCATIONS);
  }, [handleSubscribe, requestedPlanId]);

  const freeFeatures: PlanFeature[] = [
    { text: t("feature_1_location"), included: true },
    { text: t("feature_review_analysis"), included: true, highlight: true },
    { text: t("feature_ai_drafts_limited"), included: true },
    { text: t("feature_assistant_limited"), included: true },
    { text: t("feature_posts_limited"), included: true },
    { text: t("feature_daily_sync"), included: true },
    { text: t("feature_auto_reply"), included: false },
    { text: t("feature_daily_brief"), included: false },
    { text: t("feature_ai_posts"), included: false },
  ];

  const agencyFeatures: PlanFeature[] = [
    { text: t("feature_unlimited_locations"), included: true, highlight: true },
    { text: t("feature_everything_in_pro"), included: true },
    {
      text: t("feature_white_label"),
      included: true,
      highlight: true,
      comingSoon: true,
    },
    { text: t("feature_api_access"), included: true, comingSoon: true },
    { text: t("feature_dedicated_manager"), included: true },
    { text: t("feature_custom_integrations"), included: true },
  ];

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b">
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2">
            <Image
              src="/nnh-logo.png"
              alt="NNH AI Studio"
              width={28}
              height={28}
            />
            <span className="font-semibold">{t("nnh_ai_studio")}</span>
          </Link>
          <Link
            href="/"
            className="flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors text-sm"
          >
            <ArrowLeft className="w-4 h-4 rtl:rotate-180" />
            {t("back_to_home")}
          </Link>
        </div>
      </header>

      {/* Hero Section */}
      <section className="max-w-6xl mx-auto px-6 py-16 md:py-24 text-center">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          <Badge variant="secondary" className="mb-4">
            {t("simple_pricing")}
          </Badge>
          <h1 className="text-4xl md:text-5xl font-bold tracking-tight mb-4">
            {t("choose_your_plan")}
          </h1>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            {t("pricing_description")}
          </p>
        </motion.div>
      </section>

      {/* Pricing Cards */}
      <section className="max-w-6xl mx-auto px-6 pb-16">
        {(error ?? "") !== "" && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-8 p-4 rounded-lg bg-destructive/10 border border-destructive/20 text-center"
          >
            <p className="text-destructive text-sm">{error}</p>
          </motion.div>
        )}

        <motion.div
          className="grid md:grid-cols-3 gap-6 lg:gap-8 items-stretch"
          variants={containerVariants}
          initial="hidden"
          animate="visible"
        >
          <SimplePlanCard
            icon={Shield}
            name={tp("free")}
            description={t("free_desc")}
            price={t("price_free")}
            features={freeFeatures}
            t={t}
            cta={
              <Button
                className="w-full h-11 font-medium"
                variant="outline"
                asChild
              >
                <Link href="/signup">{t("cta_get_started")}</Link>
              </Button>
            }
          />
          <ProPlanCard
            interval={billingInterval}
            onIntervalChange={setBillingInterval}
            locations={locations}
            onLocationsChange={setLocations}
            onSubscribe={() => handleSubscribe(billingInterval, locations)}
            isLoading={isPending || isCheckoutLoading}
            hasPaidPlan={hasPaidPlan}
            t={t}
            tp={tp}
          />
          <SimplePlanCard
            icon={Building2}
            name={tp("agency")}
            description={t("agency_desc")}
            price={t("price_custom")}
            features={agencyFeatures}
            t={t}
            cta={
              <Button
                className="w-full h-11 font-medium"
                variant="outline"
                asChild
              >
                <Link href="/contact?inquiry=enterprise">
                  {t("contact_sales")}
                  <ArrowRight className="w-4 h-4 ms-2 rtl:rotate-180" />
                </Link>
              </Button>
            }
          />
        </motion.div>
      </section>

      {/* Feature Comparison Table */}
      <section className="max-w-6xl mx-auto px-6 py-16">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
        >
          <h2 className="text-2xl font-bold text-center mb-2">
            {t("compare_title")}
          </h2>
          <p className="text-muted-foreground text-center mb-8">
            {t("compare_description")}
          </p>
          <ComparisonTable t={t} tp={tp} />
        </motion.div>
      </section>

      {/* Feature Highlights */}
      <section className="border-y bg-muted/30">
        <div className="max-w-6xl mx-auto px-6 py-16">
          <motion.div
            className="grid sm:grid-cols-2 lg:grid-cols-4 gap-8"
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5, staggerChildren: 0.1 }}
          >
            {highlights.map((item, index) => (
              <motion.div
                key={index}
                className="text-center"
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: index * 0.1 }}
              >
                <div className="w-12 h-12 rounded-full bg-primary/10 text-primary flex items-center justify-center mx-auto mb-4">
                  <item.icon className="w-6 h-6" />
                </div>
                <h3 className="font-semibold mb-2">{t(item.titleKey)}</h3>
                <p className="text-sm text-muted-foreground">
                  {t(item.descriptionKey)}
                </p>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* FAQ Section */}
      <section className="max-w-3xl mx-auto px-6 py-16">
        <motion.div
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
        >
          <h2 className="text-2xl font-bold text-center mb-8">
            {t("faq_title")}
          </h2>
          <div className="space-y-4">
            {[1, 2, 3, 4].map((num) => (
              <motion.div
                key={num}
                className="p-5 rounded-xl border bg-card"
                initial={{ opacity: 0, y: 10 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: (num - 1) * 0.1 }}
              >
                <h3 className="font-medium mb-2">{t(`faq_q${num}`)}</h3>
                <p className="text-sm text-muted-foreground">
                  {t(`faq_a${num}`)}
                </p>
              </motion.div>
            ))}
          </div>
        </motion.div>
      </section>

      {/* Footer */}
      <footer className="border-t py-8">
        <div className="max-w-6xl mx-auto px-6 flex flex-col sm:flex-row justify-between items-center gap-4 text-sm text-muted-foreground">
          <span>
            &copy; {new Date().getFullYear()} {t("nnh_ai_studio")}.{" "}
            {t("all_rights_reserved")}
          </span>
          <div className="flex gap-6">
            <Link
              href="/features"
              className="hover:text-foreground transition-colors"
            >
              {t("features")}
            </Link>
            <Link
              href="/contact"
              className="hover:text-foreground transition-colors"
            >
              {t("contact")}
            </Link>
            <Link
              href="/privacy"
              className="hover:text-foreground transition-colors"
            >
              {t("privacy")}
            </Link>
            <Link
              href="/terms"
              className="hover:text-foreground transition-colors"
            >
              {t("terms")}
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
