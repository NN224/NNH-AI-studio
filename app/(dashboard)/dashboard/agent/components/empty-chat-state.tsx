"use client";

import { useState, useEffect } from "react";
import {
  Bot,
  AlertTriangle,
  MessageSquare,
  Star,
  TrendingUp,
  TrendingDown,
  Megaphone,
  BarChart3,
  Rocket,
  Loader2,
  ChevronRight,
  Sparkles,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

interface EmptyChatStateProps {
  locationId?: string;
  onSuggestedPrompt?: (prompt: string) => void;
}

interface UrgentAlert {
  id: string;
  type: string;
  title: string;
  subtitle?: string;
  prompt: string;
  severity: "high" | "medium";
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

// Prompt Categories
const promptCategories = {
  reviews: {
    icon: MessageSquare,
    title: "Reviews",
    prompts: [
      {
        id: "reply_positive",
        label: "Reply to positive reviews",
        prompt: "Help me reply to all my unreplied positive reviews (4-5 stars). Show me what you'll send.",
        dynamic: true,
        dynamicKey: "positiveUnreplied",
      },
      {
        id: "reply_negative",
        label: "Handle negative reviews",
        prompt: "Show me my negative reviews that need responses and help me handle them professionally.",
        dynamic: true,
        dynamicKey: "negativeUnreplied",
      },
      {
        id: "common_complaints",
        label: "What do customers complain about?",
        prompt: "Analyze my reviews and tell me the most common complaints and issues customers mention.",
      },
    ],
  },
  content: {
    icon: Megaphone,
    title: "Content",
    prompts: [
      {
        id: "create_post",
        label: "Create a new post",
        prompt: "Help me create an engaging Google Business post. Ask me what I want to promote.",
      },
      {
        id: "weekly_posts",
        label: "Plan posts for the week",
        prompt: "Create a content plan with 5 post ideas for this week based on my business type.",
      },
      {
        id: "promote_offer",
        label: "Promote a special offer",
        prompt: "Help me create a promotional post for a special offer or discount.",
      },
    ],
  },
  understand: {
    icon: BarChart3,
    title: "Understand",
    prompts: [
      {
        id: "rating_analysis",
        label: "Why did my rating change?",
        prompt: "Analyze my recent reviews and explain why my rating went up or down.",
      },
      {
        id: "customer_love",
        label: "What do customers love?",
        prompt: "What are the things customers praise most about my business?",
      },
      {
        id: "monthly_summary",
        label: "Monthly performance summary",
        prompt: "Give me a summary of my business performance this month - reviews, rating trends, and key insights.",
      },
    ],
  },
  grow: {
    icon: Rocket,
    title: "Grow",
    prompts: [
      {
        id: "get_more_reviews",
        label: "How to get more reviews?",
        prompt: "Give me practical strategies to get more customer reviews for my business.",
      },
      {
        id: "improvement_plan",
        label: "Create improvement plan",
        prompt: "Based on my reviews and performance, create an action plan to improve my rating.",
      },
      {
        id: "competitive_edge",
        label: "What makes me stand out?",
        prompt: "Based on my reviews, what's my competitive advantage? What makes customers choose me?",
      },
    ],
  },
};

export function EmptyChatState({
  locationId,
  onSuggestedPrompt,
}: EmptyChatStateProps) {
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState<LocationStats | null>(null);
  const [urgentAlerts, setUrgentAlerts] = useState<UrgentAlert[]>([]);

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
          
          // Build urgent alerts from stats
          const alerts: UrgentAlert[] = [];
          
          if (data.stats?.negativeUnreplied > 0) {
            alerts.push({
              id: "negative_reviews",
              type: "negative",
              title: `${data.stats.negativeUnreplied} negative review${data.stats.negativeUnreplied > 1 ? "s" : ""} need attention`,
              subtitle: "Respond quickly to protect your reputation",
              prompt: `I have ${data.stats.negativeUnreplied} negative reviews that need responses. Help me handle them professionally.`,
              severity: "high",
            });
          }

          if (data.stats?.ratingChange < -0.1) {
            alerts.push({
              id: "rating_drop",
              type: "rating",
              title: `Rating dropped ${Math.abs(data.stats.ratingChange).toFixed(1)} this week`,
              subtitle: "Let's find out why",
              prompt: "My rating dropped this week. Analyze the recent reviews and tell me what's causing the decline.",
              severity: "high",
            });
          }

          if (data.stats?.pendingReplies > 10) {
            alerts.push({
              id: "pending_many",
              type: "pending",
              title: `${data.stats.pendingReplies} reviews waiting for reply`,
              subtitle: "Customers appreciate quick responses",
              prompt: `I have ${data.stats.pendingReplies} reviews waiting for replies. Help me catch up efficiently.`,
              severity: "medium",
            });
          }

          setUrgentAlerts(alerts);
        }
      } catch (error) {
        console.error("Failed to fetch stats:", error);
      } finally {
        setLoading(false);
      }
    }

    fetchStats();
  }, [locationId]);

  // Get dynamic label with count
  const getDynamicLabel = (prompt: typeof promptCategories.reviews.prompts[0]) => {
    if (!prompt.dynamic || !stats) return prompt.label;
    
    const count = stats[prompt.dynamicKey as keyof LocationStats];
    if (typeof count === "number" && count > 0) {
      if (prompt.id === "reply_positive") {
        return `Reply to ${count} positive`;
      }
      if (prompt.id === "reply_negative") {
        return `Handle ${count} negative`;
      }
    }
    return prompt.label;
  };

  return (
    <div className="flex flex-col h-full overflow-y-auto">
      <div className="flex-1 p-4 sm:p-6 max-w-4xl mx-auto w-full space-y-6">
        
        {/* Header */}
        <div className="text-center space-y-3 pt-4 pb-2">
          <div className="inline-flex items-center justify-center size-14 bg-primary/10 rounded-2xl border border-primary/20">
            <Bot className="h-7 w-7 text-primary" />
          </div>
          <div>
            <h1 className="text-xl font-bold">How can I help you today?</h1>
            <p className="text-muted-foreground text-sm mt-1">
              Manage reviews, create content, and grow your business
            </p>
          </div>
        </div>

        {/* Stats Cards */}
        {!loading && stats && (
          <div className="grid grid-cols-4 gap-3">
            {/* Rating */}
            <Card>
              <CardContent className="p-3 text-center">
                <div className="flex items-center justify-center gap-1">
                  <Star className="h-4 w-4 fill-yellow-500 text-yellow-500" />
                  <span className="text-xl font-bold">
                    {stats.rating ? Number(stats.rating).toFixed(1) : "—"}
                  </span>
                </div>
                <p className="text-[11px] text-muted-foreground mt-1">Rating</p>
              </CardContent>
            </Card>

            {/* Total Reviews */}
            <Card>
              <CardContent className="p-3 text-center">
                <div className="text-xl font-bold text-blue-600 dark:text-blue-400">
                  {stats.totalReviews || 0}
                </div>
                <p className="text-[11px] text-muted-foreground mt-1">Reviews</p>
              </CardContent>
            </Card>

            {/* Pending */}
            <Card>
              <CardContent className="p-3 text-center">
                <div className="text-xl font-bold text-orange-600 dark:text-orange-400">
                  {stats.pendingReplies || 0}
                </div>
                <p className="text-[11px] text-muted-foreground mt-1">Pending</p>
              </CardContent>
            </Card>

            {/* This Week */}
            <Card>
              <CardContent className="p-3 text-center">
                <div className={cn(
                  "text-xl font-bold flex items-center justify-center gap-0.5",
                  Number(stats.ratingChange) >= 0 
                    ? "text-green-600 dark:text-green-400" 
                    : "text-red-600 dark:text-red-400"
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
                <p className="text-[11px] text-muted-foreground mt-1">This Week</p>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Loading State */}
        {loading && locationId && (
          <div className="flex items-center justify-center py-6 text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin mr-2" />
            <span className="text-sm">Loading...</span>
          </div>
        )}

        {/* Urgent Alerts */}
        {!loading && urgentAlerts.length > 0 && (
          <Card className="border-destructive/50 bg-destructive/5">
            <CardContent className="p-4">
              <div className="flex items-center gap-2 mb-3">
                <AlertTriangle className="h-4 w-4 text-destructive" />
                <span className="font-semibold text-destructive text-sm">Action Needed</span>
              </div>
              <div className="space-y-2">
                {urgentAlerts.map((alert) => (
                  <button
                    key={alert.id}
                    onClick={() => onSuggestedPrompt?.(alert.prompt)}
                    className="w-full p-3 rounded-lg bg-background hover:bg-muted border transition-all text-left group flex items-center justify-between"
                  >
                    <div>
                      <div className="font-medium text-sm flex items-center gap-2">
                        {alert.title}
                        {alert.severity === "high" && (
                          <Badge variant="destructive" className="text-[10px] px-1.5 py-0">
                            Urgent
                          </Badge>
                        )}
                      </div>
                      {alert.subtitle && (
                        <p className="text-xs text-muted-foreground mt-0.5">{alert.subtitle}</p>
                      )}
                    </div>
                    <ChevronRight className="h-4 w-4 text-muted-foreground group-hover:translate-x-0.5 transition-transform" />
                  </button>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Prompt Categories Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {Object.entries(promptCategories).map(([key, category]) => {
            const Icon = category.icon;
            return (
              <Card key={key}>
                <CardContent className="p-4">
                  <div className="flex items-center gap-2 mb-3">
                    <Icon className="h-4 w-4 text-primary" />
                    <span className="font-semibold text-sm">{category.title}</span>
                  </div>
                  <div className="space-y-1">
                    {category.prompts.map((prompt) => (
                      <button
                        key={prompt.id}
                        onClick={() => onSuggestedPrompt?.(prompt.prompt)}
                        className={cn(
                          "w-full px-3 py-2 rounded-md text-left text-sm transition-all",
                          "hover:bg-muted group flex items-center justify-between"
                        )}
                      >
                        <span className="text-muted-foreground group-hover:text-foreground">
                          {getDynamicLabel(prompt)}
                        </span>
                        <ChevronRight className="h-3 w-3 text-muted-foreground/50 group-hover:text-muted-foreground group-hover:translate-x-0.5 transition-all" />
                      </button>
                    ))}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>

        {/* Custom Question Hint */}
        <div className="text-center pb-4">
          <p className="text-xs text-muted-foreground flex items-center justify-center gap-1.5">
            <Sparkles className="h-3 w-3" />
            Or type any question below
          </p>
        </div>
      </div>
    </div>
  );
}
