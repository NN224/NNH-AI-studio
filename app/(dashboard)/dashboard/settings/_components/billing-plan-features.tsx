"use client";

import React from "react";
import { useTranslations } from "next-intl";
import { Check } from "lucide-react";
import type {
  EffectivePlan,
  PlanFeatures,
} from "@/lib/config/subscription-plans";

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

interface BillingPlanFeaturesProps {
  planFeatures: PlanFeatures;
  effectivePlan: EffectivePlan;
}

/** The "Your plan features" grid under the plan card. */
export function BillingPlanFeatures({
  planFeatures,
  effectivePlan,
}: BillingPlanFeaturesProps): React.JSX.Element {
  const t = useTranslations("settings");
  const tPricing = useTranslations("pricing_page");

  const enabledFeatures = (
    Object.keys(planFeatures) as (keyof PlanFeatures)[]
  ).filter((feature) => planFeatures[feature]);

  return (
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
  );
}
