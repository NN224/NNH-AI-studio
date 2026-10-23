import type React from "react";
import { ArrowUp, ArrowDown } from "lucide-react";
import { cn } from "@/lib/utils";

// Stat Card Component
export function StatCard({
  label,
  value,
  suffix,
  trend,
  trendValue,
  children,
}: {
  readonly label: string;
  readonly value: string | number;
  readonly suffix?: string;
  readonly trend?: "up" | "down" | "neutral";
  readonly trendValue?: string;
  readonly children?: React.ReactNode;
}): React.JSX.Element {
  return (
    <div className="p-4 hover:bg-ui-12/5 transition-colors cursor-pointer">
      <div className="flex items-center justify-between mb-2">
        <span className="text-ui-6 text-xs font-medium uppercase tracking-wider">
          {label}
        </span>
        {trend !== null &&
          trend !== undefined &&
          trendValue !== null &&
          trendValue !== undefined &&
          trendValue !== "" && (
            <span
              className={cn(
                "flex items-center gap-0.5 text-xs",
                trend === "up" && "text-emerald-400",
                trend === "down" && "text-red-400",
                trend === "neutral" && "text-ui-7",
              )}
            >
              {trend === "up" && <ArrowUp className="w-3 h-3" />}
              {trend === "down" && <ArrowDown className="w-3 h-3" />}
              {trendValue}
            </span>
          )}
      </div>
      <div className="flex items-baseline gap-2 mb-1">
        <span className="text-3xl font-bold text-ui-12">{value}</span>
        {suffix !== null && suffix !== undefined && suffix !== "" && (
          <span className="text-ui-6 text-sm">{suffix}</span>
        )}
      </div>
      {children}
    </div>
  );
}
