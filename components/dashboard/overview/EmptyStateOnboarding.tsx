"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Sparkles,
  Zap,
  Brain,
  MessageCircle,
  FileText,
  TrendingUp,
  CheckCircle2,
  Loader2,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface EmptyStateOnboardingProps {
  /**
   * Location name for personalization
   */
  locationName: string;

  /**
   * Callback when "Start AI Analysis" is clicked
   */
  onStartAnalysis: () => Promise<void>;

  /**
   * Whether analysis is currently running
   */
  isAnalyzing?: boolean;
}

/**
 * Empty State Onboarding Component
 *
 * Shown when a user first visits Overview and has no AI-generated content yet.
 * Features:
 * - Engaging CTA to trigger on-demand AI analysis
 * - Beautiful loading animation with progress steps
 * - Creates immediate value and "wow" moment
 *
 * @example
 * ```tsx
 * <EmptyStateOnboarding
 *   locationName="Pizza Palace"
 *   onStartAnalysis={handleStartAnalysis}
 *   isAnalyzing={isAnalyzing}
 * />
 * ```
 */
export function EmptyStateOnboarding({
  locationName,
  onStartAnalysis,
  isAnalyzing = false,
}: EmptyStateOnboardingProps) {
  const [currentStep, setCurrentStep] = useState(0);

  // Progress steps for loading animation
  const progressSteps = [
    {
      icon: MessageCircle,
      label: "Analyzing your reviews",
      description: "Reading customer feedback...",
    },
    {
      icon: Brain,
      label: "Learning your business DNA",
      description: "Understanding your voice and tone...",
    },
    {
      icon: FileText,
      label: "Crafting AI replies",
      description: "Generating personalized responses...",
    },
    {
      icon: TrendingUp,
      label: "Creating post suggestions",
      description: "Designing engaging content...",
    },
  ];

  // Cycle through steps during analysis
  useEffect(() => {
    if (isAnalyzing) {
      const interval = setInterval(() => {
        setCurrentStep((prev) => (prev + 1) % progressSteps.length);
      }, 2500); // Change step every 2.5 seconds

      return () => clearInterval(interval);
    } else {
      setCurrentStep(0);
    }
  }, [isAnalyzing, progressSteps.length]);

  if (isAnalyzing) {
    return (
      <div className="flex-1 flex items-center justify-center p-8">
        <Card className="max-w-2xl w-full border-[#FF8C00]/20 bg-gradient-to-br from-[#0B0B0F] to-zinc-900/50">
          <CardContent className="p-8">
            {/* Header */}
            <div className="text-center mb-8">
              <div className="size-20 mx-auto mb-4 rounded-2xl bg-gradient-to-br from-[#FF8C00] to-orange-600 flex items-center justify-center shadow-lg shadow-[#FF8C00]/30 animate-pulse">
                <Sparkles className="size-10 text-white" />
              </div>
              <h2 className="text-2xl font-bold mb-2">
                AI is Working Its Magic
              </h2>
              <p className="text-muted-foreground">
                Analyzing {locationName} and creating personalized
                suggestions...
              </p>
            </div>

            {/* Progress Steps */}
            <div className="space-y-4">
              {progressSteps.map((step, index) => {
                const Icon = step.icon;
                const isActive = index === currentStep;
                const isCompleted = index < currentStep && isAnalyzing;

                return (
                  <div
                    key={index}
                    className={cn(
                      "flex items-start gap-4 p-4 rounded-lg transition-all duration-500",
                      isActive &&
                        "bg-[#FF8C00]/10 border border-[#FF8C00]/30 scale-105",
                      !isActive && "bg-zinc-900/30 border border-zinc-800",
                    )}
                  >
                    {/* Icon */}
                    <div
                      className={cn(
                        "size-10 rounded-lg flex items-center justify-center flex-shrink-0 transition-all duration-300",
                        isActive &&
                          "bg-gradient-to-br from-[#FF8C00] to-orange-600 shadow-lg shadow-[#FF8C00]/30",
                        isCompleted && "bg-green-500/20",
                        !isActive && !isCompleted && "bg-zinc-800",
                      )}
                    >
                      {isActive && (
                        <Loader2 className="size-5 text-white animate-spin" />
                      )}
                      {isCompleted && (
                        <CheckCircle2 className="size-5 text-green-400" />
                      )}
                      {!isActive && !isCompleted && (
                        <Icon className="size-5 text-gray-500" />
                      )}
                    </div>

                    {/* Content */}
                    <div className="flex-1">
                      <h4
                        className={cn(
                          "font-semibold mb-1 transition-colors",
                          isActive && "text-[#FF8C00]",
                          isCompleted && "text-green-400",
                          !isActive && !isCompleted && "text-gray-400",
                        )}
                      >
                        {step.label}
                      </h4>
                      <p
                        className={cn(
                          "text-sm transition-colors",
                          isActive && "text-gray-300",
                          !isActive && "text-gray-500",
                        )}
                      >
                        {step.description}
                      </p>
                    </div>

                    {/* Status Indicator */}
                    {isActive && (
                      <div className="flex items-center gap-1">
                        <div className="size-2 rounded-full bg-[#FF8C00] animate-pulse" />
                        <div
                          className="size-2 rounded-full bg-[#FF8C00] animate-pulse"
                          style={{ animationDelay: "0.2s" }}
                        />
                        <div
                          className="size-2 rounded-full bg-[#FF8C00] animate-pulse"
                          style={{ animationDelay: "0.4s" }}
                        />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Footer Tip */}
            <div className="mt-6 p-4 rounded-lg bg-blue-500/5 border border-blue-500/20">
              <div className="flex items-start gap-3">
                <Brain className="size-5 text-blue-400 mt-0.5 flex-shrink-0" />
                <div>
                  <p className="text-sm text-gray-300">
                    <span className="font-semibold text-blue-400">
                      Pro Tip:
                    </span>{" "}
                    The AI is learning your business voice. Every edit you make
                    helps it improve future suggestions!
                  </p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Empty state - before analysis
  return (
    <div className="flex-1 flex items-center justify-center p-8">
      <Card className="max-w-2xl w-full border-[#FF8C00]/20 bg-gradient-to-br from-[#0B0B0F] to-zinc-900/50">
        <CardContent className="p-12">
          {/* Icon */}
          <div className="text-center mb-8">
            <div className="size-24 mx-auto mb-6 rounded-2xl bg-gradient-to-br from-[#FF8C00] to-orange-600 flex items-center justify-center shadow-2xl shadow-[#FF8C00]/30">
              <Sparkles className="size-12 text-white" />
            </div>
            <h2 className="text-3xl font-bold mb-3">
              Welcome to Your AI Assistant
            </h2>
            <p className="text-lg text-muted-foreground max-w-md mx-auto">
              Let's analyze{" "}
              <span className="text-[#FF8C00] font-semibold">
                {locationName}
              </span>{" "}
              and create personalized AI suggestions for you
            </p>
          </div>

          {/* Features Preview */}
          <div className="grid md:grid-cols-3 gap-4 mb-8">
            <div className="p-4 rounded-lg bg-zinc-900/50 border border-zinc-800 text-center">
              <div className="size-12 mx-auto mb-3 rounded-lg bg-blue-500/10 flex items-center justify-center">
                <MessageCircle className="size-6 text-blue-400" />
              </div>
              <h4 className="font-semibold mb-1">Smart Replies</h4>
              <p className="text-xs text-muted-foreground">
                AI-generated responses for your reviews
              </p>
            </div>

            <div className="p-4 rounded-lg bg-zinc-900/50 border border-zinc-800 text-center">
              <div className="size-12 mx-auto mb-3 rounded-lg bg-purple-500/10 flex items-center justify-center">
                <FileText className="size-6 text-purple-400" />
              </div>
              <h4 className="font-semibold mb-1">Post Ideas</h4>
              <p className="text-xs text-muted-foreground">
                Engaging content suggestions
              </p>
            </div>

            <div className="p-4 rounded-lg bg-zinc-900/50 border border-zinc-800 text-center">
              <div className="size-12 mx-auto mb-3 rounded-lg bg-green-500/10 flex items-center justify-center">
                <TrendingUp className="size-6 text-green-400" />
              </div>
              <h4 className="font-semibold mb-1">Daily Insights</h4>
              <p className="text-xs text-muted-foreground">
                Track performance metrics
              </p>
            </div>
          </div>

          {/* CTA Button */}
          <div className="text-center">
            <Button
              onClick={onStartAnalysis}
              size="lg"
              className="bg-gradient-to-r from-[#FF8C00] to-orange-600 hover:from-[#FF8C00]/90 hover:to-orange-600/90 text-white font-semibold px-8 py-6 text-lg shadow-xl shadow-[#FF8C00]/30 hover:shadow-2xl hover:shadow-[#FF8C00]/40 transition-all duration-300 hover:scale-105"
            >
              <Zap className="size-6 mr-3" />
              Start AI Analysis
              <Sparkles className="size-5 ml-3" />
            </Button>
            <p className="text-sm text-muted-foreground mt-4">
              This will take about 30 seconds
            </p>
          </div>

          {/* Trust Badge */}
          <div className="mt-8 pt-8 border-t border-zinc-800">
            <div className="flex items-center justify-center gap-2 text-sm text-gray-400">
              <CheckCircle2 className="size-4 text-green-400" />
              <span>
                Your data is secure • Analysis runs in real-time • No daily
                limits
              </span>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
