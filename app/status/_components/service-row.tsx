"use client";

import React from "react";
import { cn } from "@/lib/utils";
import { ChevronDown, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";

const statusColors = {
  operational: {
    color: "text-success",
    barColor: "bg-success-bg",
  },
  degraded: {
    color: "text-warning",
    barColor: "bg-warning-bg",
  },
  down: {
    color: "text-danger",
    barColor: "bg-danger-bg",
  },
};

// Generate 90 uptime bars based on status
function generateUptimeBars(
  status: "operational" | "degraded" | "down",
): ("operational" | "degraded" | "down")[] {
  const bars: ("operational" | "degraded" | "down")[] = [];

  for (let i = 0; i < 90; i++) {
    if (status === "operational") {
      // 99% operational, rare degraded
      const rand = Math.random();
      if (rand > 0.99) {
        bars.push("degraded");
      } else {
        bars.push("operational");
      }
    } else if (status === "degraded") {
      // Mix of operational and degraded
      const rand = Math.random();
      if (rand > 0.85) {
        bars.push("degraded");
      } else {
        bars.push("operational");
      }
    } else {
      // Down - show some red bars
      const rand = Math.random();
      if (rand > 0.9) {
        bars.push("down");
      } else if (rand > 0.7) {
        bars.push("degraded");
      } else {
        bars.push("operational");
      }
    }
  }

  return bars;
}

// Service component with expandable details
export function ServiceRow({
  name,
  status,
  expanded = false,
  onToggle,
  hasChildren = false,
  t,
}: {
  name: string;
  status: "operational" | "degraded" | "down";
  expanded?: boolean;
  onToggle?: () => void;
  hasChildren?: boolean;
  t: (key: string) => string;
}): React.JSX.Element {
  const colors = statusColors[status];
  const bars = generateUptimeBars(status);
  const statusLabels = {
    operational: t("status_operational"),
    degraded: t("status_degraded"),
    down: t("status_down"),
  };

  return (
    <div className="border-b last:border-b-0">
      <div className="py-6">
        {/* Header */}
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            {hasChildren && (
              <Button onClick={onToggle} variant="ghost" size="icon-xs">
                {expanded ? (
                  <ChevronDown className="w-4 h-4" />
                ) : (
                  <ChevronRight className="w-4 h-4 rtl:rotate-180" />
                )}
              </Button>
            )}
            <span className="text-foreground font-medium">{name}</span>
          </div>
          <span className={cn("text-sm", colors.color)}>
            {statusLabels[status]}
          </span>
        </div>

        {/* Uptime Bars */}
        <div className="flex items-end gap-[2px] h-8">
          {bars.map((barStatus, i) => (
            <div
              key={i}
              className={cn(
                "flex-1 rounded-[1px] transition-all hover:opacity-80",
                "h-full",
                statusColors[barStatus].barColor,
              )}
            />
          ))}
        </div>

        {/* Labels */}
        <div className="flex justify-between mt-2 text-xs text-muted-foreground">
          <span>{t("days_ago")}</span>
          <span>{t("today")}</span>
        </div>
      </div>
    </div>
  );
}
