"use client";

import React, { useState } from "react";
import { LocalizedLink as Link } from "@/components/i18n/localized-link";
import { useTranslations, useLocale } from "next-intl";
import { Shield, Sparkles, Building2, Clock, ExternalLink } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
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
  type PlanId,
} from "@/lib/config/subscription-plans";
import { BillingAddLocationDialog } from "./billing-add-location-dialog";
import { BillingPlanFeatures } from "./billing-plan-features";
import { BillingFreeQuotas } from "./billing-free-quotas";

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

const PLAN_ICONS: Record<EffectivePlan, React.JSX.Element> = {
  free: <Shield className="w-6 h-6" />,
  pro: <Sparkles className="w-6 h-6" />,
  agency: <Building2 className="w-6 h-6" />,
};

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
  const tLocations = useTranslations("locations");
  const tCommon = useTranslations("common");
  const locale = useLocale();

  const [isOpeningPortal, setIsOpeningPortal] = useState(false);
  const [isAddLocationOpen, setIsAddLocationOpen] = useState(false);
  const [isAddingLocation, setIsAddingLocation] = useState(false);

  const effectivePlan = normalizePlan(subscriptionTier);
  const isPaid = effectivePlan !== "free";
  const isPro = effectivePlan === "pro";
  const isYearly = billingInterval === "year";
  const intervalLabel = isYearly ? t("billing_year") : t("billing_month");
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
  const firstLocationCents = isYearly
    ? PRO_PRICING.firstLocationYearly
    : PRO_PRICING.firstLocationMonthly;
  const additionalLocationCents = isYearly
    ? PRO_PRICING.additionalLocationYearly
    : PRO_PRICING.additionalLocationMonthly;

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
        const data = result.data as { quantity: number };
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

  return (
    <section id="billing" className="space-y-5 pt-8 border-t border-ui-12/5">
      <div>
        <h2 className="text-lg font-medium text-ui-12 tracking-tight">
          {t("billing")}
        </h2>
        <p className="text-sm text-ui-6 mt-0.5">{t("billing_desc")}</p>
      </div>

      <Card size="compact" className="p-6">
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-6">
          <div className="flex items-start gap-4">
            <div className="w-14 h-14 rounded-xl flex items-center justify-center flex-shrink-0 bg-muted text-muted-foreground">
              {PLAN_ICONS[effectivePlan]}
            </div>

            <div>
              <div className="flex items-center gap-2 mb-1">
                <span className="text-xs font-semibold text-ui-7 tracking-wider uppercase">
                  {t("current_plan")}
                </span>
                {isActive && (
                  <Badge variant="outline" className="text-success">
                    {t("billing_active")}
                  </Badge>
                )}
              </div>
              <h3 className="text-2xl font-semibold text-ui-12">
                {tPlan(subscriptionTier)}
              </h3>
              <p className="text-sm text-ui-7 mt-1">
                {tPricing(`${effectivePlan}_desc`)}
              </p>

              {isPaid && (
                <p className="text-sm text-ui-8 mt-3 tabular-nums">
                  {locationsAllowed === Infinity
                    ? t("billing_feature_locations_unlimited")
                    : t("billing_feature_locations", {
                        count: locationsAllowed,
                      })}
                </p>
              )}
              {currentTotalCents > 0 && (
                <div className="mt-1 tabular-nums">
                  <span className="text-2xl font-bold text-ui-12">
                    {formatUsd(currentTotalCents)}
                  </span>
                  <span className="text-ui-7 text-sm">/{intervalLabel}</span>
                </div>
              )}
              {isPerLocationBilling && (
                <p className="text-xs text-ui-6 mt-1 tabular-nums">
                  {`${formatUsd(firstLocationCents)}/${intervalLabel} ${tPricing("first_location_price")} · +${formatUsd(additionalLocationCents)}/${intervalLabel} ${tPricing("additional_location_price")}`}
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
                <ExternalLink className="w-4 h-4" />
                {t("billing_manage")}
              </Button>
            ) : isPaid && !hasStripeCustomer ? (
              <Card size="compact" className="p-3 text-xs text-ui-7">
                <p>
                  {t("plan_managed_by_nnh")}{" "}
                  <Button asChild variant="ghost" size="auto">
                    <Link href="/contact">{t("contact_us_to_change")}</Link>
                  </Button>
                </p>
              </Card>
            ) : (
              <Button asChild variant="outline" className="w-full">
                <Link href="/pricing">
                  <Sparkles className="w-4 h-4" />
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

        <BillingPlanFeatures
          planFeatures={getPlanFeatures(subscriptionTier)}
          effectivePlan={effectivePlan}
        />

        {!isPaid && <BillingFreeQuotas />}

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
