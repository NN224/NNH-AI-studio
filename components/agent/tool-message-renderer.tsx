"use client";

// components/agent/tool-message-renderer.tsx
// Renders AI messages with Generative UI for tool results

import React, { memo, useMemo } from "react";
import { z } from "zod";
import { MarkdownRenderer } from "./markdown-renderer";
import { ReplyApprovalCard } from "./tool-ui/reply-approval-card";
import { PostPreviewCard } from "./tool-ui/post-preview-card";
import { ActionListCard } from "./tool-ui/action-list-card";
import { BusinessStatsCard } from "./tool-ui/business-stats-card";
import { LocationHealthCard } from "./tool-ui/location-health-card";
import { Card } from "@/components/ui/card";
import {
  CheckCircle2,
  AlertCircle,
  Loader2,
  Wrench,
  Search,
  Database,
  BarChart3,
  Bell,
  Brain,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useTranslations } from "next-intl";
import { logError } from "@/lib/logger";

// ============================================================================
// Validation Schemas
// ============================================================================

const BusinessStatsSummarySchema = z.object({
  totalReviews: z.number(),
  averageRating: z.number(),
  newReviewsToday: z.number(),
  newReviewsThisWeek: z.number(),
  pendingReplies: z.number(),
  recentPositive: z.number(),
  recentNegative: z.number(),
});

const InsightsSchema = z.array(z.string());

// ============================================================================
// Types
// ============================================================================

interface ToolInvocation {
  type: "tool-invocation";
  toolInvocationId: string;
  toolName: string;
  args: Record<string, unknown>;
  state: "pending" | "result" | "error";
  result?: unknown;
}

// BusinessStatsSummary interface removed - using Zod schema for validation instead

/** Matches LocationHealthCard health prop */
interface LocationHealthSummary {
  totalReviews: number;
  averageRating: number;
  unrepliedCount: number;
  recentReviews: number;
  negativeUnreplied: number;
  positiveReviews: number;
  ratingTrend: "improving" | "declining" | "stable";
}

/** Matches LocationHealthCard urgentIssues prop */
interface UrgentIssueItem {
  type: string;
  message: string;
  severity: "high" | "medium" | "low";
}

interface TextPart {
  type: "text";
  text: string;
}

type MessagePart =
  | TextPart
  | ToolInvocation
  | { type: string; [key: string]: unknown };

interface Message {
  id?: string;
  role: "user" | "assistant" | "system";
  content?: string;
  parts?: MessagePart[];
}

interface ToolMessageRendererProps {
  message: Message;
  locationId?: string;
  /**
   * These callbacks are expected to be stable (useCallback in parent) to avoid
   * unnecessary re-renders in tool UI cards.
   */
  onApproveReply?: (reviewId: string, replyText: string) => Promise<void>;
  /**
   * These callbacks are expected to be stable (useCallback in parent) to avoid
   * unnecessary re-renders in tool UI cards.
   */
  onPublishPost?: (
    locationId: string,
    content: string,
    callToAction?: string,
  ) => Promise<void>;
  /**
   * These callbacks are expected to be stable (useCallback in parent) to avoid
   * unnecessary re-renders in tool UI cards.
   */
  onActionClick?: (action: {
    reviewId: string;
    reviewerName: string;
    rating: number;
    comment: string;
  }) => void;
}

// ============================================================================
// Tool Icon Mapping
// ============================================================================

const TOOL_ICONS: Record<string, typeof Wrench> = {
  // Review tools
  get_recent_reviews: Search,
  get_review_by_id: Search,
  get_reviews_filtered: Search,
  get_review_context: Search,
  reply_to_review: CheckCircle2,
  execute_reply: CheckCircle2,
  generate_multi_strategy_reply: Brain,
  analyze_review_sentiment: Brain,
  detect_review_patterns: BarChart3,
  search_reviews_semantically: Search,
  hybrid_search_reviews: Search,
  find_similar_reviews: Search,

  // Business tools
  get_business_stats: BarChart3,
  get_activity_summary: BarChart3,
  get_location_health: BarChart3,
  get_daily_briefing: Bell,
  get_business_insights: Brain,
  audit_profile: CheckCircle2,

  // Post tools
  create_post: CheckCircle2,

  // Knowledge tools
  search_knowledge_base: Database,
  remember_preference: Database,
  recall_context: Database,

  // Action tools
  get_pending_actions: Bell,
  get_pending_agent_actions: Bell,
  get_urgent_alerts: AlertCircle,
  get_notifications: Bell,
};

