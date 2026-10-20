"use client";

import React, { useState, useRef } from "react";
import { useTranslations } from "next-intl";
import {
  Send,
  ChevronRight,
  Lock,
  MessageSquare,
  Sparkles,
  BarChart3,
  AlertCircle,
  AlertTriangle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import {
  buildQuickActions,
  type QuickActionsState,
  type QuickAction,
} from "./quick-actions";

export interface LocationStats {
  rating: number;
  totalReviews: number;
  pendingReplies: number;
  ratingChange: number;
  positiveUnreplied: number;
  negativeUnreplied: number;
  neutralUnreplied: number;
  newReviewsThisWeek: number;
  daysSinceLastPost?: number | null;
}

interface EmptyChatStateProps {
  stats?: LocationStats | null;
  locationName?: string;
  activeTab?: string;
  onSuggestedPrompt?: (prompt: string) => void;
  /** Extra lock from the caller; the monthly chat quota is checked here as well */
  upgradeRequired?: boolean;
  showInput?: boolean;
}

function getActionIcon(iconName: QuickAction["iconName"]): React.JSX.Element {
  switch (iconName) {
    case "unhappy":
      return <AlertTriangle className="size-5 text-red-400" />;
    case "replies":
      return <MessageSquare className="size-5 text-primary" />;
    case "post":
      return <Sparkles className="size-5 text-amber-400" />;
    case "performance":
      return <BarChart3 className="size-5 text-blue-400" />;
    case "complaints":
      return <AlertCircle className="size-5 text-orange-400" />;
    default:
      return <Sparkles className="size-5 text-primary" />;
  }
}

function getActionColor(iconName: QuickAction["iconName"]): string {
  switch (iconName) {
    case "unhappy":
      return "bg-red-500/15";
    case "replies":
      return "bg-primary/15";
    case "post":
      return "bg-amber-500/15";
    case "performance":
      return "bg-blue-500/15";
    case "complaints":
      return "bg-orange-500/15";
    default:
      return "bg-primary/15";
  }
}

export function EmptyChatState({
  stats = null,
  locationName = "",
  onSuggestedPrompt,
  upgradeRequired = false,
  showInput = false,
}: EmptyChatStateProps): React.JSX.Element {
  const tAgent = useTranslations("agent");
  const [standaloneMessage, setStandaloneMessage] = useState("");
  const inputRef = useRef<HTMLTextAreaElement>(null);

  const name = locationName.trim();
  const rating = Number(stats?.rating ?? 0).toFixed(1);
  const total = Number(stats?.totalReviews ?? 0);
  const pending = Number(stats?.pendingReplies ?? 0);

  // Greeting: one short line with real context (no "Hey! I noticed you're on the AI Assistant page")
  const greeting =
    total === 0
      ? tAgent("greeting_no_reviews", { name })
      : pending > 0
        ? name !== ""
          ? tAgent("greeting_with_pending", { name, rating, total, pending })
          : tAgent("greeting_no_name_with_pending", { rating, total, pending })
        : name !== ""
          ? tAgent("greeting_all_replied", { name, rating, total })
          : tAgent("greeting_no_name_all_replied", { rating, total });

  const quickActionsState: QuickActionsState = {
    negativeUnreplied: stats?.negativeUnreplied,
    pendingReplies: stats?.pendingReplies,
    daysSinceLastPost: stats?.daysSinceLastPost,
    rating: stats?.rating,
    totalReviews: stats?.totalReviews,
  };

  const actions = buildQuickActions(quickActionsState, (key, params) =>
    tAgent(key, params),
  );

  const handleStandaloneSubmit = (): void => {
    if (!standaloneMessage.trim()) return;
    onSuggestedPrompt?.(standaloneMessage);
    setStandaloneMessage("");
  };

  return (
    <div className="flex flex-col h-full">
      {/* Chat Area */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {/* Real-context Greeting */}
        <div>
          <div className="bg-zinc-950/40 backdrop-blur-xl border border-brand/20 rounded-3xl p-5 transition-all duration-300 shadow-2xl relative overflow-hidden group">
            <div className="absolute inset-0 bg-gradient-to-br from-brand/5 to-orange-600/5 opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
            <p
              dir="auto"
              className="text-zinc-200 text-sm font-medium leading-relaxed"
            >
              {greeting}
            </p>
          </div>
          <span className="text-muted-foreground/50 text-xs mt-2 block px-1">
            {tAgent("just_now")}
          </span>
        </div>

        {/* Quick Actions */}
        <div className="space-y-3">
          <p className="text-muted-foreground text-xs uppercase tracking-wider px-1 font-medium">
            {tAgent("quick_actions")}
          </p>

          <div className="grid gap-2">
            {actions.map((action) => {
              if (upgradeRequired) {
                return (
                  <button
                    key={action.id}
                    type="button"
                    disabled
                    aria-disabled="true"
                    aria-label={action.label}
                    className="w-full flex items-center gap-3 p-3 bg-zinc-900/40 rounded-2xl opacity-60 cursor-not-allowed text-start"
                  >
                    <div
                      className={cn(
                        "size-10 rounded-xl flex items-center justify-center shrink-0 relative",
                        getActionColor(action.iconName),
                      )}
                    >
                      {getActionIcon(action.iconName)}
                      <div className="absolute -bottom-1 -end-1 size-5 bg-zinc-800 rounded-full flex items-center justify-center border border-zinc-700">
                        <Lock className="size-2.5 text-zinc-400" />
                      </div>
                    </div>
                    <div className="flex-1 min-w-0">
                      <p
                        dir="auto"
                        className="text-zinc-500 text-sm font-medium truncate"
                      >
                        {action.label}
                      </p>
                    </div>
                    <Lock className="size-4 text-zinc-600 shrink-0" />
                  </button>
                );
              }

              return (
                <button
                  key={action.id}
                  type="button"
                  onClick={() => onSuggestedPrompt?.(action.prompt)}
                  aria-label={action.label}
                  className="w-full flex items-center gap-3 p-3 bg-zinc-950/40 backdrop-blur-md border border-white/5 hover:border-brand/30 hover:bg-zinc-900/60 rounded-2xl transition-all duration-300 hover:scale-[1.01] text-start group shadow-lg"
                >
                  <div
                    className={cn(
                      "size-10 rounded-xl flex items-center justify-center shrink-0",
                      getActionColor(action.iconName),
                    )}
                  >
                    {getActionIcon(action.iconName)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p
                      dir="auto"
                      className="text-foreground text-sm font-medium truncate"
                    >
                      {action.label}
                    </p>
                  </div>
                  <ChevronRight className="size-4 text-muted-foreground group-hover:text-primary shrink-0 transition-colors rtl:rotate-180" />
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Optional Standalone Input for callers rendering EmptyChatState outside ChatInterface */}
      {showInput && (
        <div className="shrink-0 p-4 border-t border-white/5 bg-zinc-900/20">
          <div className="flex gap-2 relative group">
            <div className="absolute -inset-1 bg-gradient-to-r from-brand/20 to-orange-600/20 rounded-xl blur opacity-0 group-focus-within:opacity-100 transition duration-500 pointer-events-none" />
            <Textarea
              ref={inputRef}
              dir="auto"
              value={standaloneMessage}
              onChange={(e) => setStandaloneMessage(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  handleStandaloneSubmit();
                }
              }}
              placeholder={tAgent("ask_anything")}
              disabled={upgradeRequired}
              aria-label={tAgent("ask_anything")}
              className="relative min-h-[60px] resize-none bg-zinc-900/50 border-white/10 focus:border-brand/50 transition-all duration-300"
            />
            <Button
              type="button"
              size="icon"
              onClick={handleStandaloneSubmit}
              disabled={!standaloneMessage.trim() || upgradeRequired}
              aria-label={tAgent("ask_anything")}
              className="shrink-0 self-end bg-gradient-to-r from-brand to-orange-600 hover:from-brand/90 hover:to-orange-600/90 rounded-xl h-10 w-10"
            >
              <Send className="size-4" />
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
