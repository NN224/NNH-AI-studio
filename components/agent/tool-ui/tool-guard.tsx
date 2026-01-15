"use client";

import { ReactNode, useState } from "react";
import { Lock, Sparkles, Copy, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { UpgradeModal } from "@/components/shared/upgrade-modal";
import { toast } from "sonner";

// ============================================================================
// Types
// ============================================================================

interface ToolGuardProps {
  /**
   * Whether the user has access (isPro)
   */
  hasAccess: boolean;

  /**
   * Content preview (shown to all users)
   */
  children: ReactNode;

  /**
   * Action button (e.g., "Approve & Post")
   * Only enabled for pro users
   */
  actionButton?: {
    label: string;
    onClick: () => void | Promise<void>;
    icon?: ReactNode;
    variant?: "default" | "outline" | "destructive";
    isLoading?: boolean;
  };

  /**
   * Feature name for upgrade modal
   */
  featureName: string;

  /**
   * Feature description
   */
  featureDescription?: string;

  /**
   * Recommended plan
   */
  recommendedPlan?: "starter" | "pro" | "agency";

  /**
   * Blur content for free users (e.g., for posts)
   */
  blurContent?: boolean;

  /**
   * Allow copying content (builds trust)
   */
  allowCopy?: boolean;

  /**
   * Copy content text
   */
  copyContent?: string;

  /**
   * Custom locked message
   */
  lockedMessage?: string;

  /**
   * Additional actions (always visible)
   */
  additionalActions?: ReactNode;

  /**
   * Container className
   */
  className?: string;
}

// ============================================================================
// Component
// ============================================================================

/**
 * ToolGuard - Universal Freemium Wrapper
 *
 * Wraps any paid feature with proper freemium gates.
 * Shows content preview but locks execution for free users.
 *
 * Features:
 * - Visual teasing (blur/overlay for free users)
 * - Copy functionality (builds trust)
 * - Clear upgrade path
 * - Flexible action buttons
 *
 * @example
 * ```tsx
 * <ToolGuard
 *   hasAccess={canUseAI}
 *   featureName="AI Reply Auto-Post"
 *   blurContent={false}
 *   allowCopy={true}
 *   copyContent={draftReply}
 *   actionButton={{
 *     label: "Approve & Post",
 *     onClick: handleApprove,
 *     icon: <CheckCircle2 className="size-4" />,
 *   }}
 * >
 *   <div>{draftReply}</div>
 * </ToolGuard>
 * ```
 */
export function ToolGuard({
  hasAccess,
  children,
  actionButton,
  featureName,
  featureDescription,
  recommendedPlan = "starter",
  blurContent = false,
  allowCopy = false,
  copyContent,
  lockedMessage,
  additionalActions,
  className,
}: ToolGuardProps) {
  const [showUpgradeModal, setShowUpgradeModal] = useState(false);

  // Handle locked action click
  const handleLockedAction = () => {
    setShowUpgradeModal(true);
  };

  // Handle copy
  const handleCopy = async () => {
    if (!copyContent) return;

    try {
      await navigator.clipboard.writeText(copyContent);
      toast.success("Copied to clipboard!", {
        description: hasAccess
          ? undefined
          : "Upgrade to Starter to post automatically",
        icon: <Copy className="size-4" />,
      });
    } catch {
      toast.error("Failed to copy");
    }
  };

  return (
    <>
      <div className={cn("relative", className)}>
        {/* Content Container */}
        <div
          className={cn(
            "relative",
            !hasAccess &&
              blurContent &&
              "blur-sm select-none pointer-events-none",
          )}
        >
          {children}
        </div>

        {/* Blur Overlay (for locked content) */}
        {!hasAccess && blurContent && (
          <div className="absolute inset-0 backdrop-blur-[2px] bg-zinc-950/30 rounded-lg flex items-center justify-center">
            <div className="text-center p-4">
              <Lock className="size-8 text-[#FF8C00] mx-auto mb-2" />
              <p className="text-sm font-medium text-white mb-1">
                {lockedMessage || "Upgrade to unlock"}
              </p>
              <Badge
                variant="outline"
                className="text-xs border-[#FF8C00]/30 text-[#FF8C00]"
              >
                <Sparkles className="size-3 mr-1" />
                Pro Feature
              </Badge>
            </div>
          </div>
        )}

        {/* Actions Container */}
        <div className="flex items-center gap-2 mt-3">
          {/* Copy Button (always visible if enabled) */}
          {allowCopy && copyContent && (
            <Button
              variant="outline"
              size="sm"
              onClick={handleCopy}
              className="flex-1 border-zinc-700 hover:border-zinc-600"
            >
              <Copy className="size-4 mr-2" />
              Copy
            </Button>
          )}

          {/* Additional Actions */}
          {additionalActions}

          {/* Main Action Button */}
          {actionButton && (
            <Button
              variant={actionButton.variant || "default"}
              size="sm"
              onClick={hasAccess ? actionButton.onClick : handleLockedAction}
              disabled={actionButton.isLoading}
              className={cn(
                "flex-1",
                !hasAccess &&
                  "bg-gradient-to-r from-[#FF8C00] to-orange-600 relative",
                hasAccess && "bg-[#FF8C00] hover:bg-[#FF8C00]/90",
              )}
            >
              {/* Icon */}
              {!hasAccess ? (
                <Lock className="size-4 mr-2" />
              ) : actionButton.isLoading ? (
                <div className="size-4 mr-2 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                actionButton.icon && (
                  <span className="mr-2">{actionButton.icon}</span>
                )
              )}

              {/* Label */}
              {actionButton.label}

              {/* Sparkle hint for free users */}
              {!hasAccess && (
                <Sparkles className="size-3 ml-2 text-yellow-400" />
              )}
            </Button>
          )}
        </div>

        {/* Locked Badge (for free users) */}
        {!hasAccess && !blurContent && (
          <div className="mt-3 p-3 rounded-lg bg-gradient-to-br from-[#FF8C00]/10 to-orange-600/5 border border-[#FF8C00]/20">
            <div className="flex items-start gap-2 text-sm">
              <Lock className="size-4 text-[#FF8C00] mt-0.5 flex-shrink-0" />
              <div className="flex-1">
                <p className="font-medium text-white mb-1">
                  {lockedMessage || `Upgrade to unlock ${featureName}`}
                </p>
                <p className="text-xs text-zinc-400">
                  {featureDescription ||
                    "Automate this action with a paid plan"}
                </p>
              </div>
              <Button
                size="sm"
                onClick={() => setShowUpgradeModal(true)}
                className="bg-gradient-to-r from-[#FF8C00] to-orange-600 h-8"
              >
                <Sparkles className="size-3 mr-1.5" />
                Upgrade
              </Button>
            </div>
          </div>
        )}
      </div>

      {/* Upgrade Modal */}
      <UpgradeModal
        open={showUpgradeModal}
        onClose={() => setShowUpgradeModal(false)}
        featureName={featureName}
        featureDescription={featureDescription}
        recommendedPlan={recommendedPlan}
        previewContent={
          blurContent ? (
            <div className="blur-sm select-none p-4 bg-zinc-900/50 rounded-lg">
              {children}
            </div>
          ) : undefined
        }
      />
    </>
  );
}
