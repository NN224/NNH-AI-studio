// app/(dashboard)/dashboard/rank-tracker/_components/empty-state.tsx
"use client";

import { motion } from "framer-motion";
import {
  Globe,
  Target,
  Search,
  TrendingUp,
  Trophy,
  Plus,
  ChevronRight,
  Zap,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import Link from "next/link";

interface EmptyStateProps {
  type: "no-locations" | "no-keywords";
  onAddClick?: () => void;
}

export function EmptyState({ type, onAddClick }: EmptyStateProps) {
  if (type === "no-locations") {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="text-center max-w-md"
        >
          <div className="relative w-20 h-20 mx-auto mb-6">
            <div className="absolute inset-0 rounded-2xl bg-orange-500/20 blur-xl" />
            <div className="relative w-20 h-20 rounded-2xl bg-zinc-900 border border-zinc-800 flex items-center justify-center">
              <Globe className="h-10 w-10 text-orange-400" />
            </div>
          </div>

          <h2 className="text-2xl font-bold text-white mb-3">
            Connect Your Business First
          </h2>
          <p className="text-zinc-400 mb-8">
            Link your Google Business Profile to start tracking your search rankings
            and see where customers find you.
          </p>

          <Button asChild size="lg" className="gap-2 bg-orange-500 hover:bg-orange-600">
            <Link href="/dashboard/locations">
              Go to Locations
              <ChevronRight className="h-4 w-4" />
            </Link>
          </Button>
        </motion.div>
      </div>
    );
  }

  // No keywords
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="rounded-2xl border border-dashed border-zinc-700 bg-gradient-to-b from-zinc-900/50 to-zinc-900/30 overflow-hidden"
    >
      <div className="p-8 md:p-12">
        <div className="max-w-2xl mx-auto">
          {/* Header */}
          <div className="text-center mb-10">
            <div className="relative w-16 h-16 mx-auto mb-6">
              <div className="absolute inset-0 rounded-2xl bg-orange-500/20 blur-xl animate-pulse" />
              <div className="relative w-16 h-16 rounded-2xl bg-zinc-800 border border-zinc-700 flex items-center justify-center">
                <Target className="h-8 w-8 text-orange-400" />
              </div>
            </div>

            <h2 className="text-2xl font-bold text-white mb-3">
              Start Tracking Your Rankings
            </h2>
            <p className="text-zinc-400 max-w-md mx-auto">
              Add keywords to monitor where your business appears in Google search results.
              Track your position and climb higher over time.
            </p>
          </div>

          {/* Features */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-10">
            {[
              {
                icon: Search,
                title: "Track Position",
                description: "See your exact Google ranking for any keyword",
                color: "orange",
              },
              {
                icon: TrendingUp,
                title: "Monitor Changes",
                description: "Get notified when your position improves or drops",
                color: "green",
              },
              {
                icon: Trophy,
                title: "Reach Top 3",
                description: "Top positions get 75% of all search clicks",
                color: "amber",
              },
            ].map((feature, i) => (
              <motion.div
                key={feature.title}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 + i * 0.1 }}
                className="relative group"
              >
                <div className="rounded-xl bg-zinc-800/50 border border-zinc-700/50 p-5 h-full transition-colors hover:border-zinc-600">
                  <div
                    className={`w-10 h-10 rounded-lg bg-${feature.color}-500/10 flex items-center justify-center mb-3`}
                  >
                    <feature.icon className={`h-5 w-5 text-${feature.color}-400`} />
                  </div>
                  <h3 className="font-semibold text-white mb-1">{feature.title}</h3>
                  <p className="text-sm text-zinc-400">{feature.description}</p>
                </div>
              </motion.div>
            ))}
          </div>

          {/* CTA */}
          <div className="text-center">
            <Button
              size="lg"
              onClick={onAddClick}
              className="gap-2 bg-orange-500 hover:bg-orange-600 shadow-lg shadow-orange-500/25"
            >
              <Plus className="h-5 w-5" />
              Add Your First Keyword
            </Button>

            <p className="text-xs text-zinc-500 mt-4 flex items-center justify-center gap-1">
              <Zap className="h-3 w-3" />
              Powered by DataForSEO • Real-time ranking data
            </p>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
