"use client";

import type React from "react";
import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Sparkles, MessageSquare, Clock, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import Link from "next/link";

interface InsightAction {
  id: string;
  label: string;
  icon: "reviews" | "hours";
  color: "amber" | "blue";
  href: string;
}

interface AIInsightsBannerProps {
  locationId?: string;
  pendingReviews?: number;
  hoursNeedUpdate?: boolean;
  className?: string;
}

export function AIInsightsBanner({
  locationId,
  pendingReviews = 0,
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
          ? `/dashboard/locations/${locationId}/profile`
          : "#",
    });
  }

  // Don't render if dismissed or no actions
  if (dismissed || actions.length === 0) return null;

  const getIcon = (icon: InsightAction["icon"]): React.JSX.Element => {
    switch (icon) {
      case "reviews":
        return <MessageSquare className="size-3.5" />;
      case "hours":
        return <Clock className="size-3.5" />;
    }
  };

  const getColorClasses = (color: InsightAction["color"]): string => {
    switch (color) {
      case "amber":
        return "bg-warning-bg/20 border-warning-border/30 text-warning";
      case "blue":
        return "bg-info-bg/20 border-info-border/30 text-info";
    }
  };

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -10 }}
      >
        <Card
          size="compact"
          className={cn(
            "border-border bg-gradient-to-r from-primary/10 via-primary/5 to-transparent",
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
                <h3 className="text-ui-12 font-semibold text-sm">
                  {t("title")}
                </h3>
                <span className="px-1.5 py-0.5 bg-primary/30 text-primary text-2xs font-medium rounded">
                  {actions.length === 1
                    ? t("suggestion", { count: actions.length })
                    : t("suggestions", { count: actions.length })}
                </span>
              </div>
              <p className="text-ui-7 text-sm mb-3">{t("description")}</p>

              {/* Action Buttons */}
              <div className="flex flex-wrap gap-2">
                {actions.map((action) => (
                  <Button
                    key={action.id}
                    asChild
                    variant="outline"
                    size="xs"
                    className={cn(getColorClasses(action.color))}
                  >
                    <Link href={action.href}>
                      {getIcon(action.icon)}
                      {action.label}
                    </Link>
                  </Button>
                ))}
              </div>
            </div>

            {/* Dismiss Button */}
            <Button
              variant="ghost"
              size="icon-xs"
              onClick={() => setDismissed(true)}
            >
              <X className="size-5" />
            </Button>
          </div>
        </Card>
      </motion.div>
    </AnimatePresence>
  );
}
