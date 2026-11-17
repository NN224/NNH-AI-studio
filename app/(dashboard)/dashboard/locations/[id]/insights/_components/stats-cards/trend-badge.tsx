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
        className="gap-1 text-xs px-1.5 py-0.5"
        title={t("trend_no_previous")}
        aria-label={t("trend_no_previous")}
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
        "gap-1 text-xs px-1.5 py-0.5 tabular-nums",
        isPositive && "border-transparent bg-success-bg/15 text-success",
        isNegative && "border-transparent bg-danger-bg/10 text-danger",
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
