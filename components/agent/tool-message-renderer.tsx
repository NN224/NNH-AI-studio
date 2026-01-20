"use client";

// components/agent/tool-message-renderer.tsx
// Renders AI messages with Generative UI for tool results

import { memo, useMemo } from "react";
import { MarkdownRenderer } from "./markdown-renderer";
import { ReplyApprovalCard } from "./tool-ui/reply-approval-card";
import { PostPreviewCard } from "./tool-ui/post-preview-card";
import { ActionListCard } from "./tool-ui/action-list-card";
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

const TOOL_LABELS: Record<string, string> = {
  get_recent_reviews: "Fetching reviews",
  get_review_by_id: "Loading review",
  get_reviews_filtered: "Searching reviews",
  get_review_context: "Getting context",
  reply_to_review: "Generating reply",
  execute_reply: "Posting reply",
  generate_multi_strategy_reply: "Creating reply strategies",
  analyze_review_sentiment: "Analyzing sentiment",
  detect_review_patterns: "Detecting patterns",
  search_reviews_semantically: "Semantic search",
  hybrid_search_reviews: "Hybrid search",
  find_similar_reviews: "Finding similar",
  get_business_stats: "Loading stats",
  get_location_health: "Checking health",
  get_daily_briefing: "Loading briefing",
  get_business_insights: "Generating insights",
  audit_profile: "Auditing profile",
  create_post: "Creating post",
  search_knowledge_base: "Searching KB",
  remember_preference: "Saving preference",
  recall_context: "Recalling context",
  get_pending_actions: "Loading actions",
  get_pending_agent_actions: "Loading agent actions",
  get_urgent_alerts: "Checking alerts",
  get_notifications: "Loading notifications",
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
) =>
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
  if (result == null) {
    return (
      <Card className="p-3 border-red-500/20 bg-red-950/10">
        <div className="flex items-center gap-2">
          <AlertCircle className="size-4 text-red-400 shrink-0" />
          <span className="text-sm text-red-300">No result returned</span>
        </div>
      </Card>
    );
  }

  // Safe type guard: only cast to Record if it's actually an object (not array, null, primitive)
  const data =
    typeof result === "object" && result !== null && !Array.isArray(result)
      ? (result as Record<string, unknown>)
      : { success: true, message: "Completed" };

  // Handle reply generation tools
  if (
    toolName === "reply_to_review" ||
    toolName === "generate_multi_strategy_reply"
  ) {
    // Check if we have a generated reply
    if (data?.reply || data?.strategies) {
      const reply =
        (data.reply as string) ||
        (data.strategies as Array<{ reply: string }>)?.[0]?.reply ||
        "";
      const reviewId = (data.reviewId as string) || "";

      if (reply && reviewId) {
        return (
          <ReplyApprovalCard
            reviewId={reviewId}
            replyText={reply}
            usedDNA={{
              tone: (data.tone as string) || "friendly",
              emojis: (data.usedEmojis as boolean) || false,
              discount: (data.offeredDiscount as boolean) || false,
            }}
            onApprove={onApproveReply}
          />
        );
      }
    }
  }

  // Handle post creation
  if (toolName === "create_post") {
    if (data?.content) {
      if (locationId) {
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
                Post created but location ID is missing
              </span>
            </div>
          </Card>
        );
      }
    }
  }

  // Handle pending actions
  if (
    toolName === "get_pending_actions" ||
    toolName === "get_pending_agent_actions"
  ) {
    if (data?.actions && Array.isArray(data.actions)) {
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
    (success ? "Completed" : "Failed");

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

function PendingToolCard({ toolName }: { toolName: string }) {
  const Icon = TOOL_ICONS[toolName] || Wrench;
  const label = TOOL_LABELS[toolName] || toolName.replace(/_/g, " ");

  return (
    <Card className="p-3 border-brand/20 bg-brand/5">
      <div className="flex items-center gap-2">
        <Loader2 className="size-4 text-brand animate-spin" />
        <Icon className="size-4 text-brand/60" />
        <span className="text-sm text-brand/80 capitalize">{label}...</span>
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
}: ToolMessageRendererProps) {
  // Parse message into text and tool parts
  const { textContent, toolInvocations } = useMemo(() => {
    let text = "";
    const tools: ToolInvocation[] = [];

    // Handle simple content string
    if (message.content && typeof message.content === "string") {
      text = message.content;
    }

    // Handle parts array
    if (message.parts && Array.isArray(message.parts)) {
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
                  Tool error: {tool.toolName}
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
export const MemoToolMessageRenderer = ToolMessageRenderer;
