"use client";

/**
 * CompactProfileHealth — Collapsed when complete, expandable when not
 *
 * When 100%: Single line with progress bar
 * When incomplete: Shows missing items with expand/collapse
 */

import { useMemo, useState } from "react";
import { CheckCircle2, AlertTriangle, Circle, ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";
import { useTranslations } from "next-intl";
import { calculateHealthScore } from "@/lib/utils/health-score";
import type { LocationDetail } from "@/app/data/locations";

interface CompactProfileHealthProps {
  location: LocationDetail;
}

export function CompactProfileHealth({
  location,
}: CompactProfileHealthProps): React.JSX.Element {
  const t = useTranslations("profile_health");
  const [expanded, setExpanded] = useState(false);

  const { score, items, completedCount, totalCount } = useMemo(
    () => calculateHealthScore(location),
    [location],
  );

  const incompleteItems = items.filter((item) => !item.completed);
  const allComplete = incompleteItems.length === 0;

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

  // ALL COMPLETE → One compact line
  if (allComplete) {
    return (
      <div className="flex items-center gap-3 px-4 py-3 border border-orange-500 bg-zinc-900/50 rounded-xl">
        <CheckCircle2 className="w-4 h-4 text-emerald-500 flex-shrink-0" />
        <span className="text-sm text-zinc-400">{t("title")}</span>
        <div className="flex-1 h-1.5 bg-zinc-800 rounded-full overflow-hidden">
          <div className="h-full bg-emerald-500 rounded-full w-full" />
        </div>
        <span className="text-xs font-mono font-semibold text-emerald-400">
          100%
        </span>
        <span className="text-xs text-zinc-600">
          {completedCount}/{totalCount} ✓
        </span>
      </div>
    );
  }

  // INCOMPLETE → Expandable
  return (
    <div className="border border-orange-500 bg-zinc-900/50 rounded-xl overflow-hidden">
      {/* Compact header - always visible */}
      <button
        onClick={() => setExpanded(!expanded)}
        className="w-full flex items-center gap-3 px-4 py-3 hover:bg-zinc-800/30 transition-colors"
      >
        <AlertTriangle className="w-4 h-4 text-amber-400 flex-shrink-0" />
        <span className="text-sm text-zinc-300">{t("title")}</span>
        <div className="flex-1 h-1.5 bg-zinc-800 rounded-full overflow-hidden">
          <div
            className={cn(
              "h-full rounded-full transition-all duration-700",
              barColor,
            )}
            style={{ width: `${score}%` }}
          />
        </div>
        <span className={cn("text-xs font-mono font-semibold", textColor)}>
          {score}%
        </span>
        <span className="text-xs text-zinc-600">
          {completedCount}/{totalCount}
        </span>
        <ChevronDown
          className={cn(
            "w-4 h-4 text-zinc-500 transition-transform",
            expanded && "rotate-180",
          )}
        />
      </button>

      {/* Expandable checklist */}
      {expanded && (
        <div className="px-4 pb-3 space-y-1 border-t border-white/5 pt-2">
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
                <span className="ms-auto text-[10px] text-red-500/70 font-medium uppercase">
                  {t("important")}
                </span>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
