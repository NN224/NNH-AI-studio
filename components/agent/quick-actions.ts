export interface QuickActionsState {
  negativeUnreplied?: number;
  pendingReplies?: number;
  daysSinceLastPost?: number | null;
  rating?: number;
  totalReviews?: number;
  positiveUnreplied?: number;
  neutralUnreplied?: number;
  newReviewsThisWeek?: number;
}

export type QuickActionId =
  | "reply_unhappy"
  | "draft_replies"
  | "weekend_post"
  | "week_performance"
  | "guest_complaints";

export interface QuickAction {
  id: QuickActionId;
  label: string;
  prompt: string;
  iconName: "unhappy" | "replies" | "post" | "performance" | "complaints";
  count?: number;
}

export type QuickActionTranslator = (
  key: string,
  params?: Record<string, number | string>,
) => string;

/**
 * Pure function to build context-aware quick actions for the AI Assistant.
 *
 * Rules:
 * - negative unreplied > 0 -> 'Reply to {n} unhappy guests'
 * - else pending > 0 -> 'Draft replies for {n} reviews'
 * - days since last post >= 7 -> 'Write a post for this weekend'
 * - always 'How did this week go?' (uses performance)
 * - always 'What are guests complaining about?' (patterns)
 * - never show an action whose count is 0
 * - at most 4 actions
 */
export function buildQuickActions(
  state: QuickActionsState,
  t?: QuickActionTranslator,
): QuickAction[] {
  const actions: QuickAction[] = [];
  const negative = Math.max(0, state.negativeUnreplied ?? 0);
  const pending = Math.max(0, state.pendingReplies ?? 0);
  const daysSincePost = state.daysSinceLastPost;

  // 1. Reply to negative reviews first; if none, draft replies for pending
  if (negative > 0) {
    actions.push({
      id: "reply_unhappy",
      label: t
        ? t("action_reply_unhappy", { count: negative })
        : `Reply to ${negative} unhappy ${negative === 1 ? "guest" : "guests"}`,
      prompt: t
        ? t("prompt_reply_unhappy", { count: negative })
        : `Help me reply to the ${negative} unhappy ${negative === 1 ? "guest" : "guests"}`,
      iconName: "unhappy",
      count: negative,
    });
  } else if (pending > 0) {
    actions.push({
      id: "draft_replies",
      label: t
        ? t("action_draft_replies", { count: pending })
        : `Draft replies for ${pending} ${pending === 1 ? "review" : "reviews"}`,
      prompt: t
        ? t("prompt_draft_replies", { count: pending })
        : `Draft replies for all ${pending} pending reviews`,
      iconName: "replies",
      count: pending,
    });
  }

  // 2. Write a post if last post was 7 or more days ago
  if (
    daysSincePost !== null &&
    daysSincePost !== undefined &&
    daysSincePost >= 7
  ) {
    actions.push({
      id: "weekend_post",
      label: t ? t("action_weekend_post") : "Write a post for this weekend",
      prompt: t ? t("prompt_weekend_post") : "Write a post for this weekend",
      iconName: "post",
    });
  }

  // 3. Always: Performance summary
  actions.push({
    id: "week_performance",
    label: t ? t("action_week_performance") : "How did this week go?",
    prompt: t ? t("prompt_week_performance") : "How did this week go?",
    iconName: "performance",
  });

  // 4. Always: Pattern analysis of guest complaints
  actions.push({
    id: "guest_complaints",
    label: t
      ? t("action_guest_complaints")
      : "What are guests complaining about?",
    prompt: t
      ? t("prompt_guest_complaints")
      : "What are guests complaining about?",
    iconName: "complaints",
  });

  // Cap at 4 actions
  return actions.slice(0, 4);
}
