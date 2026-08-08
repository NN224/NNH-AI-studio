"use client";

import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { motion } from "framer-motion";
import {
  Check,
  X,
  Loader2,
  ArrowLeft,
  ArrowRight,
  Sparkles,
  Zap,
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
import { createCheckoutSession } from "@/app/actions/stripe";
import { cn } from "@/lib/utils";
import { SUBSCRIPTION_PLANS } from "@/lib/config/subscription-plans";
import { buildPostLoginPath } from "@/lib/auth/redirect-utils";

// ============================================================================
// Plan Configuration
// ============================================================================
interface PlanFeature {
  text: string;
  included: boolean;
  highlight?: boolean;
}

interface Plan {
  id: string;
  name: string;
  description: string;
  price: number;
  period: string;
  stripePriceId?: string;
  features: PlanFeature[];
  cta: string;
  variant: "outline" | "default" | "highlight";
  popular?: boolean;
  icon: React.ElementType;
}

function getPlans(t: (key: string) => string): Plan[] {
  // Feature configurations for each plan (display-only, prices come from SUBSCRIPTION_PLANS)
  const planFeatures = {
    free: [
      { text: t("feature_1_location"), included: true },
      { text: t("feature_manual_sync"), included: true },
      { text: t("feature_basic_reputation"), included: true },
      { text: t("feature_ai_auto_replies"), included: false },
      { text: t("feature_daily_auto_sync"), included: false },
      { text: t("feature_advanced_analytics"), included: false },
    ],
    starter: [
      { text: t("feature_1_location"), included: true },
      { text: t("feature_daily_auto_sync"), included: true },
      {
        text: t("feature_unlimited_ai_replies"),
        included: true,
        highlight: true,
      },
      { text: t("feature_basic_analytics"), included: true },
      { text: t("feature_email_support"), included: true },
      { text: t("feature_advanced_insights"), included: false },
    ],
    pro: [
      { text: t("feature_up_to_3_locations"), included: true, highlight: true },
      { text: t("feature_realtime_sync"), included: true },
      {
        text: t("feature_unlimited_ai_posts"),
        included: true,
        highlight: true,
      },
      { text: t("feature_advanced_insights"), included: true },
      { text: t("feature_priority_support"), included: true },
      { text: t("feature_competitor_tracking"), included: true },
    ],
    agency: [
      {
        text: t("feature_unlimited_locations"),
        included: true,
        highlight: true,
      },
      { text: t("feature_everything_in_growth"), included: true },
      { text: t("feature_white_label"), included: true, highlight: true },
      { text: t("feature_dedicated_manager"), included: true },
      { text: t("feature_custom_integrations"), included: true },
      { text: t("feature_sla_guarantee"), included: true },
    ],
  };

  const planIcons = {
    free: Shield,
    starter: Zap,
    pro: Sparkles,
    agency: Building2,
  };

  const planVariants = {
    free: "outline" as const,
    starter: "default" as const,
    pro: "highlight" as const,
    agency: "outline" as const,
  };

  // Note: Agency plan is shown separately in Enterprise section
  return (["free", "starter", "pro"] as const).map((planId) => {
    const config = SUBSCRIPTION_PLANS[planId];
    const isFree = planId === "free";

    return {
      id: planId,
      name: config.name,
      description: config.description,
      price: config.priceMonthly / 100,
      period: t("per_month"),
      stripePriceId: config.stripePriceId || undefined,
      features: planFeatures[planId],
      cta: isFree ? t("cta_get_started") : t("cta_subscribe"),
      variant: planVariants[planId],
      popular: planId === "pro",
      icon: planIcons[planId],
    };
  });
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

const featureVariants = {
  hidden: { opacity: 0, x: -10 },
  visible: {
    opacity: 1,
    x: 0,
    transition: { duration: 0.3 },
  },
};

// ============================================================================
// Pricing Card Component
// ============================================================================
interface PricingCardProps {
  plan: Plan;
  onSubscribe: (priceId: string) => void | Promise<void>;
  isLoading: boolean;
  loadingPlanId: string | null;
  t: (key: string) => string;
}

function PricingCard({
  plan,
  onSubscribe,
  isLoading,
  loadingPlanId,
  t,
}: PricingCardProps): React.ReactElement {
  const isCurrentLoading = loadingPlanId === plan.id;
  const isPopular = (plan.popular ?? false) === true;

  return (
    <motion.div variants={cardVariants} className="h-full">
      <Card
        className={cn(
          "relative h-full flex flex-col transition-all duration-300",
          isPopular
            ? "border-2 border-primary shadow-[0_0_40px_rgba(255,107,0,0.15)] bg-gradient-to-b from-primary/5 to-background scale-[1.02] z-10"
            : "border-border hover:border-muted-foreground/30 bg-card",
        )}
      >
        {isPopular && (
          <div className="absolute -top-3 left-1/2 -translate-x-1/2">
            <Badge className="bg-primary hover:bg-primary text-primary-foreground px-3 py-1 text-xs font-semibold">
              {t("most_popular")}
            </Badge>
          </div>
        )}

        <CardHeader className="pb-4">
          <div
            className={cn(
              "w-12 h-12 rounded-xl flex items-center justify-center mb-4",
              isPopular
                ? "bg-primary/20 text-primary"
                : "bg-muted text-muted-foreground",
            )}
          >
            <plan.icon className="w-6 h-6" />
          </div>
          <CardTitle className="text-xl font-semibold">{plan.name}</CardTitle>
          <CardDescription className="text-sm">
            {plan.description}
          </CardDescription>
        </CardHeader>

        <CardContent className="flex-grow">
          <div className="mb-6">
            <span className="text-4xl font-bold">
              {plan.price === 0 ? t("price_free") : `$${plan.price}`}
            </span>
            {(plan.price ?? 0) > 0 && (
              <span className="text-muted-foreground text-sm">
                {plan.period}
              </span>
            )}
          </div>

          <Separator className="mb-6" />

          <motion.ul
            className="space-y-3"
            initial="hidden"
            animate="visible"
            variants={{
              visible: {
                transition: { staggerChildren: 0.05 },
              },
            }}
          >
            {plan.features.map((feature, index) => (
              <motion.li
                key={index}
                variants={featureVariants}
                className="flex items-start gap-3 text-sm"
              >
                {(feature.included ?? false) ? (
                  <Check
                    className={cn(
                      "w-4 h-4 mt-0.5 flex-shrink-0",
                      (feature.highlight ?? false)
                        ? "text-primary"
                        : isPopular
                          ? "text-primary"
                          : "text-green-500",
                    )}
                  />
                ) : (
                  <X className="w-4 h-4 mt-0.5 flex-shrink-0 text-muted-foreground/40" />
                )}
                <span
                  className={cn(
                    (feature.included ?? false)
                      ? (feature.highlight ?? false)
                        ? "text-foreground font-medium"
                        : "text-foreground"
                      : "text-muted-foreground/60",
                  )}
                >
                  {feature.text}
                </span>
              </motion.li>
            ))}
          </motion.ul>
        </CardContent>

        <CardFooter className="pt-4">
          <Button
            className={cn(
              "w-full h-11 font-medium transition-all",
              isPopular && "shadow-[0_0_20px_rgba(255,107,0,0.3)]",
            )}
            variant={plan.variant === "outline" ? "outline" : "default"}
            disabled={isLoading}
            onClick={() => {
              if ((plan.stripePriceId ?? "") !== "") {
                void onSubscribe(plan.id);
              } else if (plan.id === "free") {
                window.location.href = "/signup";
              }
            }}
          >
            {isCurrentLoading ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                {t("processing")}
              </>
            ) : (
              plan.cta
            )}
          </Button>
        </CardFooter>
      </Card>
    </motion.div>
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
export function PricingContent(): React.ReactElement {
  const t = useTranslations("pricing_page");
  const router = useRouter();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();
  const [loadingPlanId, setLoadingPlanId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const autoCheckoutTriggeredRef = useRef(false);

  const plans = getPlans(t);
  const requestedPlanId = searchParams.get("plan");

  const handleSubscribe = useCallback(
    async (planId: string): Promise<void> => {
      const plan = plans.find((p) => p.id === planId);
      if (plan === undefined || (plan.stripePriceId ?? "") === "") return;

      setError(null);
      setLoadingPlanId(planId);

      startTransition(async () => {
        try {
          const result = await createCheckoutSession({
            priceId: plan.stripePriceId!,
          });

          const checkoutUrl = result.data?.url;

          if (
            result.success &&
            typeof checkoutUrl === "string" &&
            checkoutUrl !== ""
          ) {
            window.location.href = checkoutUrl;
          } else {
            if ((result.error ?? "") === "Unauthorized") {
              router.push(
                `/login?redirect=${encodeURIComponent(buildPostLoginPath("/pricing", planId))}`,
              );
            } else {
              setError(
                (result.error ?? "").trim() !== ""
                  ? (result.error as string)
                  : t("something_went_wrong"),
              );
            }
          }
        } catch {
          setError(t("something_went_wrong"));
        } finally {
          setLoadingPlanId(null);
        }
      });
    },
    [plans, router, startTransition, t],
  );

  useEffect(() => {
    if (autoCheckoutTriggeredRef.current || (requestedPlanId ?? "") === "") {
      return;
    }

    const requestedPlan = plans.find(
      (plan) =>
        plan.id === requestedPlanId && (plan.stripePriceId ?? "").trim() !== "",
    );

    if (requestedPlan === undefined) {
      return;
    }

    autoCheckoutTriggeredRef.current = true;
    void handleSubscribe(requestedPlan.id);
  }, [handleSubscribe, plans, requestedPlanId]);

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
            <ArrowLeft className="w-4 h-4" />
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
          {plans.map((plan) => (
            <PricingCard
              key={plan.id}
              plan={plan}
              onSubscribe={handleSubscribe}
              isLoading={isPending}
              loadingPlanId={loadingPlanId}
              t={t}
            />
          ))}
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

          <div className="overflow-x-auto">
            <table className="w-full border-collapse">
              <thead>
                <tr className="border-b">
                  <th className="text-left py-4 px-4 font-medium text-muted-foreground">
                    {t("compare_feature")}
                  </th>
                  <th className="text-center py-4 px-4 font-semibold">
                    {t("plan_free")}
                  </th>
                  <th className="text-center py-4 px-4 font-semibold">
                    {t("plan_starter")}
                  </th>
                  <th className="text-center py-4 px-4 font-semibold text-primary">
                    {t("plan_growth")}
                  </th>
                  <th className="text-center py-4 px-4 font-semibold">
                    {t("enterprise_title")}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {/* Locations */}
                <tr className="hover:bg-muted/50 transition-colors">
                  <td className="py-4 px-4 text-sm">
                    {t("compare_locations")}
                  </td>
                  <td className="py-4 px-4 text-center text-sm">1</td>
                  <td className="py-4 px-4 text-center text-sm">1</td>
                  <td className="py-4 px-4 text-center text-sm font-medium">
                    3
                  </td>
                  <td className="py-4 px-4 text-center text-sm">
                    {t("compare_unlimited")}
                  </td>
                </tr>
                {/* AI Replies */}
                <tr className="hover:bg-muted/50 transition-colors">
                  <td className="py-4 px-4 text-sm">
                    {t("compare_ai_replies")}
                  </td>
                  <td className="py-4 px-4 text-center">
                    <X className="w-4 h-4 mx-auto text-muted-foreground/40" />
                  </td>
                  <td className="py-4 px-4 text-center">
                    <Check className="w-4 h-4 mx-auto text-green-500" />
                  </td>
                  <td className="py-4 px-4 text-center">
                    <Check className="w-4 h-4 mx-auto text-primary" />
                  </td>
                  <td className="py-4 px-4 text-center">
                    <Check className="w-4 h-4 mx-auto text-green-500" />
                  </td>
                </tr>
                {/* Auto Sync */}
                <tr className="hover:bg-muted/50 transition-colors">
                  <td className="py-4 px-4 text-sm">
                    {t("compare_auto_sync")}
                  </td>
                  <td className="py-4 px-4 text-center">
                    <X className="w-4 h-4 mx-auto text-muted-foreground/40" />
                  </td>
                  <td className="py-4 px-4 text-center text-sm">
                    {t("compare_daily")}
                  </td>
                  <td className="py-4 px-4 text-center text-sm font-medium">
                    {t("compare_realtime")}
                  </td>
                  <td className="py-4 px-4 text-center text-sm">
                    {t("compare_realtime")}
                  </td>
                </tr>
                {/* Competitor Tracking */}
                <tr className="hover:bg-muted/50 transition-colors">
                  <td className="py-4 px-4 text-sm">
                    {t("compare_competitor")}
                  </td>
                  <td className="py-4 px-4 text-center">
                    <X className="w-4 h-4 mx-auto text-muted-foreground/40" />
                  </td>
                  <td className="py-4 px-4 text-center">
                    <X className="w-4 h-4 mx-auto text-muted-foreground/40" />
                  </td>
                  <td className="py-4 px-4 text-center">
                    <Check className="w-4 h-4 mx-auto text-primary" />
                  </td>
                  <td className="py-4 px-4 text-center">
                    <Check className="w-4 h-4 mx-auto text-green-500" />
                  </td>
                </tr>
                {/* Priority Support */}
                <tr className="hover:bg-muted/50 transition-colors">
                  <td className="py-4 px-4 text-sm">{t("compare_support")}</td>
                  <td className="py-4 px-4 text-center">
                    <X className="w-4 h-4 mx-auto text-muted-foreground/40" />
                  </td>
                  <td className="py-4 px-4 text-center text-sm">
                    {t("compare_email")}
                  </td>
                  <td className="py-4 px-4 text-center text-sm font-medium">
                    {t("compare_priority")}
                  </td>
                  <td className="py-4 px-4 text-center text-sm">
                    {t("compare_dedicated")}
                  </td>
                </tr>
                {/* White Label */}
                <tr className="hover:bg-muted/50 transition-colors">
                  <td className="py-4 px-4 text-sm">
                    {t("compare_white_label")}
                  </td>
                  <td className="py-4 px-4 text-center">
                    <X className="w-4 h-4 mx-auto text-muted-foreground/40" />
                  </td>
                  <td className="py-4 px-4 text-center">
                    <X className="w-4 h-4 mx-auto text-muted-foreground/40" />
                  </td>
                  <td className="py-4 px-4 text-center">
                    <X className="w-4 h-4 mx-auto text-muted-foreground/40" />
                  </td>
                  <td className="py-4 px-4 text-center">
                    <Check className="w-4 h-4 mx-auto text-green-500" />
                  </td>
                </tr>
                {/* API Access */}
                <tr className="hover:bg-muted/50 transition-colors">
                  <td className="py-4 px-4 text-sm">{t("compare_api")}</td>
                  <td className="py-4 px-4 text-center">
                    <X className="w-4 h-4 mx-auto text-muted-foreground/40" />
                  </td>
                  <td className="py-4 px-4 text-center">
                    <X className="w-4 h-4 mx-auto text-muted-foreground/40" />
                  </td>
                  <td className="py-4 px-4 text-center">
                    <X className="w-4 h-4 mx-auto text-muted-foreground/40" />
                  </td>
                  <td className="py-4 px-4 text-center">
                    <Check className="w-4 h-4 mx-auto text-green-500" />
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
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

      {/* Enterprise/Agency Section */}
      <section className="border-t bg-gradient-to-b from-muted/30 to-background">
        <div className="max-w-6xl mx-auto px-6 py-16">
          <motion.div
            className="rounded-2xl border bg-card p-8 md:p-12"
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true }}
          >
            <div className="grid md:grid-cols-2 gap-8 items-center">
              {/* Left: Info */}
              <div>
                <div className="w-14 h-14 rounded-xl bg-primary/10 flex items-center justify-center mb-6">
                  <Building2 className="w-7 h-7 text-primary" />
                </div>
                <h2 className="text-2xl md:text-3xl font-bold mb-3">
                  {t("enterprise_title")}
                </h2>
                <p className="text-4xl font-bold text-primary mb-4">
                  {t("price_custom")}
                </p>
                <p className="text-muted-foreground mb-6">
                  {t("enterprise_description")}
                </p>
                <div className="flex flex-col sm:flex-row gap-3">
                  <Button size="lg" asChild>
                    <Link href="/contact?inquiry=enterprise">
                      {t("contact_sales")}
                      <ArrowRight className="w-4 h-4 ml-2" />
                    </Link>
                  </Button>
                  <Button size="lg" variant="outline" asChild>
                    <a href="mailto:enterprise@nnh.ae">{t("schedule_demo")}</a>
                  </Button>
                </div>
              </div>

              {/* Right: Features */}
              <div className="grid grid-cols-2 gap-4">
                {[
                  { icon: Check, text: t("feature_unlimited_locations") },
                  { icon: Check, text: t("feature_everything_in_growth") },
                  { icon: Check, text: t("feature_white_label") },
                  { icon: Check, text: t("feature_dedicated_manager") },
                  { icon: Check, text: t("feature_custom_integrations") },
                  { icon: Check, text: t("feature_sla_guarantee") },
                ].map((feature, idx) => (
                  <div key={idx} className="flex items-center gap-2 text-sm">
                    <Check className="w-4 h-4 text-primary flex-shrink-0" />
                    <span>{feature.text}</span>
                  </div>
                ))}
              </div>
            </div>
          </motion.div>
        </div>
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
