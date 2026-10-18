"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import {
  Sparkles,
  Zap,
  TrendingUp,
  Lock,
  ArrowRight,
  CheckCircle2,
  Building2,
} from "lucide-react";
import {
  PRO_PRICING,
  SUBSCRIPTION_PLANS,
  calculateProPrice,
  type PlanFeatures,
  type PlanId,
} from "@/lib/config/subscription-plans";

// Keys in the `pricing_page` namespace for Pro feature bullets
const PRO_FEATURE_LABEL_KEYS: Partial<Record<keyof PlanFeatures, string>> = {
  ai: "feature_unlimited_ai",
  autoReply: "feature_auto_reply",
  dailyBrief: "feature_daily_brief",
  aiPosts: "feature_ai_posts",
  semanticSearch: "feature_semantic_search",
  descriptionOptimizer: "feature_description_optimizer",
  autoSync: "feature_hourly_sync",
  prioritySupport: "feature_priority_support",
};

const formatUsd = (cents: number): string => {
  const dollars = cents / 100;
  return `$${Number.isInteger(dollars) ? dollars : dollars.toFixed(2)}`;
};

interface UpgradeModalProps {
  /**
   * Whether the modal is open
   */
  open: boolean;

  /**
   * Callback when the modal is closed
   */
  onClose: () => void;

  /**
   * Feature name that triggered the upgrade prompt
   */
  featureName: string;

  /**
   * Description of the feature
   */
  featureDescription?: string;

  /**
   * Preview content to show (e.g., blurred post image)
   */
  previewContent?: React.ReactNode;

  /**
   * @deprecated The modal always offers Pro and Agency; legacy values are accepted for existing callers.
   */
  recommendedPlan?: PlanId;
}

/**
 * Upgrade Modal - Creates FOMO and drives conversions
 *
 * Shows users what they're missing and encourages them to upgrade.
 * Features:
 * - Preview of locked content (blurred)
 * - Clear value proposition
 * - Direct CTA to pricing page
 *
 * @example
 * ```tsx
 * <UpgradeModal
 *   open={showUpgrade}
 *   onClose={() => setShowUpgrade(false)}
 *   featureName="AI Post Generation"
 *   featureDescription="Generate engaging posts with AI"
 *   previewContent={<BlurredPostPreview />}
 * />
 * ```
 */
