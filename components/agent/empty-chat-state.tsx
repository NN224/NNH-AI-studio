"use client";

import React from "react";
import { useTranslations } from "next-intl";
import {
  AlertTriangle,
  BarChart3,
  Clock,
  MessageSquare,
  MessageSquareWarning,
  PenLine,
  type LucideIcon,
} from "lucide-react";
import { LocalizedLink as Link } from "@/components/i18n/localized-link";
import { buildQuickActions, type QuickActionsState } from "./quick-actions";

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
  /** Kept for callers; the empty state looks the same on every tab. */
  activeTab?: string;
  onSuggestedPrompt?: (prompt: string) => void;
  upgradeRequired?: boolean;
  /** Kept for callers; the composer always lives in ChatInterface. */
  showInput?: boolean;
}

interface Suggestion {
  id: string;
  title: string;
  description: string;
  prompt: string;
  Icon: LucideIcon;
}

const MAX_SUGGESTIONS = 4;

export function EmptyChatState({
  stats = null,
  locationName = "",
  onSuggestedPrompt,
  upgradeRequired = false,
}: EmptyChatStateProps): React.JSX.Element {
  const tAgent = useTranslations("agent");

  const name = locationName.trim();
  const rating = Number(stats?.rating ?? 0).toFixed(1);
  const total = Number(stats?.totalReviews ?? 0);
  const pending = Number(stats?.pendingReplies ?? 0);

  // The heading already names the venue, so the stats line uses the no-name wording.
  const summary =
    total === 0
      ? null
      : pending > 0
        ? tAgent("greeting_no_name_with_pending", { rating, total, pending })
        : tAgent("greeting_no_name_all_replied", { rating, total });

  const quickActionsState: QuickActionsState = {
    negativeUnreplied: stats?.negativeUnreplied,
    pendingReplies: stats?.pendingReplies,
    daysSinceLastPost: stats?.daysSinceLastPost,
    rating: stats?.rating,
    totalReviews: stats?.totalReviews,
  };
  const contextActions = buildQuickActions(quickActionsState, (key, params) =>
    tAgent(key, params),
  );

  const capability = (key: "reviews" | "post" | "hours" | "numbers" | "complaints", Icon: LucideIcon): Suggestion => ({
    id: key,
    title: tAgent(`capability_${key}_title`),
    description: tAgent(`capability_${key}_desc`),
    prompt: tAgent(`capability_${key}_prompt`),
    Icon,
  });

  // What needs doing at this venue right now comes first, then what the assistant can do in general.
  const suggestions: Suggestion[] = [];
  const replyAction = contextActions.find(
    (a) => a.id === "reply_unhappy" || a.id === "draft_replies",
  );
  if (replyAction !== undefined) {
    suggestions.push({
      id: replyAction.id,
      title: replyAction.label,
      description: tAgent("capability_reviews_desc"),
      prompt: replyAction.prompt,
      Icon: replyAction.id === "reply_unhappy" ? AlertTriangle : MessageSquare,
    });
  }
  const postAction = contextActions.find((a) => a.id === "weekend_post");
  if (postAction !== undefined) {
    suggestions.push({
      id: postAction.id,
      title: postAction.label,
      description: tAgent("capability_post_desc"),
      prompt: postAction.prompt,
      Icon: PenLine,
    });
  }
  const general: Suggestion[] = [
    ...(replyAction === undefined ? [capability("reviews", MessageSquare)] : []),
    ...(postAction === undefined ? [capability("post", PenLine)] : []),
    capability("hours", Clock),
    capability("numbers", BarChart3),
    capability("complaints", MessageSquareWarning),
  ];
  for (const item of general) {
    if (suggestions.length >= MAX_SUGGESTIONS) break;
    suggestions.push(item);
  }

  return (
    <div className="flex flex-1 flex-col items-center justify-center px-4 py-10">
      <div className="w-full max-w-2xl">
        <h2
          dir="auto"
          className="text-center text-2xl font-semibold text-white text-balance"
        >
          {name !== ""
            ? tAgent("empty_title", { name })
            : tAgent("empty_title_no_name")}
        </h2>
        {summary !== null && (
          <p dir="auto" className="mt-2 text-center text-sm text-zinc-400">
            {summary}
          </p>
        )}

        <div className="mt-8 grid gap-2 sm:grid-cols-2">
          {suggestions.map(({ id, title, description, prompt, Icon }) => (
            <button
              key={id}
              type="button"
              disabled={upgradeRequired}
              onClick={() => onSuggestedPrompt?.(prompt)}
              className="flex items-start gap-3 rounded-xl border border-zinc-800 bg-zinc-900/40 px-4 py-3 text-start transition-colors hover:border-zinc-700 hover:bg-zinc-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-500 disabled:pointer-events-none disabled:opacity-50"
            >
              <Icon className="mt-0.5 size-4 shrink-0 text-zinc-400" />
              <span className="min-w-0">
                <span dir="auto" className="block text-sm font-medium text-zinc-200">
                  {title}
                </span>
                <span dir="auto" className="mt-0.5 block text-xs text-zinc-500">
                  {description}
                </span>
              </span>
            </button>
          ))}
        </div>

        {upgradeRequired && (
          <p dir="auto" className="mt-4 text-center text-sm text-zinc-400">
            {tAgent("quota_reached_short")}{" "}
            <Link
              href="/pricing"
              className="font-medium text-zinc-200 underline-offset-4 hover:underline"
            >
              {tAgent("upgrade_for_unlimited")}
            </Link>
          </p>
        )}
      </div>
    </div>
  );
}
