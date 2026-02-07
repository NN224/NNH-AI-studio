"use client";

/**
 * Quick Actions Component
 *
 * Provides fast access to common actions from the overview page.
 * - Create new post
 * - View latest reviews
 * - Weekly report
 */

import { motion } from "framer-motion";
import { PenSquare, Star, BarChart3 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useTranslations } from "next-intl";
import Link from "next/link";

// ============================================================================
// Types
// ============================================================================

interface QuickActionsProps {
  locationId: string;
  pendingReviewsCount?: number;
  className?: string;
}

interface ActionItem {
  key: string;
  icon: React.ElementType;
  href: string;
  color: string;
  bgColor: string;
  badge?: number;
}

// ============================================================================
// Component
// ============================================================================

export function QuickActions({
  locationId,
  pendingReviewsCount = 0,
  className,
}: QuickActionsProps): React.JSX.Element {
  const t = useTranslations("quick_actions");

  const actions: ActionItem[] = [
    {
      key: "create_post",
      icon: PenSquare,
      href: `/dashboard/locations/${locationId}/posts?action=create`,
      color: "text-violet-400",
      bgColor: "bg-violet-500/10 hover:bg-violet-500/20",
    },
    {
      key: "view_reviews",
      icon: Star,
      href: `/dashboard/locations/${locationId}/reviews`,
      color: "text-amber-400",
      bgColor: "bg-amber-500/10 hover:bg-amber-500/20",
      badge: pendingReviewsCount > 0 ? pendingReviewsCount : undefined,
    },
    {
      key: "weekly_report",
      icon: BarChart3,
      href: `/dashboard/locations/${locationId}/insights`,
      color: "text-emerald-400",
      bgColor: "bg-emerald-500/10 hover:bg-emerald-500/20",
    },
  ];

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, delay: 0.1 }}
      className={className}
    >
      <motion.div
        whileHover={{ y: -2 }}
        className="border border-white/5 bg-zinc-950/40 backdrop-blur-xl rounded-2xl shadow-xl overflow-hidden relative group"
      >
        <div className="absolute inset-0 bg-gradient-to-br from-brand/5 to-orange-500/5 pointer-events-none group-hover:from-brand/10 transition-colors duration-500" />
        <div className="p-3 relative z-10">
          <div className="flex items-center gap-2">
            {actions.map((action, idx) => {
              const badgeValue = action.badge;
              const hasBadge = badgeValue !== undefined && badgeValue !== null;

              return (
                <motion.div
                  key={action.key}
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: idx * 0.1 }}
                  className="flex-1"
                >
                  <Button
                    variant="ghost"
                    asChild
                    className={cn(
                      "w-full h-auto py-3 px-4 flex flex-col items-center gap-2 rounded-xl transition-all duration-300",
                      action.bgColor,
                      "border border-white/5 hover:border-brand/30 hover:shadow-[0_0_15px_rgba(249,115,22,0.1)]",
                      "focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-background",
                    )}
                  >
                    <Link href={action.href}>
                      <div className="relative">
                        <action.icon className={cn("size-5", action.color)} />
                        {hasBadge && (
                          <span className="absolute -top-1.5 -right-1.5 size-4 bg-red-500 rounded-full text-[10px] font-bold text-white flex items-center justify-center">
                            {badgeValue > 9 ? t("badge_overflow") : badgeValue}
                          </span>
                        )}
                      </div>
                      <span className="text-xs font-medium text-zinc-300">
                        {t(action.key)}
                      </span>
                    </Link>
                  </Button>
                </motion.div>
              );
            })}
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}
