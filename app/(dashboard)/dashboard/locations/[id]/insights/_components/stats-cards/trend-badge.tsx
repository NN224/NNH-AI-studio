"use client";

import { useTranslations } from "next-intl";
import { TrendingUp, TrendingDown, Minus } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

type TrendDirection = "up" | "down" | "stable";

export function TrendBadge({
  value,
  direction,
}: {
  value: number | null;
  direction: TrendDirection;
}): React.JSX.Element {
  const t = useTranslations("insights");
  const isPositive = direction === "up";
  const isNegative = direction === "down";
  const isNeutral = direction === "stable";

  // null = no comparable previous period; never show a made-up 0%.
  if (value === null || !Number.isFinite(value)) {
    return (
      <Badge
        variant="outline"
        className="gap-1 bg-ui-6/10 text-ui-7 border-ui-6/20 text-xs px-1.5 py-0.5"
      >
        <Minus className="h-3 w-3" aria-hidden="true" />
      </Badge>
    );
  }
  const displayValue = value.toFixed(0);

  const trendLabel = isPositive
    ? t("trend_increased")
    : isNegative
      ? t("trend_decreased")
      : t("trend_no_change");

  return (
    <Badge
      variant="outline"
      className={cn(
        "gap-1 text-xs px-1.5 py-0.5",
        isPositive &&
          "bg-emerald-500/10 text-emerald-500 border-emerald-500/20",
        isNegative && "bg-red-500/10 text-red-500 border-red-500/20",
        isNeutral && "bg-ui-6/10 text-ui-7 border-ui-6/20",
      )}
      aria-label={t("trend_aria_label", {
        trend: trendLabel,
        value: displayValue,
      })}
    >
      {isPositive && <TrendingUp className="h-3 w-3" aria-hidden="true" />}
      {isNegative && <TrendingDown className="h-3 w-3" aria-hidden="true" />}
      {isNeutral && <Minus className="h-3 w-3" aria-hidden="true" />}
      {isPositive && "+"}
      {displayValue}%
    </Badge>
  );
}
