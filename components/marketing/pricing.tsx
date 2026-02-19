"use client";

import type React from "react";
import { motion } from "framer-motion";
import Link from "next/link";
import { Check, Sparkles, Building2, Zap, ArrowRight } from "lucide-react";
import { useTranslations } from "next-intl";
import { SUBSCRIPTION_PLANS } from "@/lib/config/subscription-plans";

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

// Plan display configuration (maps to subscription-plans.ts)
const PLAN_DISPLAY_CONFIG: Record<
  "starter" | "pro" | "agency",
  {
    icon: typeof Zap;
    highlighted: boolean;
    badge?: string;
    featureKeys: string[];
  }
> = {
  starter: {
    icon: Zap,
    highlighted: false,
    featureKeys: [
      "pricing_starter_f1", // 1 Google Business Profile
      "pricing_starter_f2", // AI Review Responses
      "pricing_starter_f3", // Basic Analytics
      "pricing_starter_f4", // Daily Rank Tracking
      "pricing_starter_f5", // Email Support
    ],
  },
  pro: {
    icon: Sparkles,
    highlighted: true,
    badge: "pricing_most_popular",
    featureKeys: [
      "pricing_pro_f1", // Up to 3 Locations
      "pricing_pro_f2", // Everything in Starter
      "pricing_pro_f3", // Competitor Tracking
      "pricing_pro_f4", // Real-time Rank Tracking
      "pricing_pro_f5", // Bulk Post Scheduling
      "pricing_pro_f6", // Priority Support
    ],
  },
  agency: {
    icon: Building2,
    highlighted: false,
    featureKeys: [
      "pricing_enterprise_f1", // Unlimited Locations
      "pricing_enterprise_f2", // Everything in Growth
      "pricing_enterprise_f3", // White-label Reports
      "pricing_enterprise_f4", // Dedicated Account Manager
      "pricing_enterprise_f5", // Custom Integrations
      "pricing_enterprise_f6", // SLA Guarantee
      "pricing_enterprise_f7", // On-boarding Training
    ],
  },
};

export function Pricing(): React.ReactElement {
  const t = useTranslations("landing");

  // Build plans from the single source of truth
  const plans = (["starter", "pro", "agency"] as const).map((planId) => {
    const planConfig = SUBSCRIPTION_PLANS[planId];
    const displayConfig = PLAN_DISPLAY_CONFIG[planId];

    // Price: convert from cents to dollars, or "Custom" for agency
    const isCustomPricing =
      planConfig.priceMonthly === 0 && planId === "agency";
    const price = isCustomPricing
      ? t("pricing_custom")
      : String(planConfig.priceMonthly / 100);

    return {
      id: planId,
      name: planConfig.name,
      description: planConfig.description,
      price,
      period: isCustomPricing ? "" : t("pricing_per_month"),
      icon: displayConfig.icon,
      features: displayConfig.featureKeys.map((key) => t(key)),
      cta: isCustomPricing ? t("pricing_contact_sales") : t("start_free_trial"),
      ctaLink: isCustomPricing
        ? "/contact?inquiry=enterprise"
        : `/signup?plan=${planId}`,
      highlighted: displayConfig.highlighted,
      badge:
        displayConfig.badge !== null &&
        displayConfig.badge !== undefined &&
        displayConfig.badge !== ""
          ? t(displayConfig.badge)
          : undefined,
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
          <span className="inline-block px-3 py-1 rounded-full bg-zinc-900 border border-zinc-800 text-[11px] font-medium text-zinc-400 uppercase tracking-wider mb-4">
            {t("pricing_badge")}
          </span>
          <h2 className="text-3xl md:text-4xl font-semibold text-white tracking-tight mb-4">
            {t("pricing_title")}{" "}
            <span className="text-zinc-500">
              {t("pricing_title_highlight")}
            </span>
          </h2>
          <p className="text-zinc-400 max-w-xl mx-auto">
            {t("pricing_description")}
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
                  : "bg-zinc-900/30 border border-zinc-800 hover:border-zinc-700"
              } transition-all duration-300`}
            >
              {/* Badge */}
              {plan.badge !== null &&
              plan.badge !== undefined &&
              plan.badge !== "" ? (
                <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                  <span className="px-3 py-1 rounded-full bg-primary text-white text-[10px] font-bold uppercase tracking-wider">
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
                  {plan.price !== null &&
                  plan.price !== undefined &&
                  plan.price === t("pricing_custom")
                    ? ""
                    : "$"}
                  {plan.price}
                </span>
                <span className="text-zinc-500 text-sm">{plan.period}</span>
              </div>

              {/* Features */}
              <ul className="space-y-3 mb-8 flex-grow">
                {plan.features.map((feature) => (
                  <li
                    key={feature}
                    className="flex items-start gap-3 text-sm text-zinc-300"
                  >
                    <Check
                      className={`w-4 h-4 mt-0.5 shrink-0 ${
                        plan.highlighted ? "text-primary" : "text-zinc-600"
                      }`}
                    />
                    {feature}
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
            <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
          </Link>
        </motion.div>
      </div>
    </section>
  );
}
