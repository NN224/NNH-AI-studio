"use client";

import React from "react";
import { useState, useEffect, useCallback, useRef } from "react";
import {
  CheckCircle2,
  ArrowRight,
  TrendingUp,
  MessageSquare,
  Target,
  Sparkles,
  Loader2,
  Check,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  getImprovementPlanAction,
  updateImprovementPlanAction,
} from "@/app/actions/improvement-plans";
import { useTranslations } from "next-intl";
import { logError } from "@/lib/logger";

interface ImprovementStep {
  id: string;
  title: string;
  description: string;
  aiSuggestion?: string;
  completed?: boolean;
}

interface ImprovementPlanCardProps {
  locationId: string;
  issue: {
    topic: string;
    count: number;
    impact: number;
  } | null;
  onFilterNegative?: () => void;
  onViewFullPlan?: () => void;
}

// Generate improvement steps based on the issue
function generateImprovementSteps(topic: string): ImprovementStep[] {
  return [
    {
      id: "acknowledge",
      title: "Acknowledge the Issue",
      description: "Reply to all negative reviews mentioning this topic.",
      aiSuggestion: "Use AI to generate empathetic responses.",
    },
    {
      id: "investigate",
      title: "Investigate Root Cause",
      description: "Review feedback to identify patterns.",
    },
    {
      id: "action",
      title: "Take Corrective Action",
      description: `Implement changes to address "${topic}" concerns.`,
    },
    {
      id: "communicate",
      title: "Communicate Improvements",
      description: "Update your profile about improvements made.",
      aiSuggestion: "Create a post announcing the changes.",
    },
    {
      id: "monitor",
      title: "Monitor Progress",
      description: "Track new reviews to ensure improvement.",
    },
  ];
}

