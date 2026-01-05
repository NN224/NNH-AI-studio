"use client";

import { useState, useEffect, useRef } from "react";
import {
  Loader2,
  Send,
  ChevronRight,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface EmptyChatStateProps {
  locationId?: string;
  activeTab?: string;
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

// Tab display names
const TAB_NAMES: Record<string, string> = {
  overview: "Overview",
  reviews: "Reviews",
  "brand-dna": "Brand DNA",
  media: "Media",
  profile: "Profile",
  hours: "Hours",
  settings: "Settings",
  attributes: "Attributes",
  posts: "Posts",
};

// Quick Actions with descriptions - matching the HTML design
const getActions = (activeTab: string, stats: LocationStats | null) => {
  const contextActions: Record<string, Array<{
    emoji: string;
    color: string;
    label: string;
    description: string;
    prompt: string;
  }>> = {
    media: [
      { emoji: "📸", color: "bg-blue-500/15", label: "Analyze Photos", description: "Review your media quality", prompt: "Analyze my photos - what's working and what should I improve?" },
      { emoji: "💡", color: "bg-amber-500/15", label: "Photo Ideas", description: "Get recommendations", prompt: "What types of photos should I add to attract more customers?" },
      { emoji: "📊", color: "bg-emerald-500/15", label: "Compare Media", description: "vs competitors", prompt: "How does my media compare to similar businesses?" },
    ],
    reviews: [
      { emoji: "✨", color: "bg-primary/15", label: "Auto-Reply", description: `Reply to ${stats?.pendingReplies || 0} pending reviews`, prompt: "Help me draft replies to pending reviews" },
      { emoji: "📊", color: "bg-blue-500/15", label: "Sentiment Analysis", description: `Analyze ${stats?.totalReviews || 0} reviews`, prompt: "Analyze the sentiment of my reviews" },
      { emoji: "📝", color: "bg-emerald-500/15", label: "Weekly Summary", description: "Generate detailed report", prompt: "Generate a weekly summary of my reviews" },
      { emoji: "💡", color: "bg-amber-500/15", label: "Improvement Tips", description: "Based on customer feedback", prompt: "What are customers complaining about most?" },
    ],
    "brand-dna": [
      { emoji: "✨", color: "bg-primary/15", label: "Brand Voice", description: "Improve your tone", prompt: "How can I improve my brand voice?" },
      { emoji: "📝", color: "bg-emerald-500/15", label: "Response Templates", description: "Generate on-brand replies", prompt: "Generate on-brand response templates" },
      { emoji: "🎯", color: "bg-blue-500/15", label: "Brand Consistency", description: "Check all responses", prompt: "Check my brand consistency across responses" },
    ],
    profile: [
      { emoji: "📝", color: "bg-primary/15", label: "Optimize Description", description: "Improve your bio", prompt: "Help me optimize my business description" },
      { emoji: "🔍", color: "bg-amber-500/15", label: "Missing Info", description: "Find gaps in profile", prompt: "What important info am I missing in my profile?" },
      { emoji: "📈", color: "bg-emerald-500/15", label: "SEO Tips", description: "Improve visibility", prompt: "How can I improve my profile for better SEO?" },
    ],
    hours: [
      { emoji: "⏰", color: "bg-blue-500/15", label: "Optimize Hours", description: "Best times to open", prompt: "Are my business hours optimal for my customers?" },
      { emoji: "🎉", color: "bg-primary/15", label: "Special Hours", description: "Set holiday hours", prompt: "Help me set up special hours for holidays" },
      { emoji: "📊", color: "bg-amber-500/15", label: "Peak Times", description: "Analyze busy periods", prompt: "When are my peak customer times?" },
    ],
    settings: [
      { emoji: "⚙️", color: "bg-zinc-500/15", label: "Review Settings", description: "Check configuration", prompt: "Review my current settings and suggest improvements" },
      { emoji: "💡", color: "bg-amber-500/15", label: "Best Practices", description: "Industry standards", prompt: "What are the best practices for my business type?" },
    ],
    overview: [
      { emoji: "📊", color: "bg-blue-500/15", label: "Daily Briefing", description: "What's new today", prompt: "Give me my daily briefing - what's new and what needs attention?" },
      { emoji: "🎯", color: "bg-primary/15", label: "Weekly Priorities", description: "Focus areas this week", prompt: "What should I focus on this week to improve my business?" },
      { emoji: "⚡", color: "bg-amber-500/15", label: "Quick Wins", description: "3 things to do now", prompt: "Give me 3 quick wins I can do right now" },
      { emoji: "⭐", color: "bg-emerald-500/15", label: "Improve Rating", description: "Boost your score", prompt: "How can I improve and maintain a better rating?" },
    ],
  };

  return contextActions[activeTab] || contextActions.overview;
};

export function EmptyChatState({
  locationId,
  activeTab = "overview",
  onSuggestedPrompt,
}: EmptyChatStateProps) {
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState<LocationStats | null>(null);
  const [message, setMessage] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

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
  };

  const handlePromptClick = (prompt: string) => {
    onSuggestedPrompt?.(prompt);
  };

  const actions = getActions(activeTab, stats);
  const tabName = TAB_NAMES[activeTab] || "Overview";

  return (
    <div className="flex flex-col h-full">
      {/* Chat Area */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {/* AI Welcome Message - Glass Card */}
        <div>
          <div className="bg-zinc-900/40 backdrop-blur-sm border border-white/10 rounded-3xl p-5 transition-all duration-300 hover:shadow-[0_0_30px_rgba(124,58,237,0.1)]">
            <p className="text-zinc-200 text-sm leading-relaxed">
              Hey! 👋 I noticed you&apos;re on the <span className="text-primary font-medium">{tabName}</span> page.
            </p>
            {stats && stats.pendingReplies > 0 && activeTab === "reviews" && (
              <p className="text-muted-foreground text-sm mt-2 leading-relaxed">
                You have <span className="text-amber-400 font-semibold">{stats.pendingReplies} reviews</span> waiting for replies. Would you like me to help?
              </p>
            )}
            {stats && activeTab === "overview" && (
              <p className="text-muted-foreground text-sm mt-2 leading-relaxed">
                Your rating is <span className="text-amber-400 font-semibold">{Number(stats.rating).toFixed(1)} ⭐</span> with {stats.totalReviews} reviews.
              </p>
            )}
            {activeTab === "media" && (
              <p className="text-muted-foreground text-sm mt-2 leading-relaxed">
                I can help you analyze and improve your business photos.
              </p>
            )}
            {activeTab === "brand-dna" && (
              <p className="text-muted-foreground text-sm mt-2 leading-relaxed">
                Let me help you define and maintain your brand voice.
              </p>
            )}
          </div>
          <span className="text-muted-foreground/50 text-xs mt-2 block px-1">Just now</span>
        </div>

        {/* Quick Actions */}
        <div className="space-y-3">
          <p className="text-muted-foreground text-xs uppercase tracking-wider px-1 font-medium">Quick Actions</p>
          
          {loading ? (
            <div className="flex items-center justify-center gap-2 py-8">
              <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
              <span className="text-sm text-muted-foreground">Loading...</span>
            </div>
          ) : (
            <div className="grid gap-2">
              {actions.map((action, index) => (
                <button
                  key={index}
                  onClick={() => handlePromptClick(action.prompt)}
                  className="w-full flex items-center gap-3 p-3 bg-zinc-900/60 hover:bg-zinc-800/80 rounded-2xl transition-all duration-300 hover:scale-[1.02] text-left group"
                >
                  <div className={cn("w-10 h-10 rounded-xl flex items-center justify-center shrink-0 bg-primary/10", action.color)}>
                    <span className="text-lg">{action.emoji}</span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-foreground text-sm font-medium">{action.label}</p>
                    <p className="text-muted-foreground text-xs">{action.description}</p>
                  </div>
                  <ChevronRight className="w-4 h-4 text-muted-foreground group-hover:text-primary shrink-0 transition-colors" />
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Floating Input */}
      <div className="shrink-0 p-4">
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
            placeholder="Ask me anything..."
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
          AI can make mistakes. Please check important info.
        </p>
      </div>
    </div>
  );
}