const TOOL_LABEL_KEYS: Record<string, string> = {
  get_recent_reviews: "tool_label_get_recent_reviews",
  get_review_by_id: "tool_label_get_review_by_id",
  get_reviews_filtered: "tool_label_get_reviews_filtered",
  get_review_context: "tool_label_get_review_context",
  reply_to_review: "tool_label_reply_to_review",
  execute_reply: "tool_label_execute_reply",
  generate_multi_strategy_reply: "tool_label_generate_multi_strategy_reply",
  analyze_review_sentiment: "tool_label_analyze_review_sentiment",
  detect_review_patterns: "tool_label_detect_review_patterns",
  search_reviews_semantically: "tool_label_search_reviews_semantically",
  hybrid_search_reviews: "tool_label_hybrid_search_reviews",
  find_similar_reviews: "tool_label_find_similar_reviews",
  get_business_stats: "tool_label_get_business_stats",
  get_activity_summary: "tool_label_get_business_stats",
  get_location_health: "tool_label_get_location_health",
  get_daily_briefing: "tool_label_get_daily_briefing",
  get_business_insights: "tool_label_get_business_insights",
  audit_profile: "tool_label_audit_profile",
  create_post: "tool_label_create_post",
  search_knowledge_base: "tool_label_search_knowledge_base",
  remember_preference: "tool_label_remember_preference",
  recall_context: "tool_label_recall_context",
  get_pending_actions: "tool_label_get_pending_actions",
  get_pending_agent_actions: "tool_label_get_pending_agent_actions",
  get_urgent_alerts: "tool_label_get_urgent_alerts",
  get_notifications: "tool_label_get_notifications",
};

// ============================================================================
// Tool Result Renderers
// ============================================================================

interface ToolResultRendererProps {
  toolName: string;
  result: unknown;
  locationId?: string;
  onApproveReply?: (reviewId: string, replyText: string) => Promise<void>;
  onPublishPost?: (
    locationId: string,
    content: string,
    callToAction?: string,
  ) => Promise<void>;
  onActionClick?: (action: {
    reviewId: string;
    reviewerName: string;
    rating: number;
    comment: string;
  }) => void;
}

const toolResultPropsEqual = (
  prev: ToolResultRendererProps,
  next: ToolResultRendererProps,
): boolean =>
  prev.toolName === next.toolName &&
  prev.locationId === next.locationId &&
  prev.result === next.result &&
  prev.onApproveReply === next.onApproveReply &&
  prev.onPublishPost === next.onPublishPost &&
  prev.onActionClick === next.onActionClick;

