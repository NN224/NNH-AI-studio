"use client";

import { useState } from "react";
import {
  Lightbulb,
  CheckCircle2,
  Circle,
  ArrowRight,
  TrendingUp,
  MessageSquare,
  Clock,
  Target,
  Sparkles,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface ImprovementStep {
  id: string;
  title: string;
  description: string;
  aiSuggestion?: string;
  completed?: boolean;
}

interface ViewPlanDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  issue: {
    topic: string;
    count: number;
    impact: number;
  };
  onFilterNegative?: () => void;
}

// Generate improvement steps based on the issue
function generateImprovementSteps(topic: string): ImprovementStep[] {
  const commonSteps: ImprovementStep[] = [
    {
      id: "acknowledge",
      title: "Acknowledge the Issue",
      description: "Reply to all negative reviews mentioning this topic with empathy and understanding.",
      aiSuggestion: "Use AI to generate personalized, empathetic responses that address the specific concern.",
    },
    {
      id: "investigate",
      title: "Investigate Root Cause",
      description: "Review all feedback to identify patterns and the underlying cause of the issue.",
    },
    {
      id: "action",
      title: "Take Corrective Action",
      description: `Implement changes to address the "${topic}" concerns raised by customers.`,
    },
    {
      id: "communicate",
      title: "Communicate Improvements",
      description: "Update your Google Business Profile and reply to old reviews about the improvements made.",
      aiSuggestion: "Create a post announcing the improvements to show customers you listen.",
    },
    {
      id: "monitor",
      title: "Monitor Progress",
      description: "Track new reviews to ensure the issue is resolved and customer satisfaction improves.",
    },
  ];

  return commonSteps;
}

export function ViewPlanDialog({
  open,
  onOpenChange,
  issue,
  onFilterNegative,
}: ViewPlanDialogProps) {
  const [completedSteps, setCompletedSteps] = useState<Set<string>>(new Set());
  const steps = generateImprovementSteps(issue.topic);

  const toggleStep = (stepId: string) => {
    setCompletedSteps((prev) => {
      const newSet = new Set(prev);
      if (newSet.has(stepId)) {
        newSet.delete(stepId);
      } else {
        newSet.add(stepId);
      }
      return newSet;
    });
  };

  const progress = (completedSteps.size / steps.length) * 100;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl bg-zinc-900 border-white/10 max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-white flex items-center gap-2">
            <Target className="w-5 h-5 text-amber-400" />
            Improvement Plan
          </DialogTitle>
          <DialogDescription className="text-zinc-400">
            Follow these steps to address the &quot;{issue.topic}&quot; issue and improve your rating.
          </DialogDescription>
        </DialogHeader>

        <div className="py-4 space-y-6">
          {/* Issue Summary */}
          <div className="bg-red-500/10 border border-red-500/20 rounded-xl p-4">
            <div className="flex items-start justify-between">
              <div>
                <h3 className="text-red-400 font-semibold text-sm flex items-center gap-2">
                  <MessageSquare className="w-4 h-4" />
                  Issue: {issue.topic}
                </h3>
                <p className="text-zinc-400 text-xs mt-1">
                  Mentioned negatively in {issue.count} review{issue.count > 1 ? "s" : ""}
                </p>
              </div>
              <div className="text-right">
                <div className="flex items-center gap-1 text-emerald-400">
                  <TrendingUp className="w-4 h-4" />
                  <span className="font-semibold">+{issue.impact.toFixed(1)} ⭐</span>
                </div>
                <p className="text-zinc-500 text-[10px]">Potential impact</p>
              </div>
            </div>
          </div>

          {/* Progress Bar */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs text-zinc-500">Progress</span>
              <span className="text-xs text-zinc-400">
                {completedSteps.size} of {steps.length} steps
              </span>
            </div>
            <div className="h-2 bg-zinc-800 rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-amber-500 to-emerald-500 transition-all duration-300"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>

          {/* Steps */}
          <div className="space-y-3">
            {steps.map((step, index) => {
              const isCompleted = completedSteps.has(step.id);
              const isFirst = index === 0;

              return (
                <div
                  key={step.id}
                  className={cn(
                    "border rounded-xl p-4 transition-all cursor-pointer",
                    isCompleted
                      ? "bg-emerald-500/10 border-emerald-500/30"
                      : "bg-zinc-800/50 border-white/10 hover:border-white/20"
                  )}
                  onClick={() => toggleStep(step.id)}
                >
                  <div className="flex items-start gap-3">
                    {/* Step Number / Check */}
                    <div
                      className={cn(
                        "w-6 h-6 rounded-full flex items-center justify-center shrink-0 transition-all",
                        isCompleted
                          ? "bg-emerald-500 text-white"
                          : "bg-zinc-700 text-zinc-400"
                      )}
                    >
                      {isCompleted ? (
                        <CheckCircle2 className="w-4 h-4" />
                      ) : (
                        <span className="text-xs font-medium">{index + 1}</span>
                      )}
                    </div>

                    {/* Content */}
                    <div className="flex-1 min-w-0">
                      <h4
                        className={cn(
                          "font-medium text-sm",
                          isCompleted ? "text-emerald-400" : "text-white"
                        )}
                      >
                        {step.title}
                      </h4>
                      <p className="text-zinc-400 text-xs mt-1">
                        {step.description}
                      </p>

                      {/* AI Suggestion */}
                      {step.aiSuggestion && (
                        <div className="mt-2 flex items-start gap-2 text-xs">
                          <Sparkles className="w-3 h-3 text-amber-400 shrink-0 mt-0.5" />
                          <span className="text-amber-400/80">{step.aiSuggestion}</span>
                        </div>
                      )}

                      {/* Action Button for first step */}
                      {isFirst && !isCompleted && onFilterNegative && (
                        <Button
                          size="sm"
                          variant="outline"
                          className="mt-3 text-xs h-7 bg-zinc-700/50 border-white/10 hover:bg-amber-500/20 hover:border-amber-500/30 hover:text-amber-400"
                          onClick={(e) => {
                            e.stopPropagation();
                            onFilterNegative();
                            onOpenChange(false);
                          }}
                        >
                          <ArrowRight className="w-3 h-3 mr-1" />
                          View Negative Reviews
                        </Button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Estimated Timeline */}
          <div className="bg-zinc-800/50 border border-white/10 rounded-xl p-4">
            <div className="flex items-center gap-2 mb-2">
              <Clock className="w-4 h-4 text-zinc-500" />
              <span className="text-xs text-zinc-500 font-medium">Estimated Timeline</span>
            </div>
            <p className="text-zinc-300 text-sm">
              Following this plan consistently for <span className="text-amber-400 font-semibold">2-4 weeks</span> should
              show noticeable improvement in your rating.
            </p>
          </div>

          {/* Tips */}
          <div className="bg-amber-500/10 border border-amber-500/20 rounded-lg p-3">
            <p className="text-amber-400 text-xs font-medium mb-1">💡 Pro Tips</p>
            <ul className="text-zinc-400 text-xs space-y-1">
              <li>• Respond to negative reviews within 24-48 hours</li>
              <li>• Be genuine and avoid copy-paste responses</li>
              <li>• Follow up with customers who had issues</li>
              <li>• Use this feedback to improve your service</li>
            </ul>
          </div>
        </div>

        {/* Footer */}
        <div className="flex justify-between pt-4 border-t border-white/5">
          <div className="text-xs text-zinc-500">
            Click on steps to mark them complete
          </div>
          <Button onClick={() => onOpenChange(false)}>
            Got It
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
