"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import {
  Bot,
  Star,
  TrendingUp,
  TrendingDown,
  Loader2,
  ArrowUp,
  Sparkles,
  Target,
  Trophy,
  Search,
  Lightbulb,
  BarChart3,
  Clock,
  AlertTriangle,
  ArrowRight,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

interface EmptyChatStateProps {
  locationId?: string;
  onSuggestedPrompt?: (prompt: string) => void;
}

interface LocationStats {
  rating: number;
  totalReviews: number;
  pendingReplies: number;
  ratingChange: number;
  positiveUnreplied: number;
  negativeUnreplied: number;
  neutralUnreplied: number;
  newReviewsThisWeek: number;
}

// Quick action buttons (like the second image)
const quickActions = [
  { id: "briefing", icon: BarChart3, label: "Daily Briefing", prompt: "Give me my daily briefing - what's new today and what needs attention?" },
  { id: "priorities", icon: Target, label: "Weekly Priorities", prompt: "What should I focus on this week to improve my business?" },
  { id: "analysis", icon: Trophy, label: "Business Analysis", prompt: "Analyze my business - show me strengths, weaknesses, and recommendations." },
  { id: "insights", icon: Search, label: "Deep Insights", prompt: "What patterns do you see in my reviews? What do customers love and complain about?" },
  { id: "quick-wins", icon: Lightbulb, label: "Quick Wins", prompt: "Give me 3 quick wins I can do right now to improve my business." },
];

// Secondary actions (second row)
const secondaryActions = [
  { id: "monthly", label: "Monthly Report", prompt: "Create a monthly performance report with trends and insights." },
  { id: "quarterly", label: "Quarterly Plan", prompt: "Help me create a quarterly action plan with goals and milestones." },
  { id: "rating", label: "Reach 5 Stars", prompt: "How can I reach and maintain a 5-star rating? What's hurting my rating?" },
];

function useAutoResizeTextarea(minHeight: number, maxHeight: number) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const adjustHeight = useCallback(
    (reset?: boolean) => {
      const textarea = textareaRef.current;
      if (!textarea) return;

      if (reset) {
        textarea.style.height = `${minHeight}px`;
        return;
      }

      textarea.style.height = `${minHeight}px`;
      const newHeight = Math.max(
        minHeight,
        Math.min(textarea.scrollHeight, maxHeight)
      );
      textarea.style.height = `${newHeight}px`;
    },
    [minHeight, maxHeight]
  );

  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = `${minHeight}px`;
    }
  }, [minHeight]);

  return { textareaRef, adjustHeight };
}