export function ImprovementPlanCard({
  locationId,
  issue,
  onFilterNegative,
  onViewFullPlan,
}: ImprovementPlanCardProps): React.JSX.Element {
  const t = useTranslations("improvementPlan");
  const [completedSteps, setCompletedSteps] = useState<Set<string>>(new Set());
  const [_isLoading, setIsLoading] = useState(true);
  const [saveStatus, setSaveStatus] = useState<"idle" | "saving" | "saved">(
    "idle",
  );
  const saveTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  const steps = issue ? generateImprovementSteps(issue.topic) : [];

  // Load saved progress
  const loadProgress = useCallback(async () => {
    if (!issue) return;
    setIsLoading(true);
    try {
      const result = await getImprovementPlanAction({
        locationId,
        topic: issue.topic,
      });

      if (result.success && result.data) {
        setCompletedSteps(new Set(result.data.completedSteps));
      }
    } catch (error) {
      logError("Failed to load improvement plan:", error);
    } finally {
      setIsLoading(false);
    }
  }, [locationId, issue]);

  useEffect(() => {
    if (locationId !== "" && (issue?.topic ?? "") !== "") {
      void loadProgress();
    } else {
      setIsLoading(false);
    }
  }, [locationId, issue?.topic, loadProgress]);

  // Debounced save function
  const saveProgress = useCallback(
    async (steps: Set<string>) => {
      if (!issue) return;
      setSaveStatus("saving");
      try {
        await updateImprovementPlanAction({
          locationId,
          topic: issue.topic,
          completedSteps: Array.from(steps),
        });
        setSaveStatus("saved");
        setTimeout(() => setSaveStatus("idle"), 2000);
      } catch (error) {
        logError("Failed to save improvement plan:", error);
        setSaveStatus("idle");
      }
    },
    [locationId, issue],
  );

  const toggleStep = (stepId: string): void => {
    setCompletedSteps((prev) => {
      const newSet = new Set(prev);
      if (newSet.has(stepId)) {
        newSet.delete(stepId);
      } else {
        newSet.add(stepId);
      }

      if (saveTimeoutRef.current) {
        clearTimeout(saveTimeoutRef.current);
      }

      saveTimeoutRef.current = setTimeout(() => {
        void saveProgress(newSet);
      }, 500);

      return newSet;
    });
  };

  // Cleanup timeout on unmount
  useEffect((): (() => void) => {
    return (): void => {
      if (saveTimeoutRef.current) {
        clearTimeout(saveTimeoutRef.current);
      }
    };
  }, []);

  const progress =
    steps.length > 0 ? (completedSteps.size / steps.length) * 100 : 0;

  // Empty state when no issue
  if (!issue) {
    return (
      <div className="bg-zinc-900/30 border border-orange-500 rounded-xl p-3">
        <div className="flex items-center gap-2 mb-2">
          <Target className="w-4 h-4 text-amber-400" />
          <h3 className="text-white font-semibold text-sm">{t("title")}</h3>
        </div>
        <div className="text-center py-4">
          <div className="w-10 h-10 bg-emerald-500/20 rounded-full flex items-center justify-center mx-auto mb-2">
            <CheckCircle2 className="w-5 h-5 text-emerald-400" />
          </div>
          <p className="text-zinc-400 text-sm">
            {t("no_issues") || "No issues to address"}
          </p>
          <p className="text-zinc-500 text-xs mt-1">
            {t("great_job") || "Great job!"}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-zinc-900/30 border border-orange-500 rounded-xl p-3">
      {/* Header with inline progress */}
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2">
          <Target className="w-4 h-4 text-amber-400" />
          <h3 className="text-white font-semibold text-sm">{t("title")}</h3>
        </div>
        <div className="flex items-center gap-2">
          {/* Save Status */}
          {saveStatus === "saving" && (
            <Loader2 className="w-3 h-3 animate-spin text-zinc-400" />
          )}
          {saveStatus === "saved" && (
            <Check className="w-3 h-3 text-emerald-400" />
          )}
          {/* Inline progress */}
          <span className="text-[10px] text-zinc-400">
            {completedSteps.size}/{steps.length}
          </span>
          <div className="w-12 h-1.5 bg-zinc-800 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-amber-500 to-emerald-500 transition-all duration-300"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>
      </div>

      {/* Issue Summary */}
      <div className="bg-red-500/10 border border-red-500/20 rounded-lg p-2.5 mb-2">
        <div className="flex items-start justify-between">
          <div>
            <h4 className="text-red-400 font-medium text-xs flex items-center gap-1.5">
              <MessageSquare className="w-3 h-3" />
              {issue.topic}
            </h4>
            <p className="text-zinc-500 text-[10px] mt-0.5">
              {t("mentioned_negatively", { count: issue.count })}
            </p>
          </div>
          <div className="text-right">
            <div className="flex items-center gap-1 text-emerald-400 text-xs">
              <TrendingUp className="w-3 h-3" />
              <span className="font-semibold">
                +{issue.impact.toFixed(1)} ⭐
              </span>
            </div>
            <p className="text-zinc-500 text-[10px]">{t("potential_impact")}</p>
          </div>
        </div>
      </div>

      {/* Steps */}
      <div className="space-y-1.5">
        {steps.slice(0, 1).map((step, index) => {
          const isCompleted = completedSteps.has(step.id);
          const isFirst = index === 0;

          return (
            <div
              key={step.id}
              className={cn(
                "border rounded-lg p-2.5 transition-all cursor-pointer",
                isCompleted
                  ? "bg-emerald-500/10 border-emerald-500/30"
                  : "bg-zinc-800/50 border-white/10 hover:border-white/20",
              )}
              onClick={() => toggleStep(step.id)}
            >
              <div className="flex items-start gap-2">
                {/* Step Number / Check */}
                <div
                  className={cn(
                    "w-5 h-5 rounded-full flex items-center justify-center shrink-0 transition-all",
                    isCompleted
                      ? "bg-emerald-500 text-white"
                      : "bg-zinc-700 text-zinc-400",
                  )}
                >
                  {isCompleted ? (
                    <CheckCircle2 className="w-3 h-3" />
                  ) : (
                    <span className="text-[10px] font-medium">{index + 1}</span>
                  )}
                </div>

                {/* Content */}
                <div className="flex-1 min-w-0">
                  <h5
                    className={cn(
                      "font-medium text-xs",
                      isCompleted ? "text-emerald-400" : "text-white",
                    )}
                  >
                    {step.title}
                  </h5>
                  <p className="text-zinc-500 text-[10px] line-clamp-1">
                    {step.description}
                  </p>

                  {/* AI Suggestion */}
                  {step.aiSuggestion !== undefined && !isCompleted && (
                    <div className="mt-1 flex items-center gap-1 text-[10px]">
                      <Sparkles className="w-2.5 h-2.5 text-amber-400" />
                      <span className="text-amber-400/80 line-clamp-1">
                        {step.aiSuggestion}
                      </span>
                    </div>
                  )}

                  {/* Action Button for first step */}
                  {isFirst && !isCompleted && onFilterNegative && (
                    <Button
                      size="sm"
                      variant="outline"
                      className="mt-2 text-[10px] h-6 px-2 bg-zinc-700/50 border-white/10 hover:bg-amber-500/20 hover:border-amber-500/30 hover:text-amber-400"
                      onClick={(e) => {
                        e.stopPropagation();
                        onFilterNegative();
                      }}
                    >
                      <ArrowRight className="w-2.5 h-2.5 mr-1" />
                      {t("view_negative_reviews")}
                    </Button>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* View full plan button */}
      {steps.length > 1 && onViewFullPlan && (
        <button
          type="button"
          onClick={onViewFullPlan}
          className="w-full mt-1.5 pt-1.5 border-t border-white/5 flex items-center justify-center gap-1 text-[10px] text-zinc-400 hover:text-zinc-300 transition-colors"
        >
          {t("view_all_steps", { count: steps.length })}
          <ArrowRight className="w-3 h-3" />
        </button>
      )}
    </div>
  );
}
