// app/(dashboard)/dashboard/rank-tracker/components/empty-state.tsx
"use client";

import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import {
  Plus,
  TrendingUp,
  ArrowRight,
  Trophy,
  Eye,
  Globe,
  ChevronRight,
  Search,
} from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import Link from "next/link";
import { cn } from "@/lib/utils";

interface EmptyStateProps {
  hasLocations: boolean;
  onAddKeyword?: () => void;
}

// Demo data
const demoKeywords = [
  { term: "best restaurant near me", rank: 2, trend: "up" },
  { term: "pizza delivery dubai", rank: 1, trend: "stable" },
  { term: "italian food downtown", rank: 8, trend: "up" },
  { term: "family dinner spots", rank: 15, trend: "down" },
];

export function EmptyState({ hasLocations, onAddKeyword }: EmptyStateProps) {
  const t = useTranslations("rank_tracker");
  const [activeDemo, setActiveDemo] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setActiveDemo((prev) => (prev + 1) % demoKeywords.length);
    }, 2000);
    return () => clearInterval(interval);
  }, []);

  // No locations - need to connect Google first
  if (!hasLocations) {
    return (
      <div className="flex items-center justify-center h-full">
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="text-center max-w-md px-6"
        >
          <div className="relative mb-6 mx-auto w-fit">
            <div className="absolute inset-0 rounded-full bg-orange-500/20 blur-2xl" />
            <div className="relative w-20 h-20 rounded-full bg-zinc-900 border border-zinc-800 flex items-center justify-center">
              <Globe className="h-10 w-10 text-orange-400" />
            </div>
          </div>
          <h2 className="text-xl font-bold text-white mb-2">
            {t("connect_your_business")}
          </h2>
          <p className="text-zinc-400 mb-6">
            {t("connect_your_business_desc")}
          </p>
          <Button asChild className="gap-2 bg-orange-500 hover:bg-orange-600">
            <Link href="/dashboard/locations">
              {t("go_to_locations")}
              <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
        </motion.div>
      </div>
    );
  }

  // Has locations but no keywords
  return (
    <div className="flex h-full gap-8 p-4">
      {/* Left: CTA */}
      <div className="flex-1 flex flex-col justify-center">
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          className="max-w-lg"
        >
          <Badge className="mb-4 bg-orange-500/10 text-orange-400 border-orange-500/20">
            <Search className="h-3 w-3 mr-1" />
            {t("seo_tracking")}
          </Badge>

          <h1 className="text-3xl font-bold text-white mb-3">
            {t("track_google_rankings")}
          </h1>

          <p className="text-lg text-zinc-400 mb-6">
            {t("track_google_rankings_desc")}
          </p>

          {/* Feature list */}
          <div className="space-y-3 mb-8">
            {[
              { icon: Eye, textKey: "feature_realtime_tracking" },
              { icon: TrendingUp, textKey: "feature_monitor_changes" },
              { icon: Trophy, textKey: "feature_top_position_alerts" },
            ].map((feature, i) => (
              <motion.div
                key={feature.textKey}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.2 + i * 0.1 }}
                className="flex items-center gap-3"
              >
                <div className="w-8 h-8 rounded-lg bg-orange-500/10 flex items-center justify-center">
                  <feature.icon className="h-4 w-4 text-orange-400" />
                </div>
                <span className="text-zinc-300">{t(feature.textKey)}</span>
              </motion.div>
            ))}
          </div>

          <Button
            onClick={onAddKeyword}
            size="lg"
            className="gap-2 bg-orange-500 hover:bg-orange-600 shadow-lg shadow-orange-500/25"
          >
            <Plus className="h-5 w-5" />
            {t("add_first_keyword")}
            <ChevronRight className="h-4 w-4" />
          </Button>
        </motion.div>
      </div>

      {/* Right: Demo Preview */}
      <motion.div
        initial={{ opacity: 0, x: 20 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ delay: 0.2 }}
        className="flex-1 flex items-center justify-center"
      >
        <div className="w-full max-w-sm">
          <div className="rounded-2xl bg-zinc-900 border border-zinc-800 overflow-hidden shadow-2xl">
            {/* Header */}
            <div className="px-4 py-3 border-b border-zinc-800 flex items-center justify-between">
              <span className="text-sm font-medium text-white">
                {t("your_rankings")}
              </span>
              <Badge
                variant="outline"
                className="text-green-400 border-green-500/30 bg-green-500/10 text-xs"
              >
                <span className="w-1.5 h-1.5 rounded-full bg-green-400 mr-1.5 animate-pulse" />
                {t("live")}
              </Badge>
            </div>

            {/* Demo List */}
            <div className="p-2 space-y-1">
              {demoKeywords.map((kw, i) => (
                <div
                  key={kw.term}
                  className={cn(
                    "flex items-center gap-3 p-3 rounded-lg transition-all",
                    i === activeDemo
                      ? "bg-orange-500/10 border border-orange-500/30"
                      : "border border-transparent",
                  )}
                >
                  {/* Rank */}
                  <div
                    className={cn(
                      "w-10 h-10 rounded-lg flex items-center justify-center text-sm font-bold",
                      kw.rank === 1
                        ? "bg-amber-500/20 text-amber-400"
                        : kw.rank <= 3
                          ? "bg-amber-500/10 text-amber-400"
                          : kw.rank <= 10
                            ? "bg-green-500/10 text-green-400"
                            : "bg-zinc-800 text-zinc-400",
                    )}
                  >
                    #{kw.rank}
                  </div>

                  {/* Term */}
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-white truncate">{kw.term}</p>
                  </div>

                  {/* Trend */}
                  {kw.trend === "up" && (
                    <TrendingUp className="h-4 w-4 text-green-400" />
                  )}
                  {kw.trend === "down" && (
                    <TrendingUp className="h-4 w-4 text-red-400 rotate-180" />
                  )}
                </div>
              ))}
            </div>

            {/* Footer */}
            <div className="px-4 py-3 border-t border-zinc-800 bg-zinc-900/50">
              <div className="flex items-center justify-between text-xs text-zinc-500">
                <span>{t("updated_just_now")}</span>
                <span className="text-green-400">
                  {t("in_top_3", { count: 2 })}
                </span>
              </div>
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
