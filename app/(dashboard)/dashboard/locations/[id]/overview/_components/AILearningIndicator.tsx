"use client";

import { useEffect, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Brain, TrendingUp, Sparkles, Info, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { AI_LEARNING_CONFIG } from "@/lib/constants";
import { useTranslations } from "next-intl";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { getAILearningStatsAction } from "@/app/actions/dashboard-bridge";

// Maximum preferences to display in the UI
const MAX_DISPLAYED_PREFERENCES = 6;

// Emoji mappings for preference categories
const CATEGORY_EMOJIS: Record<string, string> = {
  tone: "🗣️",
  emoji_usage: "😊",
  formality: "👔",
  length: "📏",
  personalization: "👤",
  grammar: "✍️",
  politeness: "🙏",
  directness: "🎯",
};

// Format preference with emoji
const formatPreference = (pref: { category: string; observation: string }) => {
  const emoji = CATEGORY_EMOJIS[pref.category] || "📝";
  return `${emoji} ${pref.observation}`;
};

interface AILearningIndicatorProps {
  /**
   * Optional: If you want to manually pass data
   * Otherwise, component fetches data automatically
   */
  data?: {
    accuracyScore: number;
    totalEdits: number;
    totalPreferences: number;
    learnedPreferences: Array<{
      category: string;
      observation: string;
      confidence: number;
    }>;
    learningProgress: number;
  };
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
 * - Automatic data fetching
 * - Framer Motion animations
 *
 * @example
 * ```tsx
 * <AILearningIndicator />
 * ```
 */
export function AILearningIndicator({
  data: propData,
}: AILearningIndicatorProps) {
  const t = useTranslations("ai_learning");
  const prefersReducedMotion = useReducedMotion();

  // Only maintain local state for fetched data (when propData not provided)
  const [fetchedData, setFetchedData] = useState<typeof propData>(undefined);
  const [isLoading, setIsLoading] = useState(!propData);
  const [error, setError] = useState<string | null>(null);

  // Use propData if provided, otherwise use fetched data
  const data = propData ?? fetchedData;

  // Fetch data on mount if not provided via props
  useEffect(() => {
    if (propData) return;

    let isMounted = true;

    async function fetchData() {
      try {
        setIsLoading(true);
        setError(null);

        const result = await getAILearningStatsAction({});

        // Prevent state updates if component unmounted
        if (!isMounted) return;

        if (result.success && result.data) {
          // Transform API data to component format
          const preferences = result.data.preferences || [];

          setFetchedData({
            accuracyScore: result.data.accuracyScore || 0,
            totalEdits: result.data.totalEdits || 0,
            totalPreferences: preferences.length,
            learnedPreferences: preferences.map((p) => ({
              category: p.type,
              observation: p.value,
              confidence: p.confidence,
            })),
            learningProgress: Math.min(
              100,
              Math.round(
                (result.data.totalEdits /
                  AI_LEARNING_CONFIG.EDITS_FOR_MASTERY) *
                  100,
              ),
            ),
          });
        } else {
          setError(result.error || t("failed_to_load"));
        }
      } catch (err) {
        if (!isMounted) return;
        console.error("[AILearningIndicator] Error:", err);
        setError(t("failed_to_load"));
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    }

    fetchData();

    return () => {
      isMounted = false;
    };
  }, [propData, t]);

  // Loading state
  if (isLoading) {
    return (
      <Card className="border-violet-500/20 bg-gradient-to-br from-violet-950/20 to-purple-950/20">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <div className="size-8 rounded-lg bg-violet-500/10 flex items-center justify-center">
              <Brain className="size-4 text-violet-400" />
            </div>
            <span>{t("learning_progress")}</span>
          </CardTitle>
        </CardHeader>
        <CardContent className="flex items-center justify-center py-12">
          <div className="flex flex-col items-center gap-3">
            <Loader2 className="size-8 animate-spin text-violet-400" />
          </div>
        </CardContent>
      </Card>
    );
  }

  // Error state
  if (error || !data) {
    return (
      <Card className="border-violet-500/20 bg-gradient-to-br from-violet-950/20 to-purple-950/20">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <div className="size-8 rounded-lg bg-violet-500/10 flex items-center justify-center">
              <Brain className="size-4 text-violet-400" />
            </div>
            <span>{t("learning_progress")}</span>
          </CardTitle>
        </CardHeader>
        <CardContent className="text-center py-8">
          <p className="text-sm text-muted-foreground">
            {error || t("failed_to_load")}
          </p>
        </CardContent>
      </Card>
    );
  }

  const {
    accuracyScore,
    totalEdits,
    totalPreferences,
    learnedPreferences,
    learningProgress,
  } = data;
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

  // Get learning stage key for translation
  const getLearningStageKey = (progress: number): string => {
    if (progress >= 80) return "expert_level";
    if (progress >= 60) return "advanced";
    if (progress >= 40) return "intermediate";
    if (progress >= 20) return "learning";
    return "just_started";
  };

  const hasPreferences = learnedPreferences.length > 0;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: 0.1 }}
    >
      <div className="border border-violet-500/20 bg-zinc-950/40 backdrop-blur-xl rounded-2xl shadow-xl p-6 relative overflow-hidden group">
        <div className="absolute inset-0 bg-gradient-to-br from-violet-500/5 to-purple-500/5 pointer-events-none group-hover:from-violet-500/10 transition-colors duration-500" />
        <div className="relative z-10 space-y-4">
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-2 text-base">
              <motion.div
                className="size-8 rounded-lg bg-violet-500/10 flex items-center justify-center"
                animate={
                  prefersReducedMotion
                    ? {}
                    : {
                        boxShadow: [
                          "0 0 0 0 rgba(139, 92, 246, 0)",
                          "0 0 0 8px rgba(139, 92, 246, 0)",
                        ],
                      }
                }
                transition={
                  prefersReducedMotion
                    ? {}
                    : {
                        duration: 2,
                        repeat: Infinity,
                        repeatType: "loop",
                      }
                }
              >
                <Brain className="size-4 text-violet-400" />
              </motion.div>
              <span>{t("learning_progress")}</span>
            </CardTitle>

            {/* Info Tooltip */}
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <button
                    className="text-muted-foreground hover:text-foreground transition-colors"
                    aria-label={t("learning_info")}
                    type="button"
                  >
                    <Info className="size-4" />
                  </button>
                </TooltipTrigger>
                <TooltipContent className="max-w-xs">
                  <p className="text-xs">{t("every_edit_helps")}</p>
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
          </div>
        </div>

        <div className="space-y-4">
          {/* Accuracy Score - Big Number */}
          <div className="text-center p-4 rounded-xl bg-zinc-900/50 border border-white/5 backdrop-blur-md">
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
            <p className="text-sm text-muted-foreground">
              {t("understanding_level")}
            </p>
            <Badge
              variant="outline"
              className="mt-2 text-xs border-violet-500/30 text-violet-300"
            >
              {t(getLearningStageKey(learningProgress))}
            </Badge>
          </div>

          {/* Learning Progress Bar */}
          <div>
            <div className="flex items-center justify-between text-sm mb-2">
              <span className="text-muted-foreground">
                {t("learning_journey")}
              </span>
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
              <span>{t("from_edits", { count: totalEdits })}</span>
              <span>
                {totalPreferences} {t("preferences")}
              </span>
            </div>
          </div>

          {/* Learned Preferences */}
          {hasPreferences && (
            <div>
              <div className="flex items-center gap-2 mb-2">
                <Sparkles className="size-3 text-violet-400" />
                <p className="text-xs font-semibold text-muted-foreground tracking-wide">
                  ✨ {t("what_learned")}
                </p>
              </div>
              <TooltipProvider>
                <div className="flex flex-wrap gap-1.5">
                  {learnedPreferences
                    .slice(0, MAX_DISPLAYED_PREFERENCES)
                    .map((pref, idx) => (
                      <Tooltip key={idx}>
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
                              {pref.category.replaceAll("_", " ")}:
                            </span>{" "}
                            {pref.observation}
                          </p>
                          <p className="text-xs text-muted-foreground mt-1">
                            {t("confidence")}:{" "}
                            {Math.round(pref.confidence * 100)}%
                          </p>
                        </TooltipContent>
                      </Tooltip>
                    ))}

                  {learnedPreferences.length > MAX_DISPLAYED_PREFERENCES && (
                    <Badge
                      variant="outline"
                      className="text-xs border-violet-500/30 text-violet-300"
                    >
                      +{learnedPreferences.length - MAX_DISPLAYED_PREFERENCES}{" "}
                      {t("more")}
                    </Badge>
                  )}
                </div>
              </TooltipProvider>
            </div>
          )}

          {/* Empty State */}
          {!hasPreferences && (
            <div className="text-center p-4 rounded-xl bg-zinc-950/30 border border-dashed border-white/10">
              <Brain className="size-8 text-muted-foreground mx-auto mb-2 opacity-50" />
              <p className="text-sm text-muted-foreground">
                {t("start_editing")}
              </p>
              <p className="text-xs text-muted-foreground mt-1">
                {t("will_learn")}
              </p>
            </div>
          )}

          {/* Motivational Footer */}
          {hasPreferences && (
            <div className="p-4 rounded-lg bg-violet-500/5 border border-violet-500/20">
              <p className="text-xs text-center text-muted-foreground">
                <span className="font-semibold text-violet-300">
                  {t("keep_going")} 💜
                </span>{" "}
                {t("every_edit_helps")}
              </p>
            </div>
          )}
        </div>
      </div>
    </motion.div>
  );
}
