"use client";

// app/(dashboard)/dashboard/locations/[id]/insights/_components/competitors/competitors-section.tsx
// Coming Soon placeholder for Competitors section

import { useTranslations } from "next-intl";
import { motion } from "framer-motion";
import { TrendingUp, Sparkles } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

// ============================================================================
// Component
// ============================================================================

export function CompetitorsSection() {
  const t = useTranslations("insights");

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
    >
      <Card className="flex flex-col items-center justify-center p-16 text-center border-dashed">
        <div className="relative mb-6">
          <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-indigo-500/20 to-violet-500/20 flex items-center justify-center">
            <TrendingUp className="h-10 w-10 text-indigo-400" />
          </div>
          <div className="absolute -top-2 -right-2 p-1.5 rounded-full bg-amber-500 motion-safe:animate-pulse motion-reduce:animate-none">
            <Sparkles className="h-3 w-3 text-white" />
          </div>
        </div>

        <h3 className="text-xl font-bold mb-2">{t("competitor_analysis")}</h3>
        <p className="text-muted-foreground mb-6 max-w-md">
          {t("competitor_analysis_desc")}
        </p>

        <Badge variant="secondary" className="text-sm px-4 py-1">
          {t("coming_soon")}
        </Badge>

        {/* Feature Preview */}
        <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 w-full max-w-4xl">
          <FeaturePreview
            title={t("competitor_tracking")}
            description={t("competitor_tracking_desc")}
          />
          <FeaturePreview
            title={t("rank_comparison")}
            description={t("rank_comparison_desc")}
          />
          <FeaturePreview
            title={t("market_share")}
            description={t("market_share_desc")}
          />
        </div>
      </Card>
    </motion.div>
  );
}

// ============================================================================
// Feature Preview Component
// ============================================================================

function FeaturePreview({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <div className="p-4 rounded-lg bg-white dark:bg-zinc-900/50 border border-neutral-200 dark:border-zinc-800 text-left">
      <h4 className="text-sm font-medium mb-1">{title}</h4>
      <p className="text-xs text-neutral-700 dark:text-zinc-500">
        {description}
      </p>
    </div>
  );
}
