"use client";

import type React from "react";
import { motion } from "framer-motion";
import { LocalizedLink as Link } from "@/components/i18n/localized-link";
import { Check, Sparkles, Building2, Zap, ArrowRight } from "lucide-react";
import { useTranslations } from "next-intl";
import { PRO_PRICING } from "@/lib/config/subscription-plans";

const fadeInUp = {
  hidden: { opacity: 0, y: 30 },
  visible: { opacity: 1, y: 0 },
};

const staggerContainer = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.1,
      delayChildren: 0.2,
    },
  },
};

type LandingPlanId = "free" | "pro" | "agency";

// Plan display configuration (prices come from subscription-plans.ts)
const PLAN_DISPLAY_CONFIG: Record<
  LandingPlanId,
  {
    icon: typeof Zap;
    highlighted: boolean;
    featureKeys: string[];
  }
> = {
  free: {
    icon: Zap,
    highlighted: false,
    featureKeys: [
      "feature_1_location",
      "feature_review_analysis",
      "feature_ai_drafts_limited",
      "feature_assistant_limited",
      "feature_posts_limited",
      "feature_daily_sync",
    ],
  },
  pro: {
    icon: Sparkles,
    highlighted: true,
    featureKeys: [
      "feature_unlimited_ai",
      "feature_auto_reply",
      "feature_daily_brief",
      "feature_ai_posts",
      "feature_hourly_sync",
      "feature_team_3",
      "feature_priority_support",
    ],
  },
  agency: {
    icon: Building2,
    highlighted: false,
    featureKeys: [
      "feature_unlimited_locations",
      "feature_everything_in_pro",
      "feature_white_label",
      "feature_api_access",
      "feature_dedicated_manager",
    ],
  },
};

const PLAN_DESCRIPTION_KEYS: Record<LandingPlanId, string> = {
  free: "free_desc",
  pro: "pro_desc",
  agency: "agency_desc",
};

const COMING_SOON_FEATURE_KEYS = new Set([
  "feature_team_3",
  "feature_white_label",
  "feature_api_access",
]);

function formatUsd(cents: number): string {
  return `$${(cents / 100).toLocaleString("en-US")}`;
}

