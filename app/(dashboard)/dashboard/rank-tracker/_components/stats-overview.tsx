// app/(dashboard)/dashboard/rank-tracker/_components/stats-overview.tsx
"use client";

import { motion } from "framer-motion";
import {
  Target,
  Crown,
  Trophy,
  Medal,
  TrendingUp,
  TrendingDown,
  Activity,
} from "lucide-react";
import { cn } from "@/lib/utils";
import type { SEORankingsStats } from "@/app/actions/seo-rankings";

interface StatsOverviewProps {
  stats: SEORankingsStats;
}

interface StatItem {
  key: keyof SEORankingsStats;
  label: string;
  icon: typeof Target;
  color: string;
  description: string;
  highlight?: boolean;
}

const statItems: StatItem[] = [
  {
    key: "totalKeywords",
    label: "Total",
    icon: Target,
    color: "blue",
    description: "Keywords tracked",
  },
  {
    key: "inTop3",
    label: "Top 3",
    icon: Crown,
    color: "amber",
    highlight: true,
    description: "Best positions",
  },
  {
    key: "inTop10",
    label: "Top 10",
    icon: Trophy,
    color: "green",
    description: "First page",
  },
  {
    key: "inTop20",
    label: "Top 20",
    icon: Medal,
    color: "cyan",
    description: "Second page",
  },
  {
    key: "improved",
    label: "Improved",
    icon: TrendingUp,
    color: "emerald",
    description: "Moved up",
  },
  {
    key: "declined",
    label: "Declined",
    icon: TrendingDown,
    color: "red",
    description: "Moved down",
  },
  {
    key: "notRanking",
    label: "Not Ranking",
    icon: Activity,
    color: "zinc",
    description: "Position 100+",
  },
];

const colorMap: Record<string, { bg: string; text: string; border: string }> = {
  blue: { bg: "bg-blue-500/10", text: "text-blue-400", border: "border-blue-500/20" },
  amber: { bg: "bg-amber-500/10", text: "text-amber-400", border: "border-amber-500/20" },
  green: { bg: "bg-green-500/10", text: "text-green-400", border: "border-green-500/20" },
  cyan: { bg: "bg-cyan-500/10", text: "text-cyan-400", border: "border-cyan-500/20" },
  emerald: { bg: "bg-emerald-500/10", text: "text-emerald-400", border: "border-emerald-500/20" },
  red: { bg: "bg-red-500/10", text: "text-red-400", border: "border-red-500/20" },
  zinc: { bg: "bg-zinc-500/10", text: "text-zinc-400", border: "border-zinc-500/20" },
};

export function StatsOverview({ stats }: StatsOverviewProps) {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-7 gap-3">
      {statItems.map((item, index) => {
        const colors = colorMap[item.color];
        const value = stats[item.key];
        const Icon = item.icon;

        return (
          <motion.div
            key={item.key}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.05 }}
            className={cn(
              "relative rounded-xl border p-4 transition-colors",
              item.highlight
                ? "bg-gradient-to-br from-amber-500/10 via-orange-500/5 to-transparent border-amber-500/30"
                : "bg-zinc-900/50 border-zinc-800 hover:border-zinc-700"
            )}
          >
            {/* Icon */}
            <div className={cn("flex h-9 w-9 items-center justify-center rounded-lg mb-3", colors.bg)}>
              <Icon className={cn("h-4.5 w-4.5", colors.text)} />
            </div>

            {/* Value */}
            <p className="text-2xl font-bold text-white">{value}</p>

            {/* Label */}
            <p className="text-xs text-zinc-500 mt-0.5">{item.label}</p>

            {/* Highlight badge for Top 3 */}
            {item.highlight && value > 0 && (
              <div className="absolute top-2 right-2">
                <span className="flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75" />
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-amber-500" />
                </span>
              </div>
            )}
          </motion.div>
        );
      })}
    </div>
  );
}
