"use client";

import { useTranslations } from "next-intl";
import { motion } from "framer-motion";
import {
  HeartPulse,
  AlertTriangle,
  CheckCircle2,
  TrendingUp,
  TrendingDown,
  Minus,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface LocationHealthCardProps {
  health: {
    totalReviews: number;
    averageRating: number;
    unrepliedCount: number;
    recentReviews: number;
    negativeUnreplied: number;
    positiveReviews: number;
    ratingTrend: "improving" | "declining" | "stable";
  };
  urgentIssues: Array<{
    type: string;
    message: string;
    severity: "high" | "medium" | "low";
  }>;
  message: string;
}

export function LocationHealthCard({
  health,
  urgentIssues,
  message,
}: LocationHealthCardProps) {
  const t = useTranslations("agent");

  const trendIcons = {
    improving: {
      icon: TrendingUp,
      color: "text-emerald-400",
      label: "Improving",
    },
    declining: {
      icon: TrendingDown,
      color: "text-red-400",
      label: "Declining",
    },
    stable: { icon: Minus, color: "text-zinc-400", label: "Stable" },
  };

  const TrendIcon = trendIcons[health.ratingTrend].icon;

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      className="p-4 border border-brand/30 bg-zinc-950/40 backdrop-blur-xl rounded-xl shadow-xl space-y-4"
    >
      {/* Header */}
      <div className="flex items-center justify-between border-b border-white/5 pb-3">
        <div className="flex items-center gap-2">
          <div className="size-8 rounded-lg bg-brand/20 flex items-center justify-center">
            <HeartPulse className="size-4 text-brand" />
          </div>
          <h4 className="text-sm font-semibold text-white">
            {t("location_health_audit")}
          </h4>
        </div>
        <div
          className={cn(
            "flex items-center gap-1.5 px-2 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider border",
            trendIcons[health.ratingTrend].color,
            "bg-white/5",
          )}
        >
          <TrendIcon className="size-3" />
          {trendIcons[health.ratingTrend].label}
        </div>
      </div>

      {/* Main Message */}
      <div className="p-3 rounded-lg bg-white/5 border border-white/5">
        <p className="text-sm text-zinc-300 leading-relaxed">{message}</p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-3 gap-2">
        <div className="p-2 rounded-lg bg-zinc-900/50 border border-white/5 text-center">
          <p className="text-[10px] text-zinc-500 uppercase font-bold mb-1">
            {t("score")}
          </p>
          <p className="text-lg font-bold text-white">{health.averageRating}</p>
        </div>
        <div className="p-2 rounded-lg bg-zinc-900/50 border border-white/5 text-center">
          <p className="text-[10px] text-zinc-500 uppercase font-bold mb-1">
            {t("pending")}
          </p>
          <p className="text-lg font-bold text-red-400">
            {health.unrepliedCount}
          </p>
        </div>
        <div className="p-2 rounded-lg bg-zinc-900/50 border border-white/5 text-center">
          <p className="text-[10px] text-zinc-500 uppercase font-bold mb-1">
            {t("recent")}
          </p>
          <p className="text-lg font-bold text-blue-400">
            {health.recentReviews}
          </p>
        </div>
      </div>

      {/* Urgent Issues */}
      {urgentIssues.length > 0 && (
        <div className="space-y-2">
          <p className="text-[10px] text-zinc-500 uppercase font-bold tracking-wider px-1">
            {t("urgent_findings")}
          </p>
          <div className="space-y-1.5">
            {urgentIssues.map((issue, i) => (
              <div
                key={i}
                className={cn(
                  "flex items-start gap-2 text-xs p-2 rounded-md border",
                  issue.severity === "high"
                    ? "bg-red-500/10 border-red-500/20 text-red-300"
                    : "bg-amber-500/10 border-amber-500/20 text-amber-300",
                )}
              >
                <AlertTriangle className="size-3.5 shrink-0 mt-0.5" />
                <span>{issue.message}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Success State */}
      {urgentIssues.length === 0 && (
        <div className="flex items-center gap-2 text-xs text-emerald-400 bg-emerald-500/10 p-2 rounded-md border border-emerald-500/20">
          <CheckCircle2 className="size-3.5" />
          <span>{t("all_systems_optimized")}</span>
        </div>
      )}
    </motion.div>
  );
}
