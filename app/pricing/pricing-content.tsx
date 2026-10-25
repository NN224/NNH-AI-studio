"use client";

import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import { FaqList } from "@/components/ui/faq-list";
import { highlights } from "./_components/pricing-content/highlights";
import { useRouter, useSearchParams } from "next/navigation";
import { LocalizedLink as Link } from "@/components/i18n/localized-link";
import Image from "next/image";
import { motion } from "framer-motion";
import { ArrowLeft, ArrowRight, Building2, Shield } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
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
    <div className="min-h-screen flex flex-col bg-background">
      {/* Header */}
      <header className="border-b">
        <div className="max-w-7xl mx-auto px-6 lg:px-10 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2">
            <Image
              src="/nnh-logo.png"
              alt="NNH AI Studio"
              width={28}
              height={28}
            />
            <span className="font-semibold">{t("nnh_ai_studio")}</span>
          </Link>
          <Button
            asChild
            variant="ghost"
            size="auto"
            className="flex items-center gap-2 text-muted-foreground hover:text-foreground"
          >
            <Link href="/">
              <ArrowLeft className="w-4 h-4 rtl:rotate-180" />
              {t("back_to_home")}
            </Link>
          </Button>
        </div>
      </header>

      {/* Hero Section */}
      <section className="max-w-7xl mx-auto px-6 lg:px-10 py-16 md:py-24 text-center">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          <Badge variant="outline" className="mb-4">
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
      <section className="max-w-7xl mx-auto px-6 lg:px-10 pb-16">
        {(error ?? "") !== "" && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-8"
          >
            <Card size="compact" className="text-center">
              <p className="text-destructive text-sm">{error}</p>
            </Card>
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
      <section className="max-w-7xl mx-auto px-6 lg:px-10 py-16">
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
      <section className="border-y">
        <div className="max-w-7xl mx-auto px-6 lg:px-10 py-16">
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
                <div className="w-12 h-12 rounded-full bg-muted text-foreground flex items-center justify-center mx-auto mb-4">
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
      <section className="max-w-7xl mx-auto px-6 lg:px-10 py-16">
        <motion.div
          className="max-w-3xl mx-auto"
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
        >
          <h2 className="text-2xl font-bold text-center mb-8">
            {t("faq_title")}
          </h2>
          <FaqList
            items={[1, 2, 3, 4].map((num) => ({
              question: t(`faq_q${num}`),
              answer: t(`faq_a${num}`),
            }))}
          />
        </motion.div>
      </section>

      {/* Footer */}
      <footer className="border-t py-8 mt-auto">
        <div className="max-w-7xl mx-auto px-6 lg:px-10 flex flex-col sm:flex-row justify-between items-center gap-4 text-sm text-muted-foreground">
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
