"use client";

import { useTranslations } from "next-intl";
import { motion } from "framer-motion";
import {
  BarChart3,
  TrendingUp,
  TrendingDown,
  MessageSquare,
  Star,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface BusinessStatsCardProps {
  summary: {
    totalReviews: number;
    averageRating: number;
    newReviewsToday: number;
    newReviewsThisWeek: number;
    pendingReplies: number;
    recentPositive: number;
    recentNegative: number;
  };
  insights: string[];
  greeting: string;
}

export function BusinessStatsCard({
  summary,
  insights,
  greeting,
}: BusinessStatsCardProps) {
  const t = useTranslations("agent");

  const stats = [
    {
      label: t("total_reviews"),
      value: summary.totalReviews,
      icon: MessageSquare,
      color: "text-blue-400",
      bg: "bg-blue-500/10",
    },
    {
      label: t("average_rating"),
      value: `${summary.averageRating} ★`,
      icon: Star,
      color: "text-amber-400",
      bg: "bg-amber-500/10",
    },
    {
      label: t("pending_replies"),
      value: summary.pendingReplies,
      icon: AlertCircle,
      color: summary.pendingReplies > 0 ? "text-red-400" : "text-green-400",
      bg: summary.pendingReplies > 0 ? "bg-red-500/10" : "bg-green-500/10",
    },
    {
      label: t("weekly_positive"),
      value: summary.recentPositive,
      icon: TrendingUp,
      color: "text-emerald-400",
      bg: "bg-emerald-500/10",
    },
  ];

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="p-4 border border-brand/30 bg-zinc-950/40 backdrop-blur-xl rounded-xl shadow-xl space-y-4"
    >
      {/* Header */}
      <div className="flex items-center gap-2 border-b border-white/5 pb-3">
        <div className="size-8 rounded-lg bg-brand/20 flex items-center justify-center">
          <BarChart3 className="size-4 text-brand" />
        </div>
        <h4 className="text-sm font-semibold text-white">
          {t("business_performance_overview")}
        </h4>
      </div>

      {/* Greeting */}
      <p className="text-sm text-zinc-300 font-medium">{greeting}</p>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 gap-3">
        {stats.map((stat, i) => (
          <div
            key={i}
            className="p-3 rounded-lg bg-zinc-900/50 border border-white/5 space-y-1"
          >
            <div className="flex items-center gap-2">
              <stat.icon className={cn("size-3.5", stat.color)} />
              <span className="text-[10px] text-zinc-500 uppercase font-bold tracking-wider">
                {stat.label}
              </span>
            </div>
            <p className="text-lg font-bold text-white">{stat.value}</p>
          </div>
        ))}
      </div>

      {/* Quick Insights List */}
      {insights.length > 0 && (
        <div className="space-y-2">
          <p className="text-[10px] text-zinc-500 uppercase font-bold tracking-wider px-1">
            {t("key_observations")}
          </p>
          <div className="space-y-1.5">
            {insights.map((insight, i) => (
              <div
                key={i}
                className="flex items-start gap-2 text-xs text-zinc-400 bg-white/5 p-2 rounded-md"
              >
                <CheckCircle2 className="size-3.5 text-brand shrink-0 mt-0.5" />
                <span>{insight}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </motion.div>
  );
}
