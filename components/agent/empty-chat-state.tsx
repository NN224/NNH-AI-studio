"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { useTranslations } from "next-intl";
import {
  Loader2,
  Send,
  ChevronRight,
  Lock,
  Crown,
  Sparkles,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { getAgentStatsAction } from "@/app/actions/analytics";
import Link from "next/link";

interface EmptyChatStateProps {
  locationId?: string;
  activeTab?: string;
  onSuggestedPrompt?: (prompt: string) => void;
  upgradeRequired?: boolean;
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

// Tab keys for translations
const TAB_KEYS: Record<string, string> = {
  overview: "tab_overview",
  reviews: "tab_reviews",
  "brand-dna": "tab_brand_dna",
  media: "tab_media",
  profile: "tab_profile",
  hours: "tab_hours",
  settings: "tab_settings",
  attributes: "tab_attributes",
  posts: "tab_posts",
};

// Quick Actions with translation keys - matching the HTML design
interface ActionConfig {
  emoji: string;
  color: string;
  labelKey: string;
  descriptionKey: string;
  promptKey: string;
  descriptionParams?: Record<string, number>;
}

const getActions = (
  activeTab: string,
  stats: LocationStats | null,
): ActionConfig[] => {
  const contextActions: Record<string, ActionConfig[]> = {
    media: [
      {
        emoji: "📸",
        color: "bg-blue-500/15",
        labelKey: "action_analyze_photos",
        descriptionKey: "action_analyze_photos_desc",
        promptKey: "prompt_analyze_photos",
      },
      {
        emoji: "💡",
        color: "bg-amber-500/15",
        labelKey: "action_photo_ideas",
        descriptionKey: "action_photo_ideas_desc",
        promptKey: "prompt_photo_ideas",
      },
      {
        emoji: "📊",
        color: "bg-emerald-500/15",
        labelKey: "action_compare_media",
        descriptionKey: "action_compare_media_desc",
        promptKey: "prompt_compare_media",
      },
    ],
    reviews: [
      {
        emoji: "✍️",
        color: "bg-primary/15",
        labelKey: "action_reply_pending",
        descriptionKey: "action_reply_pending_desc",
        promptKey: "prompt_reply_pending",
        descriptionParams: { count: stats?.pendingReplies || 0 },
      },
      {
        emoji: "🤬",
        color: "bg-red-500/15",
        labelKey: "action_analyze_negative",
        descriptionKey: "action_analyze_negative_desc",
        promptKey: "prompt_analyze_negative",
      },
      {
        emoji: "⭐",
        color: "bg-emerald-500/15",
        labelKey: "action_thank_five_star",
        descriptionKey: "action_thank_five_star_desc",
        promptKey: "prompt_thank_five_star",
      },
      {
        emoji: "📊",
        color: "bg-blue-500/15",
        labelKey: "action_sentiment",
        descriptionKey: "action_sentiment_desc",
        promptKey: "prompt_sentiment",
        descriptionParams: { count: stats?.totalReviews || 0 },
      },
    ],
    "brand-dna": [
      {
        emoji: "✨",
        color: "bg-primary/15",
        labelKey: "action_brand_voice",
        descriptionKey: "action_brand_voice_desc",
        promptKey: "prompt_brand_voice",
      },
      {
        emoji: "📝",
        color: "bg-emerald-500/15",
        labelKey: "action_response_templates",
        descriptionKey: "action_response_templates_desc",
        promptKey: "prompt_response_templates",
      },
      {
        emoji: "🎯",
        color: "bg-blue-500/15",
        labelKey: "action_brand_consistency",
        descriptionKey: "action_brand_consistency_desc",
        promptKey: "prompt_brand_consistency",
      },
    ],
    profile: [
      {
        emoji: "🔍",
        color: "bg-amber-500/15",
        labelKey: "action_audit_profile",
        descriptionKey: "action_audit_profile_desc",
        promptKey: "prompt_audit_profile",
      },
      {
        emoji: "📝",
        color: "bg-primary/15",
        labelKey: "action_optimize_desc",
        descriptionKey: "action_optimize_desc_desc",
        promptKey: "prompt_optimize_desc",
      },
      {
        emoji: "📈",
        color: "bg-emerald-500/15",
        labelKey: "action_seo_tips",
        descriptionKey: "action_seo_tips_desc",
        promptKey: "prompt_seo_tips",
      },
    ],
    hours: [
      {
        emoji: "⏰",
        color: "bg-blue-500/15",
        labelKey: "action_optimize_hours",
        descriptionKey: "action_optimize_hours_desc",
        promptKey: "prompt_optimize_hours",
      },
      {
        emoji: "🎉",
        color: "bg-primary/15",
        labelKey: "action_special_hours",
        descriptionKey: "action_special_hours_desc",
        promptKey: "prompt_special_hours",
      },
      {
        emoji: "📊",
        color: "bg-amber-500/15",
        labelKey: "action_peak_times",
        descriptionKey: "action_peak_times_desc",
        promptKey: "prompt_peak_times",
      },
    ],
    settings: [
      {
        emoji: "⚙️",
        color: "bg-zinc-500/15",
        labelKey: "action_review_settings",
        descriptionKey: "action_review_settings_desc",
        promptKey: "prompt_review_settings",
      },
      {
        emoji: "💡",
        color: "bg-amber-500/15",
        labelKey: "action_best_practices",
        descriptionKey: "action_best_practices_desc",
        promptKey: "prompt_best_practices",
      },
    ],
    overview: [
      {
        emoji: "📊",
        color: "bg-blue-500/15",
        labelKey: "action_daily_briefing",
        descriptionKey: "action_daily_briefing_desc",
        promptKey: "prompt_daily_briefing",
      },
      {
        emoji: "🎯",
        color: "bg-primary/15",
        labelKey: "action_weekly_priorities",
        descriptionKey: "action_weekly_priorities_desc",
        promptKey: "prompt_weekly_priorities",
      },
      {
        emoji: "⚡",
        color: "bg-amber-500/15",
        labelKey: "action_quick_wins",
        descriptionKey: "action_quick_wins_desc",
        promptKey: "prompt_quick_wins",
      },
      {
        emoji: "⭐",
        color: "bg-emerald-500/15",
        labelKey: "action_improve_rating",
        descriptionKey: "action_improve_rating_desc",
        promptKey: "prompt_improve_rating",
      },
    ],
  };

  return contextActions[activeTab] || contextActions.overview;
};

export function EmptyChatState({
  locationId,
  activeTab = "overview",
  onSuggestedPrompt,
  upgradeRequired = false,
}: EmptyChatStateProps) {
  const t = useTranslations("agent");
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState<LocationStats | null>(null);
  const [message, setMessage] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  // Fetch location stats using server action
  const fetchStats = useCallback(async () => {
    if (!locationId) {
      setLoading(false);
      return;
    }

    try {
      const result = await getAgentStatsAction({ locationId });
      if (result.success && result.data) {
        setStats(result.data.stats);
      }
    } catch (error) {
      console.error("Failed to fetch stats:", error);
    } finally {
      setLoading(false);
    }
  }, [locationId]);

  useEffect(() => {
    fetchStats();
  }, [fetchStats]);

  const handleSubmit = () => {
    if (!message.trim()) return;
    onSuggestedPrompt?.(message);
    setMessage("");
  };

  const handlePromptClick = (promptKey: string) => {
    onSuggestedPrompt?.(t(promptKey));
  };

  const actions = getActions(activeTab, stats);
  const tabKey = TAB_KEYS[activeTab] || "tab_overview";
  const tabName = t(tabKey);

  return (
    <div className="flex flex-col h-full">
      {/* Chat Area */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {/* AI Welcome Message - Glass Card */}
        <div>
          <div className="bg-zinc-900/40 backdrop-blur-sm border border-white/10 rounded-3xl p-5 transition-all duration-300 hover:shadow-[0_0_30px_rgba(124,58,237,0.1)]">
            {upgradeRequired ? (
              <>
                <p className="text-zinc-200 text-sm leading-relaxed">
                  {t("welcome_greeting")}{" "}
                  <span className="text-primary font-medium">{tabName}</span>{" "}
                  {t("welcome_page_suffix")}
                </p>
                <p className="text-amber-400/80 text-sm mt-2 leading-relaxed">
                  🔒 AI features require Starter plan or above. Upgrade to
                  unlock smart replies, content generation, and analysis.
                </p>
              </>
            ) : (
              <>
                <p className="text-zinc-200 text-sm leading-relaxed">
                  {t("welcome_greeting")}{" "}
                  <span className="text-primary font-medium">{tabName}</span>{" "}
                  {t("welcome_page_suffix")}
                </p>
                {stats &&
                  stats.pendingReplies > 0 &&
                  activeTab === "reviews" && (
                    <p className="text-muted-foreground text-sm mt-2 leading-relaxed">
                      {t("pending_reviews_message", {
                        count: stats.pendingReplies,
                      })}
                    </p>
                  )}
                {stats && activeTab === "overview" && (
                  <p className="text-muted-foreground text-sm mt-2 leading-relaxed">
                    {t("rating_message", {
                      rating: Number(stats.rating).toFixed(1),
                      count: stats.totalReviews,
                    })}
                  </p>
                )}
                {activeTab === "media" && (
                  <p className="text-muted-foreground text-sm mt-2 leading-relaxed">
                    {t("media_help_message")}
                  </p>
                )}
                {activeTab === "brand-dna" && (
                  <p className="text-muted-foreground text-sm mt-2 leading-relaxed">
                    {t("brand_dna_help_message")}
                  </p>
                )}
              </>
            )}
          </div>
          <span className="text-muted-foreground/50 text-xs mt-2 block px-1">
            {t("just_now")}
          </span>
        </div>

        {/* Quick Actions */}
        <div className="space-y-3">
          <p className="text-muted-foreground text-xs uppercase tracking-wider px-1 font-medium">
            {t("quick_actions")}
          </p>

          {upgradeRequired ? (
            /* Locked State for Free Users */
            <div className="grid gap-2">
              {actions.slice(0, 3).map((action, index) => (
                <div
                  key={index}
                  className="w-full flex items-center gap-3 p-3 bg-zinc-900/40 rounded-2xl opacity-60 cursor-not-allowed"
                >
                  <div
                    className={cn(
                      "w-10 h-10 rounded-xl flex items-center justify-center shrink-0 relative",
                      action.color,
                    )}
                  >
                    <span className="text-lg opacity-50">{action.emoji}</span>
                    <div className="absolute -bottom-1 -right-1 w-5 h-5 bg-zinc-800 rounded-full flex items-center justify-center border border-zinc-700">
                      <Lock className="w-2.5 h-2.5 text-zinc-400" />
                    </div>
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-zinc-500 text-sm font-medium">
                      {t(action.labelKey)}
                    </p>
                    <p className="text-zinc-600 text-xs">
                      {t(action.descriptionKey, action.descriptionParams)}
                    </p>
                  </div>
                  <Lock className="w-4 h-4 text-zinc-600 shrink-0" />
                </div>
              ))}
            </div>
          ) : loading ? (
            <div className="flex items-center justify-center gap-2 py-8">
              <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
              <span className="text-sm text-muted-foreground">
                {t("loading")}
              </span>
            </div>
          ) : (
            <div className="grid gap-2">
              {actions.map((action, index) => (
                <button
                  key={index}
                  onClick={() => handlePromptClick(action.promptKey)}
                  className="w-full flex items-center gap-3 p-3 bg-zinc-900/60 hover:bg-zinc-800/80 rounded-2xl transition-all duration-300 hover:scale-[1.02] text-left group"
                >
                  <div
                    className={cn(
                      "w-10 h-10 rounded-xl flex items-center justify-center shrink-0 bg-primary/10",
                      action.color,
                    )}
                  >
                    <span className="text-lg">{action.emoji}</span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-foreground text-sm font-medium">
                      {t(action.labelKey)}
                    </p>
                    <p className="text-muted-foreground text-xs">
                      {t(action.descriptionKey, action.descriptionParams)}
                    </p>
                  </div>
                  <ChevronRight className="w-4 h-4 text-muted-foreground group-hover:text-primary shrink-0 transition-colors" />
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Floating Input or Upgrade CTA */}
      <div className="shrink-0 p-4">
        {upgradeRequired ? (
          /* Upgrade CTA for Free Users */
          <div className="bg-gradient-to-r from-amber-500/10 to-orange-500/10 border border-amber-500/20 rounded-3xl p-4">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-amber-500/20 flex items-center justify-center shrink-0">
                <Crown className="w-6 h-6 text-amber-400" />
              </div>
              <div className="flex-1 min-w-0">
                <h4 className="text-sm font-semibold text-white">
                  Unlock AI Assistant
                </h4>
                <p className="text-xs text-zinc-400 mt-0.5">
                  Get AI-powered replies, analysis, and smart suggestions
                </p>
              </div>
            </div>
            <Link href="/pricing" className="block mt-3">
              <Button className="w-full bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-white rounded-xl h-10">
                <Sparkles className="w-4 h-4 mr-2" />
                Upgrade to Starter - $19/mo
              </Button>
            </Link>
          </div>
        ) : (
          <>
            <div className="relative flex items-center gap-2 bg-zinc-900/90 backdrop-blur-xl border border-white/10 rounded-3xl p-2 shadow-2xl">
              <input
                ref={inputRef}
                type="text"
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    handleSubmit();
                  }
                }}
                placeholder={t("ask_anything")}
                className="flex-1 bg-transparent border-0 px-3 py-2 text-foreground placeholder-muted-foreground outline-none text-sm"
              />
              <Button
                size="icon"
                onClick={handleSubmit}
                disabled={!message.trim()}
                className="w-9 h-9 bg-primary hover:bg-primary/90 rounded-xl shrink-0"
              >
                <Send className="h-4 w-4" />
              </Button>
            </div>
            <p className="text-[10px] text-muted-foreground text-center mt-2">
              {t("ai_disclaimer")}
            </p>
          </>
        )}
      </div>
    </div>
  );
}
