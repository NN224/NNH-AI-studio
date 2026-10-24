"use client";

import React, { useState } from "react";
import { LocalizedLink as Link } from "@/components/i18n/localized-link";
import { useTranslations, useLocale } from "next-intl";
import {
  Shield,
  Sparkles,
  Building2,
  Crown,
  Check,
  Clock,
  ExternalLink,
  ArrowRight,
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  createPortalSession,
  updateSubscriptionQuantityAction,
} from "@/app/actions/stripe";
import {
  PRO_PRICING,
  calculateProPrice,
  getMaxLocations,
  getPlanFeatures,
  normalizePlan,
  type BillingInterval,
  type EffectivePlan,
  type PlanFeatures,
  type PlanId,
  type PlanQuotas,
} from "@/lib/config/subscription-plans";
import { useUserPlan } from "@/hooks/use-user-plan";
import { BillingAddLocationDialog } from "./billing-add-location-dialog";

interface BillingSectionProps {
  subscriptionTier: PlanId;
  stripeCustomerId: string | null;
  stripeSubscriptionId: string | null;
  stripeCurrentPeriodEnd: Date | null;
  paidLocations: number;
  onPaidLocationsChange?: (count: number) => void;
  billingInterval?: BillingInterval;
  stripeCancelAtPeriodEnd?: boolean;
}

const FEATURE_LABEL_KEYS: Partial<Record<keyof PlanFeatures, string>> = {
  autoReply: "feature_auto_reply",
  dailyBrief: "feature_daily_brief",
  aiPosts: "feature_ai_posts",
  semanticSearch: "feature_semantic_search",
  descriptionOptimizer: "feature_description_optimizer",
  apiAccess: "feature_api_access",
  whiteLabel: "feature_white_label",
  prioritySupport: "feature_priority_support",
};

const getFeatureLabelKey = (
  feature: keyof PlanFeatures,
  plan: EffectivePlan,
): string | undefined => {
  if (feature === "ai")
    return plan === "free" ? "feature_review_analysis" : "feature_unlimited_ai";
  if (feature === "autoSync")
    return plan === "free" ? "feature_daily_sync" : "feature_hourly_sync";
  return FEATURE_LABEL_KEYS[feature];
};

type MeteredQuota = keyof Pick<
  PlanQuotas,
  "aiRepliesPerMonth" | "chatMessagesPerMonth" | "postsPerMonth"
>;
const METERED_QUOTAS: readonly MeteredQuota[] = [
  "aiRepliesPerMonth",
  "chatMessagesPerMonth",
  "postsPerMonth",
];

const formatUsd = (cents: number): string => {
  const dollars = cents / 100;
  return `$${Number.isInteger(dollars) ? dollars : dollars.toFixed(2)}`;
};