const ToolResultRenderer = memo(function ToolResultRenderer({
  toolName,
  result,
  locationId,
  onApproveReply,
  onPublishPost,
  onActionClick,
}: ToolResultRendererProps) {
  const t = useTranslations("agent");
  if (result === null || result === undefined) {
    return (
      <Card className="p-3 border-red-500/20 bg-red-950/10">
        <div className="flex items-center gap-2">
          <AlertCircle className="size-4 text-red-400 shrink-0" />
          <span className="text-sm text-red-300">{t("tool_no_result")}</span>
        </div>
      </Card>
    );
  }

  // Safe type guard: only cast to Record if it's actually an object (not array, null, primitive)
  const data =
    typeof result === "object" && result !== null && !Array.isArray(result)
      ? (result as Record<string, unknown>)
      : { success: true, message: t("tool_completed") };

  // Handle reply generation tools
  if (
    toolName === "reply_to_review" ||
    toolName === "generate_multi_strategy_reply"
  ) {
    // Check if we have a generated reply
    if (
      (data?.reply !== undefined && data?.reply !== null) ||
      (data?.strategies !== undefined && data?.strategies !== null)
    ) {
      const reply =
        ((data.reply as string) ?? "") !== ""
          ? (data.reply as string)
          : ((data.strategies as Array<{ reply: string }>)?.[0]?.reply ?? "");
      const reviewId = (data.reviewId as string) ?? "";

      if (reply !== "" && reviewId !== "") {
        return (
          <ReplyApprovalCard
            reviewId={reviewId}
            replyText={reply}
            usedDNA={{
              tone:
                ((data.tone as string) ?? "") !== ""
                  ? (data.tone as string)
                  : "friendly",
              emojis: (data.usedEmojis as boolean) ?? false,
              discount: (data.offeredDiscount as boolean) ?? false,
            }}
            onApprove={onApproveReply}
          />
        );
      }
    }
  }

  // Handle post creation
  if (toolName === "create_post") {
    if (data?.content !== undefined && data?.content !== null) {
      if (
        locationId !== undefined &&
        locationId !== null &&
        locationId !== ""
      ) {
        return (
          <PostPreviewCard
            locationId={locationId}
            content={data.content as string}
            callToAction={
              data.callToAction as
                | "BOOK"
                | "ORDER"
                | "LEARN_MORE"
                | "SIGN_UP"
                | "CALL"
                | undefined
            }
            onPublish={onPublishPost}
          />
        );
      } else {
        // Missing locationId - show error fallback instead of silent fall-through
        return (
          <Card className="p-3 border-amber-500/20 bg-amber-950/10">
            <div className="flex items-center gap-2">
              <AlertCircle className="size-4 text-amber-400 shrink-0" />
              <span className="text-sm text-amber-300">
                {t("tool_missing_location")}
              </span>
            </div>
          </Card>
        );
      }
    }
  }

  // Handle business stats
  if (
    toolName === "get_activity_summary" ||
    toolName === "get_business_stats"
  ) {
    if (data?.summary !== undefined && data?.summary !== null) {
      // Runtime validation with Zod
      const summaryResult = BusinessStatsSummarySchema.safeParse(data.summary);
      const insightsResult = InsightsSchema.safeParse(data.insights);

      if (!summaryResult.success) {
        logError(
          "[ToolMessageRenderer] Invalid summary data:",
          summaryResult.error,
        );
        return (
          <Card className="p-3 border-amber-500/20 bg-amber-950/10">
            <div className="flex items-center gap-2">
              <AlertCircle className="size-4 text-amber-400 shrink-0" />
              <span className="text-sm text-amber-300">
                {t("tool_invalid_data")}
              </span>
            </div>
          </Card>
        );
      }

      return (
        <BusinessStatsCard
          summary={summaryResult.data}
          insights={insightsResult.success ? insightsResult.data : []}
          greeting={(data.greeting as string) ?? ""}
        />
      );
    }
  }

  // Handle location health
  if (toolName === "get_location_health") {
    if (data?.health !== undefined && data?.health !== null) {
      return (
        <LocationHealthCard
          health={data.health as LocationHealthSummary}
          urgentIssues={(data.urgentIssues as UrgentIssueItem[]) ?? []}
          message={(data.message as string) ?? ""}
        />
      );
    }
  }

  // Handle pending actions
  if (
    toolName === "get_pending_actions" ||
    toolName === "get_pending_agent_actions"
  ) {
    if (
      data?.actions !== undefined &&
      data?.actions !== null &&
      Array.isArray(data.actions)
    ) {
      return (
        <ActionListCard
          actions={
            data.actions as Array<{
              type: "needs_reply" | "low_rating_unreplied";
              reviewId: string;
              reviewerName: string;
              rating: number;
              comment: string;
              daysSinceReview: number;
              priority: "high" | "medium" | "low";
            }>
          }
          totalPending={(data.totalPending as number) ?? data.actions.length}
          onActionClick={onActionClick}
        />
      );
    }
  }

  // Default: Show success/error card for other tools
  const success = data?.success !== false;
  const message =
    (data?.message as string) ||
    (data?.error as string) ||
    (success ? t("tool_completed") : t("tool_failed"));

  return (
    <Card
      className={cn(
        "p-3 border",
        success
          ? "border-green-500/20 bg-green-950/10"
          : "border-red-500/20 bg-red-950/10",
      )}
    >
      <div className="flex items-center gap-2">
        {success ? (
          <CheckCircle2 className="size-4 text-green-400 shrink-0" />
        ) : (
          <AlertCircle className="size-4 text-red-400 shrink-0" />
        )}
        <span
          className={cn("text-sm", success ? "text-green-300" : "text-red-300")}
        >
          {message}
        </span>
      </div>
    </Card>
  );
}, toolResultPropsEqual);

