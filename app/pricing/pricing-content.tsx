"use client";

import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import { CtaCircle } from "@/components/marketing/blueprint/cta-circle";
import { HairlineColumns } from "@/components/marketing/blueprint/hairline-columns";
import { PageHero } from "@/components/marketing/blueprint/page-hero";
import { SectionFrame } from "@/components/marketing/blueprint/section-frame";
import { SectionHeader } from "@/components/marketing/blueprint/section-header";
import { HairlineFaq } from "@/components/marketing/blueprint/hairline-faq";
import { SplitSection } from "@/components/marketing/blueprint/split-section";
import { highlights } from "./_components/pricing-content/highlights";
import { useRouter, useSearchParams } from "next/navigation";
import { LocalizedLink as Link } from "@/components/i18n/localized-link";
import { ArrowRight } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { createCheckoutSession } from "@/app/actions/stripe";
import { type BillingInterval } from "@/lib/config/subscription-plans";
import { buildPostLoginPath } from "@/lib/auth/redirect-utils";
import {
  MIN_LOCATIONS,
  PlanFeature,
} from "./_components/pricing-content/pricing-content-shared";
import { SimplePlanCard } from "./_components/pricing-content/simple-plan-card";
import { ProPlanCard } from "./_components/pricing-content/pro-plan-card";
import { ComparisonTable } from "./_components/pricing-content/comparison-table";

// `?plan=` values that trigger auto-checkout after login. Legacy plan ids
// (starter/growth) still arrive from old links and map to monthly Pro.
const PLAN_PARAM_INTERVALS: Record<string, BillingInterval> = {
  starter: "month",
  pro: "month",
  growth: "month",
  pro_yearly: "year",
};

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
  const tb = useTranslations("blueprint_sales");
  const th = useTranslations("home_v3");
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
    <>
      <PageHero
        eyebrow={t("simple_pricing")}
        before={tb("pricing_hero_before")}
        accent={tb("pricing_hero_accent")}
        description={t("pricing_description")}
      />

      <SectionFrame index="02" className="flex flex-col gap-8 py-16 lg:py-24">
        {(error ?? "") !== "" && (
          <p
            role="alert"
            className="rounded-sm border border-dashed border-destructive px-4 py-3 text-center text-sm text-destructive"
          >
            {error}
          </p>
        )}
        <HairlineColumns
          framed
          items={[
            <SimplePlanCard
              key="free"
              name={tp("free")}
              description={t("free_desc")}
              price={t("price_free")}
              features={freeFeatures}
              t={t}
              cta={
                <Button variant="outline" size="lg" className="w-fit" asChild>
                  <Link href="/signup">{t("cta_get_started")}</Link>
                </Button>
              }
            />,
            <ProPlanCard
              key="pro"
              interval={billingInterval}
              onIntervalChange={setBillingInterval}
              locations={locations}
              onLocationsChange={setLocations}
              onSubscribe={() => handleSubscribe(billingInterval, locations)}
              isLoading={isPending || isCheckoutLoading}
              hasPaidPlan={hasPaidPlan}
              t={t}
              tp={tp}
            />,
            <SimplePlanCard
              key="agency"
              name={tp("agency")}
              description={t("agency_desc")}
              price={t("price_custom")}
              features={agencyFeatures}
              t={t}
              cta={
                <Button variant="outline" size="lg" className="w-fit" asChild>
                  <Link href="/contact?inquiry=enterprise">
                    {t("contact_sales")}
                    <ArrowRight className="ms-2 size-4 rtl:rotate-180" />
                  </Link>
                </Button>
              }
            />,
          ]}
        />
      </SectionFrame>

      <SectionFrame index="03" className="flex flex-col gap-10 py-16 lg:py-24">
        <SectionHeader
          eyebrow={tb("pricing_details_eyebrow")}
          accent={t("compare_title")}
        />
        <p className="-mt-4 max-w-2xl text-lg text-muted-foreground">
          {t("compare_description")}
        </p>
        <ComparisonTable t={t} tp={tp} />
      </SectionFrame>

      <SectionFrame index="04" className="flex flex-col gap-12 py-16 lg:py-24">
        <SectionHeader
          eyebrow={tb("pricing_highlights_eyebrow")}
          accent={tb("pricing_highlights_accent")}
        />
        <ul className="grid grid-cols-1 border-y border-border lg:grid-cols-4 lg:py-8">
          {highlights.map((item) => (
            <li
              key={item.titleKey}
              className="flex flex-col gap-3 border-border py-8 lg:px-8 lg:py-2 lg:first:ps-0 lg:last:pe-0 [&:not(:first-child)]:border-t lg:[&:not(:first-child)]:border-t-0 lg:[&:not(:first-child)]:border-s"
            >
              <item.icon
                className="size-6 text-primary"
                strokeWidth={1.5}
                aria-hidden="true"
              />
              <h3 className="text-xl font-semibold text-foreground">
                {t(item.titleKey)}
              </h3>
              <p className="leading-relaxed text-muted-foreground">
                {t(item.descriptionKey)}
              </p>
            </li>
          ))}
        </ul>
      </SectionFrame>

      <SplitSection
        index="05"
        eyebrow={th("faq.eyebrow")}
        accent={t("faq_title")}
      >
        <HairlineFaq
          items={[1, 2, 3, 4].map((num) => ({
            question: t(`faq_q${num}`),
            answer: t(`faq_a${num}`),
          }))}
        />
      </SplitSection>

      <CtaCircle
        index="06"
        eyebrow={th("cta.eyebrow")}
        before={th("cta.before")}
        accent={th("cta.accent")}
        body={th("cta.body")}
      >
        <Button asChild size="lg">
          <Link href="/signup">{th("start_free")}</Link>
        </Button>
        <Button asChild variant="outline" size="lg">
          <Link href="/contact?inquiry=enterprise">{t("contact_sales")}</Link>
        </Button>
      </CtaCircle>
    </>
  );
}