export function BillingSection({
  subscriptionTier,
  stripeCustomerId,
  stripeSubscriptionId,
  stripeCurrentPeriodEnd,
  paidLocations,
  onPaidLocationsChange,
  billingInterval = "month",
  stripeCancelAtPeriodEnd = false,
}: BillingSectionProps): React.JSX.Element {
  const t = useTranslations("settings");
  const tPlan = useTranslations("plan");
  const tPricing = useTranslations("pricing_page");
  const tAgent = useTranslations("agent");
  const tLocations = useTranslations("locations");
  const tCommon = useTranslations("common");
  const locale = useLocale();
  const { usage, quotas } = useUserPlan();

  const [isOpeningPortal, setIsOpeningPortal] = useState(false);
  const [isAddLocationOpen, setIsAddLocationOpen] = useState(false);
  const [isAddingLocation, setIsAddingLocation] = useState(false);

  const effectivePlan = normalizePlan(subscriptionTier);
  const isPaid = effectivePlan !== "free";
  const isPro = effectivePlan === "pro";
  const isYearly = billingInterval === "year";
  const hasStripeCustomer = Boolean(
    stripeCustomerId && stripeCustomerId.trim(),
  );
  const hasStripeSubscription = Boolean(
    stripeSubscriptionId && stripeSubscriptionId.trim(),
  );

  const isActive =
    hasStripeSubscription &&
    stripeCurrentPeriodEnd !== null &&
    stripeCurrentPeriodEnd > new Date();

  const locationsAllowed = getMaxLocations(subscriptionTier, paidLocations);
  const isPerLocationBilling =
    isPro && paidLocations > 0 && hasStripeSubscription;
  const currentTotalCents = isPerLocationBilling
    ? calculateProPrice(paidLocations, billingInterval)
    : 0;
  const nextTotalCents = calculateProPrice(paidLocations + 1, billingInterval);

  const planFeatures = getPlanFeatures(subscriptionTier);
  const enabledFeatures = (
    Object.keys(planFeatures) as (keyof PlanFeatures)[]
  ).filter((feature) => planFeatures[feature]);

  const formatDate = (date: Date): string =>
    new Intl.DateTimeFormat(locale === "ar" ? "ar-SA" : "en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
    }).format(date);

  const handleOpenBillingPortal = async (): Promise<void> => {
    setIsOpeningPortal(true);
    try {
      const result = await createPortalSession({
        returnPath: "/dashboard/settings?tab=billing",
      });
      if (result.success && result.data?.url) {
        window.location.href = result.data.url;
      } else {
        toast.error(t("billing_portal_error"));
      }
    } catch {
      toast.error(t("billing_portal_error"));
    } finally {
      setIsOpeningPortal(false);
    }
  };

  const handleConfirmAddLocation = async (): Promise<void> => {
    setIsAddingLocation(true);
    try {
      const result = await updateSubscriptionQuantityAction({
        quantity: paidLocations + 1,
      });
      if (result.success && result.data !== undefined) {
        const data = result.data as {
          quantity: number;
          totalCents?: number;
          monthlyTotalCents?: number;
        };
        onPaidLocationsChange?.(data.quantity);
        setIsAddLocationOpen(false);
      } else {
        toast.error(result.error ?? tCommon("something_went_wrong"));
      }
    } catch {
      toast.error(tCommon("something_went_wrong"));
    } finally {
      setIsAddingLocation(false);
    }
  };

  const planStyles: Record<
    EffectivePlan,
    { icon: React.JSX.Element; card: string; iconBg: string }
  > = {
    free: {
      icon: <Shield className="w-6 h-6" />,
      card: "from-ui-4/20 to-ui-3/10 border-ui-5/30",
      iconBg: "bg-ui-4/20 text-ui-7",
    },
    pro: {
      icon: <Sparkles className="w-6 h-6" />,
      card: "from-primary/20 to-primary/10 border-primary/30",
      iconBg: "bg-primary/20 text-primary",
    },
    agency: {
      icon: <Building2 className="w-6 h-6" />,
      card: "from-purple-500/20 to-purple-600/10 border-purple-500/30",
      iconBg: "bg-purple-500/20 text-purple-400",
    },
  };
  const planStyle = planStyles[effectivePlan];

  return (
    <section id="billing" className="space-y-5 pt-8 border-t border-ui-12/5">
      <div>
        <h2 className="text-lg font-medium text-ui-12 tracking-tight">
          {t("billing")}
        </h2>
        <p className="text-sm text-ui-6 mt-0.5">{t("billing_desc")}</p>
      </div>

      <Card
        size="compact"
        className={cn(
          "bg-gradient-to-br relative overflow-hidden p-6",
          planStyle.card,
        )}
      >
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-6">
          <div className="flex items-start gap-4">
            <div
              className={cn(
                "w-14 h-14 rounded-xl flex items-center justify-center flex-shrink-0",
                planStyle.iconBg,
              )}
            >
              {planStyle.icon}
            </div>

            <div>
              <div className="flex items-center gap-2 mb-1">
                <span className="text-xs font-semibold text-ui-7 tracking-wider uppercase">
                  {t("current_plan")}
                </span>
                {isActive && (
                  <span className="px-1.5 py-0.5 rounded text-2xs font-bold bg-success-bg/10 text-success border border-success-border/20">
                    {t("billing_active")}
                  </span>
                )}
              </div>
              <h3 className="text-2xl font-semibold text-ui-12 flex items-center gap-2">
                {tPlan(subscriptionTier)}
                {isPro && <Crown className="w-5 h-5 text-primary" />}
              </h3>
              <p className="text-sm text-ui-7 mt-1">
                {tPricing(`${effectivePlan}_desc`)}
              </p>

              {isPaid && (
                <p className="text-sm text-ui-8 mt-3">
                  {locationsAllowed === Infinity
                    ? t("billing_feature_locations_unlimited")
                    : t("billing_feature_locations", {
                        count: locationsAllowed,
                      })}
                </p>
              )}
              {currentTotalCents > 0 && (
                <div className="mt-1">
                  <span className="text-2xl font-bold text-ui-12">
                    {formatUsd(currentTotalCents)}
                  </span>
                  <span className="text-ui-7 text-sm">
                    /{isYearly ? t("billing_year") : t("billing_month")}
                  </span>
                </div>
              )}
              {isPerLocationBilling && (
                <p className="text-xs text-ui-6 mt-1">
                  {isYearly
                    ? `${formatUsd(PRO_PRICING.firstLocationYearly)}/${t("billing_year")} ${tPricing("first_location_price")} · +${formatUsd(PRO_PRICING.additionalLocationYearly)}/${t("billing_year")} ${tPricing("additional_location_price")}`
                    : `${formatUsd(PRO_PRICING.firstLocationMonthly)}/${t("billing_month")} ${tPricing("first_location_price")} · +${formatUsd(PRO_PRICING.additionalLocationMonthly)}/${t("billing_month")} ${tPricing("additional_location_price")}`}
                </p>
              )}

              {isActive && stripeCurrentPeriodEnd && (
                <p className="text-xs text-ui-6 mt-2 flex items-center gap-1">
                  <Clock className="w-3 h-3" />
                  {stripeCancelAtPeriodEnd
                    ? t("billing_cancels")
                    : t("billing_renews")}{" "}
                  {formatDate(stripeCurrentPeriodEnd)}
                </p>
              )}
            </div>
          </div>

          <div className="flex flex-col gap-2 min-w-[160px]">
            {isPaid && hasStripeCustomer ? (
              <Button
                onClick={() => void handleOpenBillingPortal()}
                isLoading={isOpeningPortal}
                loadingText={t("loading")}
                variant="outline"
                className="w-full"
              >
                <ExternalLink className="w-4 h-4 me-2" />
                {t("billing_manage")}
              </Button>
            ) : isPaid && !hasStripeCustomer ? (
              <div className="p-3 rounded-lg bg-ui-2/60 border border-ui-12/5 text-xs text-ui-7">
                <p>
                  {t("plan_managed_by_nnh")}{" "}
                  <Button asChild variant="ghost" size="auto">
                    <Link href="/contact">{t("contact_us_to_change")}</Link>
                  </Button>
                </p>
              </div>
            ) : (
              <Button asChild className="w-full">
                <Link href="/pricing">
                  <Sparkles className="w-4 h-4 me-2" />
                  {tPlan("upgrade_cta")}
                </Link>
              </Button>
            )}

            {isPerLocationBilling && (
              <Button
                variant="outline"
                className="w-full"
                onClick={() => setIsAddLocationOpen(true)}
              >
                {tLocations("add_location")}
              </Button>
            )}

            <Button asChild variant="ghost" className="w-full text-ui-7">
              <Link href="/pricing">{t("billing_view_plans")}</Link>
            </Button>
          </div>
        </div>

        <div className="mt-6 pt-6 border-t border-ui-12/5">
          <h4 className="text-xs font-semibold text-ui-7 tracking-wider uppercase mb-3">
            {t("billing_your_features")}
          </h4>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
            {enabledFeatures.map((feature) => {
              const labelKey = getFeatureLabelKey(feature, effectivePlan);
              if (labelKey === undefined) return null;
              return (
                <div
                  key={feature}
                  className="flex items-center gap-2 text-sm text-ui-8"
                >
                  <Check className="w-4 h-4 text-success" />
                  {tPricing(labelKey)}
                </div>
              );
            })}
          </div>
        </div>

        {!isPaid && (
          <div className="mt-6 pt-6 border-t border-ui-12/5 space-y-4">
            <div className="grid gap-2 md:grid-cols-3">
              {METERED_QUOTAS.map((quota) => {
                const label =
                  quota === "aiRepliesPerMonth"
                    ? tPricing("compare_ai_replies")
                    : quota === "chatMessagesPerMonth"
                      ? tAgent("tab_assistant")
                      : tAgent("tab_posts");
                const limit = quotas[quota];
                return (
                  <Card
                    size="compact"
                    key={quota}
                    className="border-ui-12/5 p-3"
                  >
                    <p className="text-sm text-ui-8">{label}</p>
                    <p className="text-xs text-ui-6 mt-0.5">
                      {Number.isFinite(limit)
                        ? tPlan("usage_meter", { used: usage[quota], limit })
                        : tPlan("usage_unlimited")}
                    </p>
                  </Card>
                );
              })}
            </div>
            <div className="flex items-start gap-3 p-4 bg-primary/5 rounded-lg border border-border">
              <Sparkles className="w-5 h-5 text-primary flex-shrink-0 mt-0.5" />
              <div className="flex-1">
                <h4 className="text-sm font-medium text-ui-12 mb-1">
                  {t("billing_unlock_title")}
                </h4>
                <p className="text-xs text-ui-7">
                  {tPlan("upgrade_required_desc")}
                </p>
                <Button asChild variant="ghost" size="auto" className="mt-2">
                  <Link href="/pricing">
                    {tPlan("upgrade_cta")}
                    <ArrowRight className="size-3" />
                  </Link>
                </Button>
              </div>
            </div>
          </div>
        )}

        <BillingAddLocationDialog
          open={isAddLocationOpen}
          onOpenChange={setIsAddLocationOpen}
          paidLocations={paidLocations}
          isAddingLocation={isAddingLocation}
          onConfirm={() => void handleConfirmAddLocation()}
          nextTotalCents={nextTotalCents}
          interval={billingInterval}
        />
      </Card>
    </section>
  );
}