// ============================================================================
// Pending Tool Card (Loading State)
// ============================================================================

function PendingToolCard({
  toolName,
}: {
  toolName: string;
}): React.JSX.Element {
  const t = useTranslations("agent");
  const Icon = TOOL_ICONS[toolName] ?? Wrench;
  const labelKey = TOOL_LABEL_KEYS[toolName];
  const label = labelKey
    ? t(labelKey)
    : t("tool_label_unknown", { tool: toolName.replace(/_/g, " ") });

  return (
    <Card className="p-3 border-brand/20 bg-brand/5">
      <div className="flex items-center gap-2">
        <Loader2 className="size-4 text-brand animate-spin" />
        <Icon className="size-4 text-brand/60" />
        <span className="text-sm text-brand/80 capitalize">
          {t("tool_label_loading", { label })}
        </span>
      </div>
    </Card>
  );
}
const MemoPendingToolCard = memo(PendingToolCard);

// ============================================================================
// Main Component
// ============================================================================

function ToolMessageRendererComponent({
  message,
  locationId,
  onApproveReply,
  onPublishPost,
  onActionClick,
}: ToolMessageRendererProps): React.JSX.Element | null {
  const t = useTranslations("agent");
  // Parse message into text and tool parts
  const { textContent, toolInvocations } = useMemo(() => {
    let text = "";
    const tools: ToolInvocation[] = [];

    // Handle simple content string
    if (
      message.content !== undefined &&
      message.content !== null &&
      typeof message.content === "string"
    ) {
      text = message.content;
    }

    // Handle parts array
    if (
      message.parts !== undefined &&
      message.parts !== null &&
      Array.isArray(message.parts)
    ) {
      for (const part of message.parts) {
        if (part.type === "text" && "text" in part) {
          text += (part as TextPart).text;
        } else if (part.type === "tool-invocation") {
          tools.push(part as ToolInvocation);
        }
      }
    }

    return { textContent: text.trim(), toolInvocations: tools };
  }, [message]);

  // If no tool invocations, just render text
  if (toolInvocations.length === 0) {
    return textContent ? <MarkdownRenderer content={textContent} /> : null;
  }

  // Render text + tool cards
  return (
    <div className="space-y-3" aria-live="polite" aria-atomic="false">
      {/* Text content first */}
      {textContent && <MarkdownRenderer content={textContent} />}

      {/* Tool invocations */}
      {toolInvocations.map((tool) => (
        <div key={tool.toolInvocationId}>
          {tool.state === "pending" ? (
            <MemoPendingToolCard toolName={tool.toolName} />
          ) : tool.state === "error" ? (
            <Card className="p-3 border-red-500/20 bg-red-950/10">
              <div className="flex items-center gap-2">
                <AlertCircle className="size-4 text-red-400 shrink-0" />
                <span className="text-sm text-red-300">
                  {t("tool_error", { tool: tool.toolName })}
                </span>
              </div>
            </Card>
          ) : (
            <ToolResultRenderer
              toolName={tool.toolName}
              result={tool.result}
              locationId={locationId}
              onApproveReply={onApproveReply}
              onPublishPost={onPublishPost}
              onActionClick={onActionClick}
            />
          )}
        </div>
      ))}
    </div>
  );
}

// Memoize the main component to avoid unnecessary re-renders
export const ToolMessageRenderer = memo(
  ToolMessageRendererComponent,
  (prev, next) =>
    prev.message === next.message &&
    prev.locationId === next.locationId &&
    prev.onApproveReply === next.onApproveReply &&
    prev.onPublishPost === next.onPublishPost &&
    prev.onActionClick === next.onActionClick,
);

ToolMessageRenderer.displayName = "ToolMessageRenderer";
