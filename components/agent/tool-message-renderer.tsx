"use client";

// components/agent/tool-message-renderer.tsx
// Renders AI messages with Generative UI for tool results

import React, { memo, useMemo } from "react";
import { MarkdownRenderer } from "./markdown-renderer";
import { ReplyApprovalCard } from "./tool-ui/reply-approval-card";
import { ActionListCard } from "./tool-ui/action-list-card";
import { LocationHealthCard } from "./tool-ui/location-health-card";
import { UrgentAlertsCard } from "./tool-ui/urgent-alerts-card";
import { ActionApprovalCard } from "./tool-ui/action-approval-card";
import { normalizeToolPart, type ToolCallResolution } from "./tool-parts";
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
  resolution?: ToolCallResolution;
}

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
  chatId?: string;
  role: "user" | "assistant" | "system";
  content?: string;
  parts?: MessagePart[];
}

export interface ToolMessageRendererProps {
  message: Message;
  locationId?: string;
  chatId?: string;
  /**
   * These callbacks are expected to be stable (useCallback in parent) to avoid
   * unnecessary re-renders in tool UI cards.
   */
  onApproveReply?: (reviewId: string, replyText: string) => Promise<void>;
  /**
   * These callbacks are expected to be stable (useCallback in parent) to avoid
   * unnecessary re-renders in tool UI cards.
   */
  onApproveToolAction?: (
    actionName: string,
    confirmationData: Record<string, unknown>,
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
// Tool Icon Mapping (Supported reduced tool set)
// ============================================================================

const TOOL_ICONS: Record<string, typeof Wrench> = {
  get_reviews_filtered: Search,
  get_review_by_id: Search,
  search_reviews_semantically: Search,
  analyze_review_patterns: BarChart3,
  get_pending_actions: Bell,
  reply_to_review: CheckCircle2,
  generate_multi_strategy_reply: Brain,
  sync_reviews_from_google: Wrench,
  toggle_auto_reply_setting: CheckCircle2,
  get_location_health: BarChart3,
  update_profile_field: Wrench,
  get_performance_summary: BarChart3,
  get_urgent_alerts: AlertCircle,
  get_sentiment_overview: Brain,
  update_brand_dna: Brain,
  get_knowledge_base_entries: Database,
  add_knowledge_entry: Database,
  update_knowledge_entry: Database,
  update_location_attributes: Wrench,
  get_grouped_attributes: Wrench,
  sync_location_to_google: Wrench,
  get_media_library: Database,
  remember_preference: Database,
  create_post: CheckCircle2,
};

const TOOL_LABEL_KEYS: Record<string, string> = {
  get_reviews_filtered: "tool_label_get_reviews_filtered",
  get_review_by_id: "tool_label_get_review_by_id",
  search_reviews_semantically: "tool_label_search_reviews_semantically",
  analyze_review_patterns: "tool_label_detect_review_patterns",
  get_pending_actions: "tool_label_get_pending_actions",
  reply_to_review: "tool_label_reply_to_review",
  generate_multi_strategy_reply: "tool_label_generate_multi_strategy_reply",
  sync_reviews_from_google: "tool_label_sync_reviews_from_google",
  toggle_auto_reply_setting: "tool_label_toggle_auto_reply_setting",
  get_location_health: "tool_label_get_location_health",
  update_profile_field: "tool_label_update_profile_field",
  get_performance_summary: "tool_label_get_performance_summary",
  get_urgent_alerts: "tool_label_get_urgent_alerts",
  get_sentiment_overview: "tool_label_get_sentiment_overview",
  update_brand_dna: "tool_label_update_brand_dna",
  get_knowledge_base_entries: "tool_label_get_knowledge_base_entries",
  add_knowledge_entry: "tool_label_add_knowledge_entry",
  update_knowledge_entry: "tool_label_update_knowledge_entry",
  update_location_attributes: "tool_label_update_location_attributes",
  get_grouped_attributes: "tool_label_get_grouped_attributes",
  sync_location_to_google: "tool_label_sync_location_to_google",
  get_media_library: "tool_label_get_media_library",
  remember_preference: "tool_label_remember_preference",
  create_post: "tool_label_create_post",
};

const APPROVAL_ACTION_LABEL_KEYS: Record<string, string> = {
  execute_create_post: "approval_action_execute_create_post",
  execute_profile_field_update: "approval_action_execute_profile_field_update",
  execute_auto_reply_toggle: "approval_action_execute_auto_reply_toggle",
  execute_review_sync: "approval_action_execute_review_sync",
  execute_remember_preference: "approval_action_execute_remember_preference",
  execute_save_brand_dna: "approval_action_execute_save_brand_dna",
  execute_add_knowledge_entry: "approval_action_execute_add_knowledge_entry",
  execute_update_knowledge_entry:
    "approval_action_execute_update_knowledge_entry",
  execute_update_location_attributes:
    "approval_action_execute_update_location_attributes",
  execute_sync_location_to_google:
    "approval_action_execute_sync_location_to_google",
};

// ============================================================================
// Tool Result Renderers
// ============================================================================

interface ToolResultRendererProps {
  toolName: string;
  result: unknown;
  locationId?: string;
  toolCallId?: string;
  chatId?: string;
  resolution?: ToolCallResolution;
  onApproveReply?: (reviewId: string, replyText: string) => Promise<void>;
  onApproveToolAction?: (
    actionName: string,
    confirmationData: Record<string, unknown>,
  ) => Promise<void>;
  onActionClick?: (action: {
    reviewId: string;
    reviewerName: string;
    rating: number;
    comment: string;
  }) => void;
}

function getReplyApprovalPayload(data: Record<string, unknown>): {
  reviewId: string;
  reply: string;
} | null {
  const nestedData =
    typeof data.data === "object" &&
    data.data !== null &&
    !Array.isArray(data.data)
      ? (data.data as Record<string, unknown>)
      : null;

  const reviewId =
    typeof data.reviewId === "string"
      ? data.reviewId
      : typeof nestedData?.reviewId === "string"
        ? nestedData.reviewId
        : "";

  const reply =
    typeof data.reply === "string"
      ? data.reply
      : typeof data.preview === "string"
        ? data.preview
        : typeof (data.preview as Record<string, unknown> | undefined)
              ?.newReply === "string"
          ? ((data.preview as Record<string, unknown>).newReply as string)
          : typeof nestedData?.replyText === "string"
            ? nestedData.replyText
            : Array.isArray(data.strategies) &&
                data.strategies[0] !== undefined &&
                typeof data.strategies[0] === "object" &&
                data.strategies[0] !== null &&
                "reply" in data.strategies[0] &&
                typeof data.strategies[0].reply === "string"
              ? data.strategies[0].reply
              : "";

  if (reviewId === "" || reply === "") {
    return null;
  }

  return { reviewId, reply };
}

const toolResultPropsEqual = (
  prev: ToolResultRendererProps,
  next: ToolResultRendererProps,
): boolean =>
  prev.toolName === next.toolName &&
  prev.locationId === next.locationId &&
  prev.toolCallId === next.toolCallId &&
  prev.chatId === next.chatId &&
  prev.resolution?.status === next.resolution?.status &&
  prev.result === next.result &&
  prev.onApproveReply === next.onApproveReply &&
  prev.onApproveToolAction === next.onApproveToolAction &&
  prev.onActionClick === next.onActionClick;

const ToolResultRenderer = memo(function ToolResultRenderer({
  toolName,
  result,
  toolCallId,
  chatId,
  resolution,
  onApproveReply,
  onApproveToolAction,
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

  const data =
    typeof result === "object" && result !== null && !Array.isArray(result)
      ? (result as Record<string, unknown>)
      : { success: true, message: t("tool_completed") };

  // Handle reply generation tools
  if (
    toolName === "reply_to_review" ||
    toolName === "generate_multi_strategy_reply"
  ) {
    const approvalPayload = getReplyApprovalPayload(data);

    if (approvalPayload !== null) {
      return (
        <ReplyApprovalCard
          reviewId={approvalPayload.reviewId}
          replyText={approvalPayload.reply}
          usedDNA={{
            tone:
              ((data.tone as string) ?? "") !== ""
                ? (data.tone as string)
                : "friendly",
            emojis: (data.usedEmojis as boolean) ?? false,
            discount: (data.offeredDiscount as boolean) ?? false,
          }}
          toolCallId={toolCallId}
          chatId={chatId}
          resolution={resolution}
          onApprove={onApproveReply}
          existingReply={
            typeof data.existingReply === "string"
              ? data.existingReply
              : typeof (data.data as Record<string, unknown> | undefined)
                    ?.existingReply === "string"
                ? ((data.data as Record<string, unknown>)
                    .existingReply as string)
                : null
          }
          note={
            typeof data.note === "string"
              ? data.note
              : typeof (data.data as Record<string, unknown> | undefined)
                    ?.note === "string"
                ? ((data.data as Record<string, unknown>).note as string)
                : null
          }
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
  if (toolName === "get_pending_actions") {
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

  // Handle urgent alerts
  if (
    toolName === "get_urgent_alerts" &&
    data?.alerts !== undefined &&
    data?.alerts !== null &&
    Array.isArray(data.alerts)
  ) {
    return (
      <UrgentAlertsCard
        alerts={
          data.alerts as Array<{
            type: "negative_review" | "trending_issue" | "no_reply_24h";
            severity: "high" | "medium";
            message: string;
            reviewId?: string;
            reviewerName?: string;
            rating?: number;
            hoursAgo?: number;
          }>
        }
      />
    );
  }

  // Handle confirmation-required actions
  if (
    data.requiresConfirmation === true &&
    typeof data.action === "string" &&
    data.action !== "" &&
    typeof data.confirmationData === "object" &&
    data.confirmationData !== null &&
    !Array.isArray(data.confirmationData)
  ) {
    const approvalLabelKey = APPROVAL_ACTION_LABEL_KEYS[data.action];

    return (
      <ActionApprovalCard
        title={
          approvalLabelKey
            ? t(approvalLabelKey)
            : t("tool_label_unknown", {
                tool: data.action.replace(/_/g, " "),
              })
        }
        description={
          typeof data.message === "string" && data.message !== ""
            ? data.message
            : t("approval_required")
        }
        actionName={data.action}
        confirmationData={data.confirmationData as Record<string, unknown>}
        preview={data.preview}
        toolCallId={toolCallId}
        chatId={chatId}
        resolution={resolution}
        onApprove={onApproveToolAction}
      />
    );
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
        <Loader2 className="size-4 text-brand animate-spin shrink-0" />
        <Icon className="size-4 text-brand/60 shrink-0" />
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
  chatId,
  onApproveReply,
  onApproveToolAction,
  onActionClick,
}: ToolMessageRendererProps): React.JSX.Element | null {
  const t = useTranslations("agent");
  const basePath =
    locationId !== undefined && locationId !== null && locationId !== ""
      ? `/dashboard/locations/${locationId}`
      : undefined;

  const effectiveChatId = chatId ?? message.chatId;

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
        } else {
          const tool = normalizeToolPart(part);
          if (tool !== null) {
            tools.push({ type: "tool-invocation", ...tool });
          }
        }
      }
    }

    return { textContent: text.trim(), toolInvocations: tools };
  }, [message]);

  // If no tool invocations, just render text
  if (toolInvocations.length === 0) {
    return textContent ? (
      <MarkdownRenderer content={textContent} basePath={basePath} />
    ) : null;
  }

  // Render text + tool cards
  return (
    <div className="space-y-3" aria-live="polite" aria-atomic="false">
      {/* Text content first */}
      {textContent && (
        <MarkdownRenderer content={textContent} basePath={basePath} />
      )}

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
              toolCallId={tool.toolInvocationId}
              chatId={effectiveChatId}
              resolution={tool.resolution}
              onApproveReply={onApproveReply}
              onApproveToolAction={onApproveToolAction}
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
    prev.chatId === next.chatId &&
    prev.onApproveReply === next.onApproveReply &&
    prev.onApproveToolAction === next.onApproveToolAction &&
    prev.onActionClick === next.onActionClick,
);

ToolMessageRenderer.displayName = "ToolMessageRenderer";
