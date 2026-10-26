interface Quota {
  remaining: number;
  limit: number;
}

/** Monthly limits shown in the assistant; null means the plan has no limit. */
export interface AssistantQuotas {
  chatLimited: boolean;
  replies: Quota | null;
  posts: Quota | null;
}

type StarterCostKey =
  | "starter_cost_message"
  | "starter_cost_reply"
  | "starter_cost_post";

const REPLY_STARTERS = new Set(["reply_unhappy", "draft_replies", "reviews"]);
const POST_STARTERS = new Set(["weekend_post", "post"]);

/**
 * What a starter spends, from the real rules: every chat message counts one;
 * several reply wordings count one AI reply; each approved post counts one
 * monthly post. Null when the plan has no chat limit (nothing to tell).
 */
export function starterCostKey(
  id: string,
  quotas: AssistantQuotas,
): StarterCostKey | null {
  if (!quotas.chatLimited) return null;
  if (REPLY_STARTERS.has(id) && quotas.replies !== null) {
    return "starter_cost_reply";
  }
  if (POST_STARTERS.has(id) && quotas.posts !== null) {
    return "starter_cost_post";
  }
  return "starter_cost_message";
}