export function UpgradeModal({
  open,
  onClose,
  featureName,
  featureDescription,
  previewContent,
}: UpgradeModalProps): React.JSX.Element {
  const router = useRouter();
  const tPlan = useTranslations("plan");
  const tPricing = useTranslations("pricing_page");
  const [isRedirecting, setIsRedirecting] = useState(false);

  // Reset redirecting state when modal closes
  const handleClose = (): void => {
    setIsRedirecting(false);
    onClose();
  };

  const handleUpgrade = (): void => {
    setIsRedirecting(true);
    router.push(`/pricing?feature=${encodeURIComponent(featureName)}`);
  };

  const proFeatures = (
    Object.keys(SUBSCRIPTION_PLANS.pro.features) as (keyof PlanFeatures)[]
  ).filter((feature) => SUBSCRIPTION_PLANS.pro.features[feature]);
  const proFirstLocationPrice = formatUsd(calculateProPrice(1, "month"));
  const proAdditionalLocationPrice = formatUsd(
    PRO_PRICING.additionalLocationMonthly,
  );

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-[600px] bg-gradient-to-br from-zinc-900 to-black border-brand/30">
        <DialogHeader>
          <div className="flex items-center gap-3 mb-2">
            <div className="size-12 rounded-xl bg-gradient-to-br from-brand to-orange-600 flex items-center justify-center">
              <Lock className="size-6 text-white" />
            </div>
            <div>
              <DialogTitle className="text-2xl">
                Unlock {featureName}
              </DialogTitle>
              <DialogDescription className="text-gray-400">
                {featureDescription ??
                  "This feature is available on paid plans"}
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        {/* Preview Content (Blurred or Locked) */}
        {previewContent !== undefined && previewContent !== null && (
          <div className="relative my-4">
            <div className="blur-sm pointer-events-none opacity-60">
              {previewContent}
            </div>
            <div className="absolute inset-0 flex items-center justify-center bg-black/40 backdrop-blur-sm">
              <div className="text-center">
                <Lock className="size-8 text-brand mx-auto mb-2" />
                <p className="text-sm font-semibold text-white">
                  Upgrade to unlock
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Plan Options */}
        <div className="space-y-4">
          <div className="p-4 rounded-lg bg-brand/5 border border-brand/20">
            <div className="flex items-start gap-3">
              <Sparkles className="size-5 text-brand mt-0.5" />
              <div className="flex-1">
                <div className="flex items-baseline justify-between gap-2 mb-1">
                  <h4 className="font-semibold text-white">{tPlan("pro")}</h4>
                  <span className="text-white font-semibold">
                    {proFirstLocationPrice}
                    <span className="text-sm text-gray-400 font-normal">
                      {tPricing("per_month")}
                    </span>
                  </span>
                </div>
                <p className="text-xs text-gray-400">
                  {tPlan("first_location")}: {proFirstLocationPrice}
                  {tPricing("per_month")} · {tPlan("additional_location")}: +
                  {proAdditionalLocationPrice}
                  {tPricing("per_month")}
                </p>
                <ul className="space-y-2 mt-3">
                  {proFeatures.map((feature) => {
                    const labelKey = PRO_FEATURE_LABEL_KEYS[feature];
                    if (labelKey === undefined) return null;
                    return (
                      <li
                        key={feature}
                        className="flex items-center gap-2 text-sm text-gray-300"
                      >
                        <CheckCircle2 className="size-4 text-green-400 flex-shrink-0" />
                        {tPricing(labelKey)}
                      </li>
                    );
                  })}
                </ul>
              </div>
            </div>
          </div>

          <div className="p-4 rounded-lg bg-white/5 border border-white/10">
            <div className="flex items-start gap-3">
              <Building2 className="size-5 text-purple-400 mt-0.5" />
              <div className="flex-1">
                <div className="flex items-baseline justify-between gap-2 mb-1">
                  <h4 className="font-semibold text-white">
                    {tPlan("agency")}
                  </h4>
                  <span className="text-white font-semibold">
                    {tPricing("price_custom")}
                  </span>
                </div>
                <p className="text-xs text-gray-400">
                  {tPricing("agency_desc")}
                </p>
                <Link
                  href="/contact"
                  onClick={handleClose}
                  className="inline-flex items-center gap-1 text-sm font-medium text-purple-400 mt-2 hover:underline"
                >
                  {tPricing("contact_sales")}
                  <ArrowRight className="size-4" />
                </Link>
              </div>
            </div>
          </div>

          {/* Social Proof */}
          <div className="flex items-center gap-2 text-sm text-gray-400">
            <TrendingUp className="size-4 text-green-400" />
            <span>
              Join <span className="font-semibold text-white">1,000+</span>{" "}
              businesses growing with NNH AI Studio
            </span>
          </div>
        </div>

        {/* CTA Buttons */}
        <div className="flex flex-col gap-3 mt-6">
          <Button
            onClick={() => void handleUpgrade()}
            disabled={isRedirecting}
            className="w-full bg-gradient-to-r from-brand to-orange-600 hover:from-brand/90 hover:to-orange-600/90 text-white font-semibold py-6"
            size="lg"
          >
            {isRedirecting ? (
              <>
                <Zap className="size-5 mr-2 animate-pulse" />
                Redirecting...
              </>
            ) : (
              <>
                <Sparkles className="size-5 mr-2" />
                {tPlan("upgrade_cta")} - {proFirstLocationPrice}
                {tPricing("per_month")}
                <ArrowRight className="size-5 ml-2" />
              </>
            )}
          </Button>

          <Button
            variant="ghost"
            onClick={() => void handleClose()}
            className="text-gray-400 hover:text-white"
          >
            Maybe Later
          </Button>
        </div>

        {/* Trust Badge */}
        <div className="flex items-center justify-center gap-2 text-xs text-gray-500 mt-2">
          <CheckCircle2 className="size-3" />
          <span>14-day money-back guarantee • Cancel anytime</span>
        </div>
      </DialogContent>
    </Dialog>
  );
}
