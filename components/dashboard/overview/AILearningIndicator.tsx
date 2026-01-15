"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Brain, TrendingUp, Sparkles, Info } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

interface AILearningIndicatorProps {
  /**
   * Overall accuracy score (0-100%)
   * How well AI understands user preferences
   */
  accuracyScore: number;

  /**
   * Total number of edits the AI learned from
   */
  totalEdits: number;

  /**
   * Total number of preferences stored
   */
  totalPreferences: number;

  /**
   * Top learned preferences to display
   */
  learnedPreferences: Array<{
    category: string;
    observation: string;
    confidence: number;
  }>;

  /**
   * Learning progress percentage (0-100)
   * Based on total preferences vs threshold
   */
  learningProgress: number;
}

/**
 * AI Learning Indicator Component
 *
 * Displays visual feedback about AI's learning progress and preferences.
 * Shows users that the AI is actively learning from their edits.
 *
 * Features:
 * - Accuracy score with color coding
 * - Progress bar for learning journey
 * - Top learned preferences as badges
 * - Tooltips for explanations
 *
 * @example
 * ```tsx
 * <AILearningIndicator
 *   accuracyScore={73}
 *   totalEdits={23}
 *   totalPreferences={15}
 *   learnedPreferences={[...]}
 *   learningProgress={45}
 * />
 * ```
 */
export function AILearningIndicator({
  accuracyScore,
  totalEdits,
  totalPreferences,
  learnedPreferences,
  learningProgress,
}: AILearningIndicatorProps) {
  // Get color based on accuracy score
  const getAccuracyColor = (score: number) => {
    if (score >= 80) return "text-green-400";
    if (score >= 60) return "text-yellow-400";
    return "text-orange-400";
  };

  // Get progress color
  const getProgressColor = (progress: number) => {
    if (progress >= 80) return "bg-green-500";
    if (progress >= 60) return "bg-yellow-500";
    return "bg-orange-500";
  };

  // Get learning stage message
  const getLearningStage = (progress: number) => {
    if (progress >= 80) return "Expert Level";
    if (progress >= 60) return "Advanced";
    if (progress >= 40) return "Intermediate";
    if (progress >= 20) return "Learning";
    return "Just Started";
  };

  // Format preference for display
  const formatPreference = (pref: {
    category: string;
    observation: string;
  }) => {
    const categoryEmojis: Record<string, string> = {
      tone: "🗣️",
      emoji_usage: "😊",
      formality: "👔",
      length: "📏",
      personalization: "👤",
      grammar: "✍️",
      politeness: "🙏",
      directness: "🎯",
    };

    const emoji = categoryEmojis[pref.category] || "📝";
    return `${emoji} ${pref.observation}`;
  };

  const hasPreferences = learnedPreferences.length > 0;

  return (
    <Card className="border-violet-500/20 bg-gradient-to-br from-violet-950/20 to-purple-950/20">
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2 text-base">
            <div className="size-8 rounded-lg bg-violet-500/10 flex items-center justify-center">
              <Brain className="size-4 text-violet-400" />
            </div>
            <span>AI Learning Progress</span>
          </CardTitle>

          {/* Info Tooltip */}
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <button className="text-muted-foreground hover:text-foreground transition-colors">
                  <Info className="size-4" />
                </button>
              </TooltipTrigger>
              <TooltipContent className="max-w-xs">
                <p className="text-xs">
                  The AI learns from every edit you make to improve future
                  suggestions. The more you use it, the better it gets!
                </p>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {/* Accuracy Score - Big Number */}
        <div className="text-center p-4 rounded-lg bg-zinc-900/50 border border-zinc-800">
          <div className="flex items-center justify-center gap-2 mb-1">
            <TrendingUp
              className={cn("size-5", getAccuracyColor(accuracyScore))}
            />
            <p
              className={cn(
                "text-4xl font-bold tabular-nums",
                getAccuracyColor(accuracyScore),
              )}
            >
              {accuracyScore}%
            </p>
          </div>
          <p className="text-sm text-muted-foreground">Understanding Level</p>
          <Badge
            variant="outline"
            className="mt-2 text-xs border-violet-500/30 text-violet-300"
          >
            {getLearningStage(learningProgress)}
          </Badge>
        </div>

        {/* Learning Progress Bar */}
        <div>
          <div className="flex items-center justify-between text-sm mb-2">
            <span className="text-muted-foreground">Learning Journey</span>
            <span className="font-semibold">{learningProgress}%</span>
          </div>
          <Progress
            value={learningProgress}
            className="h-2 bg-zinc-800"
            indicatorClassName={cn(
              "transition-all duration-500",
              getProgressColor(learningProgress),
            )}
          />
          <div className="flex items-center justify-between text-xs text-muted-foreground mt-1.5">
            <span>From {totalEdits} edits</span>
            <span>{totalPreferences} preferences</span>
          </div>
        </div>

        {/* Learned Preferences */}
        {hasPreferences && (
          <div>
            <div className="flex items-center gap-2 mb-2">
              <Sparkles className="size-3 text-violet-400" />
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                What I Learned
              </p>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {learnedPreferences.slice(0, 6).map((pref, idx) => (
                <TooltipProvider key={idx}>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Badge
                        variant="secondary"
                        className="text-xs bg-violet-500/10 hover:bg-violet-500/20 border-violet-500/20 cursor-help"
                      >
                        {formatPreference(pref)}
                      </Badge>
                    </TooltipTrigger>
                    <TooltipContent>
                      <p className="text-xs">
                        <span className="font-semibold">
                          {pref.category.replace("_", " ")}:
                        </span>{" "}
                        {pref.observation}
                      </p>
                      <p className="text-xs text-muted-foreground mt-1">
                        Confidence: {Math.round(pref.confidence * 100)}%
                      </p>
                    </TooltipContent>
                  </Tooltip>
                </TooltipProvider>
              ))}

              {learnedPreferences.length > 6 && (
                <Badge
                  variant="outline"
                  className="text-xs border-violet-500/30 text-violet-300"
                >
                  +{learnedPreferences.length - 6} more
                </Badge>
              )}
            </div>
          </div>
        )}

        {/* Empty State */}
        {!hasPreferences && (
          <div className="text-center p-4 rounded-lg bg-zinc-900/30 border border-dashed border-zinc-800">
            <Brain className="size-8 text-muted-foreground mx-auto mb-2 opacity-50" />
            <p className="text-sm text-muted-foreground">
              Start editing AI suggestions
            </p>
            <p className="text-xs text-muted-foreground mt-1">
              I'll learn from every change you make
            </p>
          </div>
        )}

        {/* Motivational Footer */}
        {hasPreferences && (
          <div className="p-3 rounded-lg bg-violet-500/5 border border-violet-500/20">
            <p className="text-xs text-center text-muted-foreground">
              <span className="font-semibold text-violet-300">Keep going!</span>{" "}
              Every edit helps me understand you better
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
