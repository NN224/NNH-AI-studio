"use client";

/**
 * Profile Health Score — Checklist Style
 *
 * Shows exactly which profile fields are complete/incomplete.
 * No score circle (that's in BusinessHealthHero to avoid duplication).
 * Grouped by priority: High → Medium → Low.
 */

import { useMemo } from "react";
import { CheckCircle2, Circle, AlertTriangle } from "lucide-react";
import { cn } from "@/lib/utils";
import { useTranslations } from "next-intl";
import { calculateHealthScore } from "@/lib/utils/health-score";
import type { LocationDetail } from "@/app/data/locations";

// ============================================================================
// Types
// ============================================================================

interface ProfileHealthScoreProps {
  location: LocationDetail;
  className?: string;
}

// ============================================================================
// Main Component
// ============================================================================

export function ProfileHealthScore({
  location,
  className,
}: ProfileHealthScoreProps): React.JSX.Element {
  const t = useTranslations("profile_health");

  const { score, items, completedCount, totalCount } = useMemo(
    () => calculateHealthScore(location),
    [location],
  );

  const incompleteItems = items.filter((item) => !item.completed);
  const completedItems = items.filter((item) => item.completed);
  const allComplete = incompleteItems.length === 0;

  // Progress bar color
  const barColor =
    score >= 90
      ? "bg-emerald-500"
      : score >= 70
        ? "bg-amber-500"
        : "bg-red-500";

  const textColor =
    score >= 90
      ? "text-emerald-400"
      : score >= 70
        ? "text-amber-400"
        : "text-red-400";

  return (
    <div
      className={cn(
        "h-full border border-white/10 bg-zinc-900/50 rounded-2xl p-5 lg:p-6 flex flex-col",
        className,
      )}
    >
      {/* Header with score */}
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-white font-semibold text-sm">{t("title")}</h3>
        <span className={cn("text-sm font-bold", textColor)}>{score}%</span>
      </div>

      {/* Progress bar */}
      <div className="h-2 bg-zinc-800 rounded-full mb-4 overflow-hidden">
        <div
          className={cn("h-full rounded-full transition-all duration-700", barColor)}
          style={{ width: `${score}%` }}
        />
      </div>

      {/* Checklist */}
      <div className="flex-1 space-y-1 overflow-auto">
        {/* Missing items first */}
        {incompleteItems.map((item) => (
          <div
            key={item.key}
            className="flex items-center gap-2.5 py-1.5 px-2 rounded-lg hover:bg-zinc-800/50 transition-colors"
          >
            {item.priority === "high" ? (
              <AlertTriangle className="w-3.5 h-3.5 text-red-400 flex-shrink-0" />
            ) : (
              <Circle className="w-3.5 h-3.5 text-zinc-600 flex-shrink-0" />
            )}
            <span
              className={cn(
                "text-xs",
                item.priority === "high" ? "text-red-300" : "text-zinc-400",
              )}
            >
              {t(`add_${item.key}`)}
            </span>
            {item.priority === "high" && (
              <span className="ml-auto text-[10px] text-red-500/70 font-medium uppercase">
                {t("important")}
              </span>
            )}
          </div>
        ))}

        {/* Completed items */}
        {completedItems.map((item) => (
          <div
            key={item.key}
            className="flex items-center gap-2.5 py-1.5 px-2 opacity-60"
          >
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 flex-shrink-0" />
            <span className="text-xs text-zinc-500 line-through">
              {t(`add_${item.key}`)}
            </span>
          </div>
        ))}
      </div>

      {/* Footer */}
      <div className="pt-3 mt-2 border-t border-white/5">
        <p className="text-xs text-zinc-500">
          {allComplete
            ? t("all_essentials_complete")
            : t("checklist_summary", {
                done: completedCount,
                total: totalCount,
              })}
        </p>
      </div>
    </div>
  );
}
