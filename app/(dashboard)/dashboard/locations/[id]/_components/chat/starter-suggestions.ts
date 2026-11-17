import {
  AlertTriangle,
  BarChart3,
  MessageSquare,
  MessageSquareWarning,
  PenLine,
  SlidersHorizontal,
  type LucideIcon,
} from "lucide-react";
import type { IconChipTone } from "@/components/ui/icon-chip";
import { buildQuickActions, type QuickActionsState } from "./quick-actions";

export interface Suggestion {
  id: string;
  title: string;
  description: string;
  prompt: string;
  Icon: LucideIcon;
  tone: IconChipTone;
}

interface StarterSuggestions {
  /** The single most urgent action ("Needs you now"), or null. */
  urgent: Suggestion | null;
  /** The "Ask" starters, at most four, never repeating the urgent one. */
  starters: Suggestion[];
}

type Translate = (
  key: string,
  params?: Record<string, number | string>,
) => string;

const MAX_STARTERS = 4;

type CapabilityKey = "reviews" | "post" | "profile" | "numbers" | "complaints";

// Same subject, same colour as the rest of the dashboard: reviews amber, posts blue, profile green.
const CAPABILITIES: Record<
  CapabilityKey,
  { Icon: LucideIcon; tone: IconChipTone }
> = {
  reviews: { Icon: MessageSquare, tone: "warning" },
  post: { Icon: PenLine, tone: "info" },
  profile: { Icon: SlidersHorizontal, tone: "success" },
  numbers: { Icon: BarChart3, tone: "brand" },
  complaints: { Icon: MessageSquareWarning, tone: "danger" },
};

const capability = (key: CapabilityKey, t: Translate): Suggestion => ({
  id: key,
  title: t(`capability_${key}_title`),
  description: t(`capability_${key}_desc`),
  prompt: t(`capability_${key}_prompt`),
  ...CAPABILITIES[key],
});

/** What needs doing at this venue right now, then what the assistant can do in general. */
export function buildStarterSuggestions(
  state: QuickActionsState,
  t: Translate,
): StarterSuggestions {
  const actions = buildQuickActions(state, t);
  const reply = actions.find(
    (a) => a.id === "reply_unhappy" || a.id === "draft_replies",
  );
  const post = actions.find((a) => a.id === "weekend_post");

  const replySuggestion: Suggestion | null =
    reply === undefined
      ? null
      : {
          id: reply.id,
          title: reply.label,
          description: t("capability_reviews_desc"),
          prompt: reply.prompt,
          ...(reply.id === "reply_unhappy"
            ? { Icon: AlertTriangle, tone: "danger" as const }
            : CAPABILITIES.reviews),
        };
  const postSuggestion: Suggestion | null =
    post === undefined
      ? null
      : {
          id: post.id,
          title: post.label,
          description: t("capability_post_desc"),
          prompt: post.prompt,
          ...CAPABILITIES.post,
        };

  const urgent = replySuggestion ?? postSuggestion;
  const starters = [
    replySuggestion ?? capability("reviews", t),
    postSuggestion ?? capability("post", t),
    capability("profile", t),
    capability("numbers", t),
    capability("complaints", t),
  ]
    .filter((s) => s.id !== urgent?.id)
    .slice(0, MAX_STARTERS);

  return { urgent, starters };
}
