// app/(dashboard)/dashboard/rank-tracker/components/mini-sparkline.tsx
"use client";

import { useMemo } from "react";
import { cn } from "@/lib/utils";

interface MiniSparklineProps {
  data: { rank: number; date: Date }[];
  width?: number;
  height?: number;
  className?: string;
}

export function MiniSparkline({
  data,
  width = 60,
  height = 20,
  className,
}: MiniSparklineProps) {
  const { path, trend } = useMemo(() => {
    if (data.length < 2) return { path: "", trend: "neutral" as const };

    // Sort by date (oldest first)
    const sorted = [...data].sort(
      (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()
    );

    // For ranking, lower is better, so we invert for visual
    // Max rank we care about is 100
    const maxRank = 100;
    const padding = 2;
    const chartWidth = width - padding * 2;
    const chartHeight = height - padding * 2;

    // Normalize ranks (invert so lower rank = higher on chart)
    const points = sorted.map((d, i) => {
      const x = padding + (i / (sorted.length - 1)) * chartWidth;
      // Clamp rank to maxRank and invert
      const normalizedRank = Math.min(d.rank, maxRank);
      const y = padding + (normalizedRank / maxRank) * chartHeight;
      return { x, y };
    });

    // Create smooth path
    const pathParts = points.map((p, i) => {
      if (i === 0) return `M ${p.x} ${p.y}`;
      return `L ${p.x} ${p.y}`;
    });

    // Determine trend (comparing first and last)
    const firstRank = sorted[0].rank;
    const lastRank = sorted[sorted.length - 1].rank;
    let trend: "up" | "down" | "neutral";
    if (lastRank < firstRank) {
      trend = "up"; // Rank improved (lower number)
    } else if (lastRank > firstRank) {
      trend = "down"; // Rank worsened
    } else {
      trend = "neutral";
    }

    return { path: pathParts.join(" "), trend };
  }, [data, width, height]);

  if (!path) return null;

  const strokeColor =
    trend === "up"
      ? "#22c55e" // green
      : trend === "down"
      ? "#ef4444" // red
      : "#71717a"; // zinc

  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      className={cn("overflow-visible", className)}
    >
      <defs>
        <linearGradient id={`gradient-${trend}`} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor={strokeColor} stopOpacity="0.3" />
          <stop offset="100%" stopColor={strokeColor} stopOpacity="1" />
        </linearGradient>
      </defs>
      <path
        d={path}
        fill="none"
        stroke={`url(#gradient-${trend})`}
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* End dot */}
      <circle
        cx={width - 2}
        cy={
          2 +
          (Math.min(data[data.length - 1]?.rank || 50, 100) / 100) *
            (height - 4)
        }
        r="2"
        fill={strokeColor}
      />
    </svg>
  );
}
