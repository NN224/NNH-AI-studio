"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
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

// ============================================================================
// Stripe Price IDs - Configure in environment
// ============================================================================
const STRIPE_PRICES = {
  starter:
    process.env.NEXT_PUBLIC_STRIPE_PRICE_STARTER || "price_starter_placeholder",
  growth:
    process.env.NEXT_PUBLIC_STRIPE_PRICE_GROWTH || "price_growth_placeholder",
};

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

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function getPlans(t: any): Plan[] {
  return [
    {
      id: "free",
      name: t("plan_free"),
      description: t("plan_free_description"),
      price: 0,
      period: t("per_month"),
      features: [
        { text: t("feature_1_location"), included: true },
        { text: t("feature_manual_sync"), included: true },
        { text: t("feature_basic_reputation"), included: true },
        { text: t("feature_ai_auto_replies"), included: false },
        { text: t("feature_daily_auto_sync"), included: false },
        { text: t("feature_advanced_analytics"), included: false },
      ],
      cta: t("cta_get_started"),
      variant: "outline",
      icon: Shield,
    },
    {
      id: "starter",
      name: t("plan_starter"),
      description: t("plan_starter_description"),
      price: 19,
      period: t("per_month"),
      stripePriceId: STRIPE_PRICES.starter,
      features: [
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
      cta: t("cta_subscribe"),
      variant: "default",
      icon: Zap,
    },
    {
      id: "growth",
      name: t("plan_growth"),
      description: t("plan_growth_description"),
      price: 49,
      period: t("per_month"),
      stripePriceId: STRIPE_PRICES.growth,
      features: [
        {
          text: t("feature_up_to_3_locations"),
          included: true,
          highlight: true,
        },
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
      cta: t("cta_subscribe"),
      variant: "highlight",
      popular: true,
      icon: Sparkles,
    },
  ];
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
      ease: "easeOut",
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
  onSubscribe: (priceId: string) => void;
  isLoading: boolean;
  loadingPlanId: string | null;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  t: any;
}

function PricingCard({
  plan,
  onSubscribe,
  isLoading,
  loadingPlanId,
  t,
}: PricingCardProps) {
  const isCurrentLoading = loadingPlanId === plan.id;
  const isPopular = plan.popular;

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
            {plan.price > 0 && (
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
                {feature.included ? (
                  <Check
                    className={cn(
                      "w-4 h-4 mt-0.5 flex-shrink-0",
                      feature.highlight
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
                    feature.included
                      ? feature.highlight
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
              if (plan.stripePriceId) {
                onSubscribe(plan.id);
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
export function PricingContent() {
  const t = useTranslations("pricing_page");
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [loadingPlanId, setLoadingPlanId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const plans = getPlans(t);

  const handleSubscribe = async (planId: string) => {
    const plan = plans.find((p) => p.id === planId);
    if (!plan?.stripePriceId) return;

    setError(null);
    setLoadingPlanId(planId);

    startTransition(async () => {
      try {
        const result = await createCheckoutSession({
          priceId: plan.stripePriceId!,
        });

        if (result.success && result.data?.url) {
          router.push(result.data.url);
        } else {
          if (result.error === "Unauthorized") {
            router.push(`/login?redirect=/pricing&plan=${planId}`);
          } else {
            setError(result.error || t("something_went_wrong"));
          }
        }
      } catch {
        setError(t("something_went_wrong"));
      } finally {
        setLoadingPlanId(null);
      }
    });
  };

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
        {error && (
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

      {/* Enterprise Section */}
      <section className="border-t">
        <div className="max-w-6xl mx-auto px-6 py-16">
          <motion.div
            className="rounded-2xl border-2 border-dashed border-muted-foreground/20 p-8 md:p-12 text-center"
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true }}
          >
            <div className="w-16 h-16 rounded-2xl bg-muted flex items-center justify-center mx-auto mb-6">
              <Building2 className="w-8 h-8 text-muted-foreground" />
            </div>
            <h2 className="text-2xl md:text-3xl font-bold mb-4">
              {t("enterprise_title")}
            </h2>
            <p className="text-muted-foreground max-w-xl mx-auto mb-8">
              {t("enterprise_description")}
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Button size="lg" asChild>
                <a href="mailto:enterprise@nnh-ai.studio">
                  {t("contact_sales")}
                  <ArrowRight className="w-4 h-4 ml-2" />
                </a>
              </Button>
              <Button size="lg" variant="outline" asChild>
                <Link href="/contact?inquiry=enterprise">
                  {t("schedule_demo")}
                </Link>
              </Button>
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
