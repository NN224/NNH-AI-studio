"use client";

// Tooltip shared by the Performance charts: the day, each series, and an optional breakdown.

import { memo } from "react";
import { useLocale } from "next-intl";
import { AnimatePresence, motion } from "framer-motion";
import { Card } from "@/components/ui/card";
import { formatCount, formatFullDate } from "@/lib/insights/format";

interface TooltipPayload {
  value: number;
  name: string;
  color: string;
  payload: { fullDate: string } & Record<string, unknown>;
}

interface TooltipBreakdownRow {
  label: string;
  value: number;
}

interface ChartTooltipProps {
  active?: boolean;
  payload?: TooltipPayload[];
  /** Extra rows under the series, built from the hovered day. */
  breakdown?: (day: TooltipPayload["payload"]) => TooltipBreakdownRow[];
}

export const ChartTooltip = memo(function ChartTooltip({
  active,
  payload,
  breakdown,
}: ChartTooltipProps): React.JSX.Element {
  const locale = useLocale();
  const isVisible =
    active === true && Array.isArray(payload) && payload.length > 0;
  const day = isVisible ? payload[0].payload : null;
  const rows = day !== null && breakdown !== undefined ? breakdown(day) : [];

  return (
    <AnimatePresence>
      {isVisible && day !== null && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.15 }}
        >
          <Card size="compact" className="p-3">
            <p className="text-xs text-muted-foreground mb-2">
              {formatFullDate(day.fullDate, locale)}
            </p>
            <div className="space-y-1">
              {payload.map((item) => (
                <div
                  key={item.name}
                  className="flex items-center justify-between gap-4"
                >
                  <div className="flex items-center gap-2">
                    <div
                      className="w-2 h-2 rounded-full"
                      style={{ backgroundColor: item.color }}
                      aria-hidden="true"
                    />
                    <span className="text-xs text-foreground">{item.name}</span>
                  </div>
                  <span className="text-xs font-medium text-foreground tabular-nums">
                    {formatCount(item.value, locale)}
                  </span>
                </div>
              ))}
            </div>
            {rows.length > 0 && (
              <div className="mt-2 pt-2 border-t border-border">
                {rows.map((row) => (
                  <div
                    key={row.label}
                    className="flex items-center justify-between gap-4"
                  >
                    <span className="text-xs text-muted-foreground">
                      {row.label}
                    </span>
                    <span className="text-xs text-foreground tabular-nums">
                      {formatCount(row.value, locale)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </motion.div>
      )}
    </AnimatePresence>
  );
});