export function Pricing(): React.ReactElement {
  const t = useTranslations("landing");
  const tPage = useTranslations("pricing_page");
  const tPlan = useTranslations("plan");

  const plans = (["free", "pro", "agency"] as const).map((planId) => {
    const displayConfig = PLAN_DISPLAY_CONFIG[planId];
    const isAgency = planId === "agency";
    const isPro = planId === "pro";

    const price = isAgency
      ? t("pricing_custom")
      : planId === "free"
        ? tPage("price_free")
        : formatUsd(PRO_PRICING.firstLocationMonthly);

    return {
      id: planId,
      name: tPlan(planId),
      description: tPage(PLAN_DESCRIPTION_KEYS[planId]),
      price,
      period: isPro ? t("pricing_per_month") : "",
      priceNote: isPro
        ? `${tPage("first_location_price")} · +${formatUsd(PRO_PRICING.additionalLocationMonthly)}${t("pricing_per_month")} ${tPage("additional_location_price")}`
        : "",
      icon: displayConfig.icon,
      features: displayConfig.featureKeys.map((key) => ({
        key,
        text: tPage(key),
        comingSoon: COMING_SOON_FEATURE_KEYS.has(key),
      })),
      cta: isAgency
        ? t("pricing_contact_sales")
        : isPro
          ? tPage("cta_subscribe")
          : tPage("cta_get_started"),
      ctaLink: isAgency
        ? "/contact?inquiry=enterprise"
        : isPro
          ? "/signup?plan=pro"
          : "/signup",
      highlighted: displayConfig.highlighted,
      // No "most popular" badge: we have no numbers to back the claim.
      badge: undefined,
    };
  });

  return (
    <section id="pricing" className="relative z-10 py-24">
      <div className="max-w-6xl mx-auto px-6">
        {/* Section Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="text-center mb-16"
        >
          <span className="inline-block px-3 py-1 rounded-full bg-zinc-900 border border-border text-[11px] font-medium text-zinc-400 uppercase tracking-wider mb-4">
            {t("pricing_badge")}
          </span>
          <h2 className="text-3xl md:text-4xl font-semibold text-white tracking-tight mb-4">
            {t("pricing_title")}{" "}
            <span className="text-zinc-500">
              {t("pricing_title_highlight")}
            </span>
          </h2>
          <p className="text-zinc-400 max-w-xl mx-auto">
            {tPage("pricing_description")}
          </p>
        </motion.div>

        {/* Pricing Cards */}
        <motion.div
          variants={staggerContainer}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true }}
          className="grid grid-cols-1 md:grid-cols-3 gap-6 lg:gap-8"
        >
          {plans.map((plan) => (
            <motion.div
              key={plan.id}
              variants={fadeInUp}
              className={`relative rounded-2xl p-6 lg:p-8 flex flex-col ${
                plan.highlighted
                  ? "bg-gradient-to-b from-primary/10 to-zinc-900/50 border-2 border-primary/30 shadow-[0_0_40px_rgba(255,107,0,0.15)]"
                  : "bg-zinc-900/30 border border-border hover:border-zinc-700"
              } transition-all duration-300`}
            >
              {/* Badge */}
              {plan.badge !== null &&
              plan.badge !== undefined &&
              plan.badge !== "" ? (
                <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                  <span className="px-3 py-1 rounded-full bg-primary text-primary-foreground text-[10px] font-bold uppercase tracking-wider">
                    {plan.badge}
                  </span>
                </div>
              ) : null}

              {/* Icon */}
              <div
                className={`w-12 h-12 rounded-xl flex items-center justify-center mb-5 ${
                  plan.highlighted
                    ? "bg-primary/20 text-primary"
                    : "bg-zinc-800 text-zinc-400"
                }`}
              >
                <plan.icon className="w-6 h-6" />
              </div>

              {/* Plan Name & Description */}
              <h3 className="text-xl font-semibold text-white mb-1">
                {plan.name}
              </h3>
              <p className="text-sm text-zinc-500 mb-6">{plan.description}</p>

              {/* Price */}
              <div className="mb-6">
                <span className="text-4xl font-bold text-white">
                  {plan.price}
                </span>
                <span className="text-zinc-500 text-sm">{plan.period}</span>
                {plan.priceNote !== "" ? (
                  <p className="text-xs text-zinc-500 mt-2">{plan.priceNote}</p>
                ) : null}
              </div>

              {/* Features */}
              <ul className="space-y-3 mb-8 flex-grow">
                {plan.features.map((feature) => (
                  <li
                    key={feature.key}
                    className="flex items-start gap-3 text-sm text-zinc-300"
                  >
                    <Check
                      className={`w-4 h-4 mt-0.5 shrink-0 ${
                        plan.highlighted ? "text-primary" : "text-zinc-600"
                      }`}
                    />
                    <span className="flex-1 flex items-center justify-between gap-2">
                      <span>{feature.text}</span>
                      {feature.comingSoon && (
                        <span className="text-[10px] font-medium px-1.5 py-0.5 rounded-full bg-zinc-800 text-zinc-400 border border-zinc-700/50 shrink-0">
                          {tPage("coming_soon")}
                        </span>
                      )}
                    </span>
                  </li>
                ))}
              </ul>

              {/* CTA Button */}
              <Link
                href={plan.ctaLink}
                className={`w-full py-3 rounded-full text-sm font-medium transition-all text-center ${
                  plan.highlighted
                    ? "bg-primary hover:bg-primary/90 text-white shadow-[0_0_20px_rgba(255,107,0,0.3)]"
                    : "bg-zinc-800 hover:bg-zinc-700 text-zinc-300 border border-zinc-700"
                }`}
              >
                {plan.cta}
              </Link>
            </motion.div>
          ))}
        </motion.div>

        {/* Bottom Note */}
        <motion.div
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6, delay: 0.4 }}
          className="text-center mt-12 space-y-4"
        >
          <p className="text-xs text-zinc-600">{t("pricing_note")}</p>
          <Link
            href="/pricing"
            className="inline-flex items-center gap-2 text-sm text-zinc-400 hover:text-primary transition-colors group"
          >
            {t("pricing_compare_plans")}
            <ArrowRight className="w-4 h-4 rtl:rotate-180 group-hover:translate-x-0.5 rtl:group-hover:-translate-x-0.5 transition-transform" />
          </Link>
        </motion.div>
      </div>
    </section>
  );
}