export function EmptyChatState({
  locationId,
  onSuggestedPrompt,
}: EmptyChatStateProps) {
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState<LocationStats | null>(null);
  const [message, setMessage] = useState("");

  const { textareaRef, adjustHeight } = useAutoResizeTextarea(56, 150);

  // Fetch location stats
  useEffect(() => {
    async function fetchStats() {
      if (!locationId) {
        setLoading(false);
        return;
      }

      try {
        const response = await fetch(`/api/agent/stats?locationId=${locationId}`);
        if (response.ok) {
          const data = await response.json();
          setStats(data.stats);
        }
      } catch (error) {
        console.error("Failed to fetch stats:", error);
      } finally {
        setLoading(false);
      }
    }

    fetchStats();
  }, [locationId]);

  const handleSubmit = () => {
    if (!message.trim()) return;
    onSuggestedPrompt?.(message);
    setMessage("");
    adjustHeight(true);
  };

  const handlePromptClick = (prompt: string) => {
    onSuggestedPrompt?.(prompt);
  };

  // Generate dynamic alerts based on stats
  const getDynamicAlerts = () => {
    if (!stats) return [];
    
    const alerts = [];
    
    if (stats.negativeUnreplied > 0) {
      alerts.push({
        type: "urgent",
        icon: AlertTriangle,
        message: `${stats.negativeUnreplied} negative review${stats.negativeUnreplied > 1 ? 's' : ''} need response`,
        action: "Handle now",
        prompt: "Show me the negative reviews that need responses and help me handle them professionally",
      });
    }
    
    if (Number(stats.ratingChange) < -0.1) {
      alerts.push({
        type: "warning",
        icon: TrendingDown,
        message: `Rating dropped ${Math.abs(Number(stats.ratingChange)).toFixed(1)} this week`,
        action: "Analyze why",
        prompt: "Why did my rating drop this week? Give me specific reasons and how to fix them",
      });
    }
    
    if (stats.pendingReplies > 5) {
      alerts.push({
        type: "info",
        icon: Clock,
        message: `${stats.pendingReplies} reviews waiting for reply`,
        action: "Catch up",
        prompt: "Help me catch up on my pending review replies efficiently",
      });
    }
    
    return alerts;
  };

  const alerts = getDynamicAlerts();

  return (
    <div className="flex flex-col items-center justify-center h-full w-full px-4">
      <div className="w-full max-w-3xl mx-auto">
        
        {/* Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center size-16 bg-primary/10 rounded-2xl border border-primary/20 mb-4">
            <Bot className="h-8 w-8 text-primary" />
          </div>
          <h1 className="text-2xl font-bold">AI Business Advisor</h1>
          <p className="text-muted-foreground text-sm mt-2">
            Strategic insights, reports, and recommendations for your business
          </p>
        </div>

        {/* Stats Row */}
        {!loading && stats && (
          <div className="flex items-center justify-center gap-6 mb-6 p-4 rounded-xl bg-muted/30 border">
            <div className="text-center">
              <div className="flex items-center justify-center gap-1">
                <Star className="h-4 w-4 fill-yellow-500 text-yellow-500" />
                <span className="text-xl font-bold">
                  {stats.rating ? Number(stats.rating).toFixed(1) : "—"}
                </span>
              </div>
              <p className="text-xs text-muted-foreground">Rating</p>
            </div>
            
            <div className="h-10 w-px bg-border" />
            
            <div className="text-center">
              <span className="text-xl font-bold">{stats.totalReviews || 0}</span>
              <p className="text-xs text-muted-foreground">Reviews</p>
            </div>
            
            <div className="h-10 w-px bg-border" />
            
            <div className="text-center">
              <span className={cn(
                "text-xl font-bold",
                stats.pendingReplies > 0 ? "text-orange-500" : "text-green-500"
              )}>
                {stats.pendingReplies || 0}
              </span>
              <p className="text-xs text-muted-foreground">Pending</p>
            </div>
            
            <div className="h-10 w-px bg-border" />
            
            <div className="text-center">
              <div className={cn(
                "flex items-center justify-center gap-0.5 text-xl font-bold",
                Number(stats.ratingChange) >= 0 ? "text-green-500" : "text-red-500"
              )}>
                {Number(stats.ratingChange) >= 0 ? (
                  <TrendingUp className="h-4 w-4" />
                ) : (
                  <TrendingDown className="h-4 w-4" />
                )}
                <span>
                  {Number(stats.ratingChange) >= 0 ? "+" : ""}
                  {stats.ratingChange ? Number(stats.ratingChange).toFixed(1) : "0"}
                </span>
              </div>
              <p className="text-xs text-muted-foreground">This Week</p>
            </div>
          </div>
        )}

        {/* Loading State */}
        {loading && locationId && (
          <div className="flex items-center justify-center gap-2 text-muted-foreground mb-6">
            <Loader2 className="h-4 w-4 animate-spin" />
            <span className="text-sm">Loading your data...</span>
          </div>
        )}

        {/* Dynamic Alerts */}
        {alerts.length > 0 && (
          <div className="space-y-2 mb-6">
            {alerts.map((alert, index) => (
              <div
                key={index}
                className={cn(
                  "flex items-center justify-between p-3 rounded-lg border",
                  alert.type === "urgent" && "bg-red-500/10 border-red-500/20",
                  alert.type === "warning" && "bg-yellow-500/10 border-yellow-500/20",
                  alert.type === "info" && "bg-blue-500/10 border-blue-500/20"
                )}
              >
                <div className="flex items-center gap-3">
                  <alert.icon className={cn(
                    "h-5 w-5",
                    alert.type === "urgent" && "text-red-500",
                    alert.type === "warning" && "text-yellow-500",
                    alert.type === "info" && "text-blue-500"
                  )} />
                  <span className="text-sm font-medium">{alert.message}</span>
                </div>
                <Button
                  size="sm"
                  variant="ghost"
                  className="gap-1 text-xs"
                  onClick={() => handlePromptClick(alert.prompt)}
                >
                  {alert.action}
                  <ArrowRight className="h-3 w-3" />
                </Button>
              </div>
            ))}
          </div>
        )}

        {/* Input Box */}
        <div className="mb-6">
          <div className="relative rounded-2xl border-2 bg-muted/30 backdrop-blur-sm">
            <Textarea
              ref={textareaRef}
              value={message}
              onChange={(e) => {
                setMessage(e.target.value);
                adjustHeight();
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  handleSubmit();
                }
              }}
              placeholder="Type your request..."
              className={cn(
                "w-full px-5 py-4 pr-14 resize-none border-none",
                "bg-transparent text-base",
                "focus-visible:ring-0 focus-visible:ring-offset-0",
                "placeholder:text-muted-foreground min-h-[56px]"
              )}
              style={{ overflow: "hidden" }}
            />
            
            <div className="absolute right-3 bottom-3">
              <Button
                size="icon"
                className="h-10 w-10 rounded-xl"
                onClick={handleSubmit}
                disabled={!message.trim()}
              >
                <ArrowUp className="h-5 w-5" />
              </Button>
            </div>
          </div>
        </div>

        {/* Quick Actions - Big Buttons */}
        <div className="flex flex-wrap items-center justify-center gap-3 mb-4">
          {quickActions.map((action) => {
            const Icon = action.icon;
            return (
              <Button
                key={action.id}
                variant="outline"
                className="rounded-full h-11 px-5 gap-2.5 text-sm font-medium border-2 hover:bg-muted/50"
                onClick={() => handlePromptClick(action.prompt)}
              >
                <Icon className="h-4 w-4" />
                {action.label}
              </Button>
            );
          })}
        </div>

        {/* Secondary Actions */}
        <div className="flex flex-wrap items-center justify-center gap-3">
          {secondaryActions.map((action) => (
            <Button
              key={action.id}
              variant="outline"
              className="rounded-full h-10 px-5 gap-2 text-sm border-2 hover:bg-muted/50"
              onClick={() => handlePromptClick(action.prompt)}
            >
              {action.label}
            </Button>
          ))}
        </div>

        {/* Pro Tip */}
        <div className="mt-8 text-center">
          <p className="text-xs text-muted-foreground flex items-center justify-center gap-1.5">
            <Sparkles className="h-3 w-3" />
            Strategic advisor for big-picture decisions
          </p>
        </div>
      </div>
    </div>
  );
}
