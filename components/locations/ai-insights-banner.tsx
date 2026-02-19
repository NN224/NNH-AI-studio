"use client";

import type React from "react";
import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Sparkles, MessageSquare, Clock, Newspaper, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";
import Link from "next/link";

interface InsightAction {
  id: string;
  label: string;
  icon: "reviews" | "hours" | "post";
  color: "amber" | "blue" | "emerald";
  href: string;
}

interface AIInsightsBannerProps {
  locationId?: string;
  pendingReviews?: number;
  lastPostDays?: number;
  hoursNeedUpdate?: boolean;
  className?: string;
}

export function AIInsightsBanner({
  locationId,
  pendingReviews = 0,
  lastPostDays = 0,
  hoursNeedUpdate = false,
  className,
}: AIInsightsBannerProps): React.JSX.Element | null {
  const t = useTranslations("aiInsights");
  const [dismissed, setDismissed] = useState(false);

  // Build actions based on data
  const actions: InsightAction[] = [];

  if (pendingReviews > 0) {
    actions.push({
      id: "reviews",
      label: t("reviews_need_reply", { count: pendingReviews }),
      icon: "reviews",
      color: "amber",
      href:
        locationId !== null && locationId !== undefined && locationId !== ""
          ? `/dashboard/locations/${locationId}/reviews`
          : "#",
    });
  }

  if (hoursNeedUpdate) {
    actions.push({
      id: "hours",
      label: t("update_hours"),
      icon: "hours",
      color: "blue",
      href:
        locationId !== null && locationId !== undefined && locationId !== ""
          ? `/dashboard/locations/${locationId}/hours`
          : "#",
    });
  }

  if (lastPostDays > 5) {
    actions.push({
      id: "post",
      label: t("post_weekend_offer"),
      icon: "post",
      color: "emerald",
      href:
        locationId !== null && locationId !== undefined && locationId !== ""
          ? `/dashboard/locations/${locationId}/posts`
          : "#",
    });
  }

  // Don't render if dismissed or no actions
  if (dismissed || actions.length === 0) return null;

  const getIcon = (icon: InsightAction["icon"]): React.JSX.Element => {
    switch (icon) {
      case "reviews":
        return <MessageSquare className="w-3.5 h-3.5" />;
      case "hours":
        return <Clock className="w-3.5 h-3.5" />;
      case "post":
        return <Newspaper className="w-3.5 h-3.5" />;
    }
  };

  const getColorClasses = (color: InsightAction["color"]): string => {
    switch (color) {
      case "amber":
        return "bg-amber-500/20 hover:bg-amber-500/30 border-amber-500/30 text-amber-400";
      case "blue":
        return "bg-blue-500/20 hover:bg-blue-500/30 border-blue-500/30 text-blue-400";
      case "emerald":
        return "bg-emerald-500/20 hover:bg-emerald-500/30 border-emerald-500/30 text-emerald-400";
    }
  };

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -10 }}
        className={cn(
          "p-4 bg-gradient-to-r from-primary/10 via-primary/5 to-transparent",
          "border border-primary/20 rounded-2xl",
          "shadow-[0_0_40px_rgba(249,115,22,0.15)]",
          className,
        )}
      >
        <div className="flex items-start gap-4">
          {/* Icon */}
          <div className="w-12 h-12 bg-primary/20 rounded-xl flex items-center justify-center flex-shrink-0">
            <Sparkles className="w-6 h-6 text-primary" />
          </div>

          {/* Content */}
          <div className="flex-1">
            <div className="flex items-center gap-2 mb-1">
              <h3 className="text-white font-semibold text-sm">{t("title")}</h3>
              <span className="px-1.5 py-0.5 bg-primary/30 text-primary text-[10px] font-medium rounded">
                {actions.length === 1
                  ? t("suggestion", { count: actions.length })
                  : t("suggestions", { count: actions.length })}
              </span>
            </div>
            <p className="text-zinc-400 text-sm mb-3">{t("description")}</p>

            {/* Action Buttons */}
            <div className="flex flex-wrap gap-2">
              {actions.map((action) => (
                <Link
                  key={action.id}
                  href={action.href}
                  className={cn(
                    "flex items-center gap-2 px-3 py-1.5",
                    "border text-xs font-medium rounded-lg transition-colors",
                    getColorClasses(action.color),
                  )}
                >
                  {getIcon(action.icon)}
                  {action.label}
                </Link>
              ))}
            </div>
          </div>

          {/* Dismiss Button */}
          <button
            onClick={() => setDismissed(true)}
            className="p-1 text-zinc-500 hover:text-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </motion.div>
    </AnimatePresence>
  );
}
