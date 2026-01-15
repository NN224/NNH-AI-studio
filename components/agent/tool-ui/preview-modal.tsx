"use client";

import { ReactNode, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Lock, Sparkles, ArrowRight, CheckCircle2 } from "lucide-react";
import { cn } from "@/lib/utils";

// ============================================================================
// Types
// ============================================================================

interface PreviewModalProps {
  /**
   * Whether modal is open
   */
  open: boolean;

  /**
   * Callback when modal closes
   */
  onClose: () => void;

  /**
   * Type of preview
   */
  type: "profile" | "post" | "reply" | "custom";

  /**
   * Content before change
   */
  before: ReactNode;

  /**
   * Content after change (what AI will do)
   */
  after: ReactNode;

  /**
   * Feature name
   */
  featureName: string;

  /**
   * Feature description
   */
  featureDescription?: string;

  /**
   * User has access (paid plan)
   */
  hasAccess: boolean;

  /**
   * Callback when confirmed (for paid users)
   */
  onConfirm?: () => void | Promise<void>;

  /**
   * Recommended plan for upgrade
   */
  recommendedPlan?: "starter" | "pro" | "agency";

  /**
   * Loading state during confirm
   */
  isConfirming?: boolean;
}

// ============================================================================
// Preview Type Labels
// ============================================================================

const typeLabels = {
  profile: {
    title: "Profile Update Preview",
    before: "Current Profile",
    after: "Updated Profile",
    description: "This is how your profile will look after the AI update",
  },
  post: {
    title: "Post Preview",
    before: "Current Post",
    after: "AI-Generated Post",
    description: "This is the post that will be published to Google Business",
  },
  reply: {
    title: "Reply Preview",
    before: "Review",
    after: "AI Reply",
    description: "This reply will be posted to the review",
  },
  custom: {
    title: "Change Preview",
    before: "Before",
    after: "After",
    description: "Preview of the changes",
  },
};

// ============================================================================
// Component
// ============================================================================

/**
 * PreviewModal - Before/After Comparison with Upgrade Gate
 *
 * Shows users exactly what the AI will do before asking for payment.
 * Creates "Desire" in AIDA model before asking for "Action".
 *
 * Features:
 * - Side-by-side comparison
 * - Clear visual distinction (current vs new)
 * - Upgrade gate for free users
 * - Direct execution for paid users
 *
 * @example
 * ```tsx
 * <PreviewModal
 *   open={showPreview}
 *   onClose={() => setShowPreview(false)}
 *   type="post"
 *   before={<CurrentPost />}
 *   after={<AIGeneratedPost />}
 *   featureName="AI Post Publishing"
 *   hasAccess={canUseAI}
 *   onConfirm={handlePublish}
 * />
 * ```
 */
