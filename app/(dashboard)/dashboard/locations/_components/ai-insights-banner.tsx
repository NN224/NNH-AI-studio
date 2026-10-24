"use client";

import type React from "react";
import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Sparkles, MessageSquare, Clock, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import Link from "next/link";

interface InsightAction {
  id: string;
  label: string;
  icon: "reviews" | "hours";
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
  const tCommon = useTranslations("common");
  const [dismissed, setDismissed] = useState(false);
  const hasLocation =
    locationId !== null && locationId !== undefined && locationId !== "";

  // Build actions based on data
  const actions: InsightAction[] = [];

  if (pendingReviews > 0) {
    actions.push({
      id: "reviews",
      label: t("reviews_need_reply", { count: pendingReviews }),
      icon: "reviews",
      href: hasLocation ? `/dashboard/locations/${locationId}/reviews` : "#",
    });
  }

  if (hoursNeedUpdate) {
    actions.push({
      id: "hours",
      label: t("update_hours"),
      icon: "hours",
      href: hasLocation ? `/dashboard/locations/${locationId}/profile` : "#",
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

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -10 }}
      >
        <Card size="compact" className={className}>
          <div className="flex items-start gap-4">
            {/* Icon: neutral, the page's one accent is the Add button */}
            <div className="w-12 h-12 bg-ui-3 text-ui-9 rounded-xl flex items-center justify-center flex-shrink-0">
              <Sparkles className="w-6 h-6" />
            </div>

            {/* Content */}
            <div className="flex-1 min-w-0">
              <div className="flex flex-wrap items-center gap-2 mb-1">
                <h3 className="text-ui-12 font-semibold text-sm">
                  {t("title")}
                </h3>
                <span className="px-1.5 py-0.5 bg-ui-3 text-ui-9 text-2xs font-medium rounded tabular-nums">
                  {actions.length === 1
                    ? t("suggestion", { count: actions.length })
                    : t("suggestions", { count: actions.length })}
                </span>
              </div>
              <p className="text-ui-7 text-sm mb-3">{t("description")}</p>

              {/* Action Buttons */}
              <div className="flex flex-wrap gap-2">
                {actions.map((action) => (
                  <Button key={action.id} asChild variant="outline" size="xs">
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
              aria-label={tCommon("close")}
            >
              <X className="size-5" />
            </Button>
          </div>
        </Card>
      </motion.div>
    </AnimatePresence>
  );
}
