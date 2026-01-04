"use client";

import { useState, useEffect, useRef } from "react";
import {
  Loader2,
  Send,
  ChevronRight,
  Monitor,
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
  const [isFocused, setIsFocused] = useState(false);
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
      {/* Header */}
      <div className="shrink-0 p-4 border-b border-white/10">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-gradient-to-br from-primary to-purple-600 rounded-xl flex items-center justify-center">
            <Monitor className="w-5 h-5 text-white" />
          </div>
          <div className="flex-1">
            <h3 className="text-white font-semibold text-sm">AI Assistant</h3>
            <div className="flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 bg-green-500 rounded-full" />
              <span className="text-green-400 text-xs">Ready to help</span>
            </div>
          </div>
        </div>
      </div>

      {/* Chat Area */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {/* AI Welcome Message */}
        <div>
          <div className="bg-gradient-to-r from-primary/10 to-purple-500/10 rounded-2xl p-4 border border-primary/20">
            <p className="text-zinc-200 text-sm">
              Hey! 👋 I noticed you&apos;re on the <span className="text-primary font-medium">{tabName}</span> page.
            </p>
            {stats && stats.pendingReplies > 0 && activeTab === "reviews" && (
              <p className="text-zinc-400 text-sm mt-2">
                You have <span className="text-amber-400 font-semibold">{stats.pendingReplies} reviews</span> waiting for replies. Would you like me to help?
              </p>
            )}
            {stats && activeTab === "overview" && (
              <p className="text-zinc-400 text-sm mt-2">
                Your rating is <span className="text-amber-400 font-semibold">{Number(stats.rating).toFixed(1)} ⭐</span> with {stats.totalReviews} reviews.
              </p>
            )}
            {activeTab === "media" && (
              <p className="text-zinc-400 text-sm mt-2">
                I can help you analyze and improve your business photos.
              </p>
            )}
            {activeTab === "brand-dna" && (
              <p className="text-zinc-400 text-sm mt-2">
                Let me help you define and maintain your brand voice.
              </p>
            )}
          </div>
          <span className="text-zinc-600 text-xs mt-1.5 block px-1">Just now</span>
        </div>

        {/* Quick Actions */}
        <div className="space-y-2">
          <p className="text-zinc-500 text-xs uppercase tracking-wider px-1 font-medium">Quick Actions</p>
          
          {loading ? (
            <div className="flex items-center justify-center gap-2 py-8">
              <Loader2 className="h-4 w-4 animate-spin text-zinc-500" />
              <span className="text-sm text-zinc-500">Loading...</span>
            </div>
          ) : (
            <div className="space-y-2">
              {actions.map((action, index) => (
                <button
                  key={index}
                  onClick={() => handlePromptClick(action.prompt)}
                  className="w-full flex items-center gap-3 p-3 bg-zinc-900/50 rounded-xl border border-white/10 hover:border-primary/30 hover:bg-primary/5 transition-all text-left group"
                >
                  <div className={cn("w-9 h-9 rounded-lg flex items-center justify-center shrink-0", action.color)}>
                    <span className="text-lg">{action.emoji}</span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-white text-sm font-medium">{action.label}</p>
                    <p className="text-zinc-500 text-xs">{action.description}</p>
                  </div>
                  <ChevronRight className="w-4 h-4 text-zinc-600 group-hover:text-primary shrink-0 transition-colors" />
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Input */}
      <div className="shrink-0 p-4 border-t border-white/10">
        <div className="flex items-center gap-2">
          <input
            ref={inputRef}
            type="text"
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            onFocus={() => setIsFocused(true)}
            onBlur={() => setIsFocused(false)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                handleSubmit();
              }
            }}
            placeholder="Ask me anything..."
            className={cn(
              "flex-1 bg-zinc-900/50 border rounded-xl px-4 py-2.5 text-white placeholder-zinc-500 outline-none text-sm transition-colors",
              isFocused ? "border-primary/50" : "border-white/10"
            )}
          />
          <Button
            size="icon"
            onClick={handleSubmit}
            disabled={!message.trim()}
            className="w-10 h-10 bg-primary hover:bg-primary/90 rounded-xl shrink-0"
          >
            <Send className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </div>
  );
}
