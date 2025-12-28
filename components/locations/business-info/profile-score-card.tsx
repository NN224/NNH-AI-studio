"use client";

import { motion } from "framer-motion";
import { cn } from "@/lib/utils";
import {
  CheckCircle2,
  AlertCircle,
  Sparkles,
  ChevronRight,
  TrendingUp,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  HoverCard,
  HoverCardContent,
  HoverCardTrigger,
} from "@/components/ui/hover-card";
import type { ProfileStrengthResult, TopRecommendation } from "@/lib/seo/profile-score";

interface ProfileScoreCardProps {
  profileStrength: ProfileStrengthResult;
  topRecommendation: TopRecommendation | null;
  onFixNow?: (targetId: string) => void;
}

export function ProfileScoreCard({ 
  profileStrength, 
  topRecommendation,
  onFixNow 
}: ProfileScoreCardProps) {
  const { score, breakdown, missingFields } = profileStrength;
  
  const getScoreColor = (s: number) => {
    if (s >= 85) return { text: "text-emerald-400", bg: "bg-emerald-500", border: "border-emerald-500/20", fill: "bg-emerald-500/10" };
    if (s >= 70) return { text: "text-green-400", bg: "bg-green-500", border: "border-green-500/20", fill: "bg-green-500/10" };
    if (s >= 50) return { text: "text-yellow-400", bg: "bg-yellow-500", border: "border-yellow-500/20", fill: "bg-yellow-500/10" };
    return { text: "text-red-400", bg: "bg-red-500", border: "border-red-500/20", fill: "bg-red-500/10" };
  };

  const getScoreLabel = (s: number) => {
    if (s >= 85) return "Excellent";
    if (s >= 70) return "Good";
    if (s >= 50) return "Fair";
    return "Needs Work";
  };

  const colors = getScoreColor(score);
  const completedCount = breakdown.filter((b: { completed: boolean }) => b.completed).length;
  const totalCount = breakdown.length;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className={cn(
        "rounded-2xl border bg-zinc-900/50 overflow-hidden",
        colors.border
      )}
    >
      {/* Header with Score */}
      <div className="p-6 pb-4">
        <div className="flex items-start justify-between gap-4">
          <div className="flex-1">
            <div className="flex items-center gap-2 mb-1">
              <h3 className="text-lg font-semibold text-white">Profile Score</h3>
              <span className={cn(
                "px-2 py-0.5 rounded-full text-xs font-medium",
                colors.fill, colors.text
              )}>
                {getScoreLabel(score)}
              </span>
            </div>
            <p className="text-sm text-zinc-500">
              {completedCount} of {totalCount} fields completed
            </p>
          </div>
          
          {/* Circular Score */}
          <HoverCard openDelay={200}>
            <HoverCardTrigger asChild>
              <div className="relative cursor-help">
                <svg viewBox="0 0 100 100" className="h-20 w-20 -rotate-90">
                  {/* Background circle */}
                  <circle
                    cx="50" cy="50" r="42"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="8"
                    className="text-zinc-800"
                  />
                  {/* Progress circle */}
                  <motion.circle
                    cx="50" cy="50" r="42"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="8"
                    strokeLinecap="round"
                    className={colors.text}
                    initial={{ strokeDasharray: "0 264" }}
                    animate={{ strokeDasharray: `${score * 2.64} 264` }}
                    transition={{ duration: 1, ease: "easeOut" }}
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className={cn("text-2xl font-bold", colors.text)}>
                    {score}
                  </span>
                  <span className="text-[10px] text-zinc-500 -mt-1">/ 100</span>
                </div>
              </div>
            </HoverCardTrigger>
            <HoverCardContent 
              side="left" 
              align="start"
              className="w-72 p-0 bg-zinc-900 border-zinc-800"
            >
              <div className="p-3 border-b border-zinc-800">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-white">Score Breakdown</span>
                  <span className={cn("text-lg font-bold", colors.text)}>{score}%</span>
                </div>
              </div>
              <div className="p-2 max-h-[280px] overflow-y-auto">
                {breakdown.map((item: { field: string; completed: boolean; weight: number }) => (
                  <div key={item.field} className="flex items-center gap-2 py-1.5 px-1">
                    {item.completed ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                    ) : (
                      <AlertCircle className="w-4 h-4 text-zinc-600 shrink-0" />
                    )}
                    <span className={cn(
                      "text-sm flex-1",
                      item.completed ? "text-zinc-300" : "text-zinc-500"
                    )}>
                      {item.field}
                    </span>
                    <span className={cn(
                      "text-xs font-mono",
                      item.completed ? "text-emerald-500" : "text-zinc-600"
                    )}>
                      +{item.weight}
                    </span>
                  </div>
                ))}
              </div>
            </HoverCardContent>
          </HoverCard>
        </div>

        {/* Progress Bar */}
        <div className="mt-4">
          <div className="h-2 bg-zinc-800 rounded-full overflow-hidden">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${score}%` }}
              transition={{ duration: 1, ease: "easeOut" }}
              className={cn("h-full rounded-full", colors.bg)}
            />
          </div>
        </div>
      </div>

      {/* Recommendation Banner */}
      {topRecommendation && score < 100 && (
        <div className={cn(
          "px-6 py-4 border-t",
          "bg-gradient-to-r from-primary/10 via-primary/5 to-transparent",
          "border-primary/20"
        )}>
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-primary/20">
              <Sparkles className="h-4 w-4 text-primary" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm text-white font-medium">
                {topRecommendation.action}
              </p>
              <p className="text-xs text-zinc-400 truncate">
                {topRecommendation.message}
              </p>
            </div>
            {onFixNow && (
              <Button
                size="sm"
                variant="ghost"
                onClick={() => onFixNow(topRecommendation.targetId)}
                className="shrink-0 text-primary hover:text-primary hover:bg-primary/10"
              >
                Fix Now
                <ChevronRight className="h-4 w-4 ml-1" />
              </Button>
            )}
          </div>
        </div>
      )}

      {/* Missing Fields Summary */}
      {missingFields.length > 0 && (
        <div className="px-6 py-3 border-t border-white/5 bg-zinc-950/50">
          <div className="flex items-center gap-2 text-xs text-zinc-500">
            <TrendingUp className="h-3.5 w-3.5" />
            <span>
              Complete {missingFields.length} more field{missingFields.length > 1 ? 's' : ''} to reach 100%
            </span>
          </div>
        </div>
      )}
    </motion.div>
  );
}