export function PreviewModal({
  open,
  onClose,
  type,
  before,
  after,
  featureName,
  featureDescription,
  hasAccess,
  onConfirm,
  recommendedPlan = "starter",
  isConfirming = false,
}: PreviewModalProps) {
  const router = useRouter();
  const [isRedirecting, setIsRedirecting] = useState(false);

  const labels = typeLabels[type];

  // Handle confirm/upgrade
  const handleAction = async () => {
    if (hasAccess) {
      // Paid user - execute action
      if (onConfirm) {
        await onConfirm();
      }
      onClose();
    } else {
      // Free user - redirect to pricing
      setIsRedirecting(true);
      router.push(`/pricing?feature=${encodeURIComponent(featureName)}`);
    }
  };

  const planPrices = {
    starter: "$19",
    pro: "$49",
    agency: "$149",
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-xl">
            {hasAccess ? (
              <CheckCircle2 className="size-5 text-green-400" />
            ) : (
              <Lock className="size-5 text-[#FF8C00]" />
            )}
            {labels.title}
          </DialogTitle>
          <DialogDescription>
            {featureDescription || labels.description}
          </DialogDescription>
        </DialogHeader>

        {/* Before/After Comparison */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 my-6">
          {/* Before */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium text-zinc-400 uppercase tracking-wide">
                {labels.before}
              </p>
              <Badge variant="outline" className="text-xs border-zinc-700">
                Current
              </Badge>
            </div>
            <div className="border border-zinc-800 rounded-lg p-4 bg-zinc-900/50 opacity-70">
              {before}
            </div>
          </div>

          {/* Arrow */}
          <div className="hidden md:flex items-center justify-center absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-10">
            <div className="size-10 rounded-full bg-[#FF8C00] flex items-center justify-center shadow-lg">
              <ArrowRight className="size-5 text-white" />
            </div>
          </div>

          {/* After */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium text-zinc-400 uppercase tracking-wide">
                {labels.after}
              </p>
              <Badge className="text-xs bg-gradient-to-r from-[#FF8C00] to-orange-600 border-0">
                <Sparkles className="size-3 mr-1" />
                AI Generated
              </Badge>
            </div>
            <div className="border border-green-500/30 rounded-lg p-4 bg-gradient-to-br from-green-500/5 to-green-600/5 ring-1 ring-green-500/20">
              {after}
            </div>
          </div>
        </div>

        {/* Free User - Upgrade Prompt */}
        {!hasAccess && (
          <div className="p-4 rounded-lg bg-gradient-to-br from-[#FF8C00]/10 to-orange-600/5 border border-[#FF8C00]/20">
            <div className="flex items-start gap-3">
              <div className="size-10 rounded-lg bg-[#FF8C00]/20 flex items-center justify-center flex-shrink-0">
                <Lock className="size-5 text-[#FF8C00]" />
              </div>
              <div className="flex-1">
                <h4 className="text-sm font-semibold text-white mb-1">
                  Unlock {featureName}
                </h4>
                <p className="text-xs text-zinc-400 mb-3">
                  Upgrade to{" "}
                  {recommendedPlan.charAt(0).toUpperCase() +
                    recommendedPlan.slice(1)}{" "}
                  plan to apply this change automatically
                </p>
                <div className="flex items-center gap-2 text-xs text-zinc-500">
                  <CheckCircle2 className="size-3 text-green-400" />
                  <span>Unlimited AI actions</span>
                  <CheckCircle2 className="size-3 text-green-400" />
                  <span>Auto-publish</span>
                  <CheckCircle2 className="size-3 text-green-400" />
                  <span>Priority support</span>
                </div>
              </div>
            </div>
          </div>
        )}

        <DialogFooter>
          {/* Cancel */}
          <Button
            variant="outline"
            onClick={onClose}
            disabled={isConfirming || isRedirecting}
          >
            {hasAccess ? "Cancel" : "Maybe Later"}
          </Button>

          {/* Confirm / Upgrade */}
          <Button
            onClick={handleAction}
            disabled={isConfirming || isRedirecting}
            className={cn(
              "min-w-[200px]",
              !hasAccess && "bg-gradient-to-r from-[#FF8C00] to-orange-600",
              hasAccess && "bg-[#FF8C00] hover:bg-[#FF8C00]/90",
            )}
          >
            {isConfirming || isRedirecting ? (
              <>
                <div className="size-4 mr-2 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                {isConfirming ? "Applying..." : "Redirecting..."}
              </>
            ) : hasAccess ? (
              <>
                <CheckCircle2 className="size-4 mr-2" />
                Confirm & Apply
              </>
            ) : (
              <>
                <Lock className="size-4 mr-2" />
                Upgrade to{" "}
                {recommendedPlan.charAt(0).toUpperCase() +
                  recommendedPlan.slice(1)}{" "}
                - {planPrices[recommendedPlan]}/mo
                <Sparkles className="size-4 ml-2" />
              </>
            )}
          </Button>
        </DialogFooter>

        {/* Trust Badge */}
        {!hasAccess && (
          <div className="text-center pt-4 border-t border-zinc-800">
            <p className="text-xs text-zinc-500">
              ✓ 14-day money-back guarantee · ✓ Cancel anytime · ✓ 1,000+
              businesses trust us
            </p>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
