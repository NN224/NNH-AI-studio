"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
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
} from "lucide-react";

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
   * Recommended plan (defaults to "starter")
   */
  recommendedPlan?: "starter" | "pro" | "agency";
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
  recommendedPlan = "starter",
}: UpgradeModalProps): React.JSX.Element {
  const router = useRouter();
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

  const planFeatures = {
    starter: [
      "Unlimited AI Review Replies",
      "30 Posts per Month",
      "Daily Rank Tracking",
      "Email Support",
    ],
    pro: [
      "Everything in Starter",
      "Up to 3 Locations",
      "Unlimited Posts",
      "Competitor Tracking",
      "Real-time Rank Tracking",
      "Priority Support",
    ],
    agency: [
      "Everything in Pro",
      "Unlimited Locations",
      "White-label Reports",
      "Dedicated Account Manager",
      "Custom Integrations",
      "SLA Guarantee",
    ],
  };

  const planPrices = {
    starter: "$19",
    pro: "$49",
    agency: "Custom",
  };

  const planNames = {
    starter: "Starter",
    pro: "Growth",
    agency: "Agency",
  };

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

        {/* Value Proposition */}
        <div className="space-y-4">
          <div className="p-4 rounded-lg bg-brand/5 border border-brand/20">
            <div className="flex items-start gap-3">
              <Sparkles className="size-5 text-brand mt-0.5" />
              <div>
                <h4 className="font-semibold text-white mb-1">
                  Why Upgrade to {planNames[recommendedPlan]}?
                </h4>
                <p className="text-sm text-gray-400 mb-3">
                  Save hours every week with AI-powered automation
                </p>
                <ul className="space-y-2">
                  {planFeatures[recommendedPlan].map((feature, idx) => (
                    <li
                      key={idx}
                      className="flex items-center gap-2 text-sm text-gray-300"
                    >
                      <CheckCircle2 className="size-4 text-green-400 flex-shrink-0" />
                      {feature}
                    </li>
                  ))}
                </ul>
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
                Upgrade to {planNames[recommendedPlan]} - Starting at{" "}
                {planPrices[recommendedPlan]}/mo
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
