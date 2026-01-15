"use client";

import { useState, useEffect, useRef, useMemo } from "react";
import { useChat, type UIMessage } from "@ai-sdk/react";
import { DefaultChatTransport } from "ai";
import { useTranslations } from "next-intl";
import {
  Star,
  MessageSquare,
  Newspaper,
  Send,
  Bot,
  User,
  Loader2,
  Plus,
  Sparkles,
  ThumbsUp,
  ThumbsDown,
  Copy,
  RefreshCw,
  Edit2,
  Crown,
  BarChart3,
  Trash2,
  AlertTriangle,
  TrendingUp,
  TrendingDown,
  Lightbulb,
  Zap,
  Target,
  ArrowUpRight,
} from "lucide-react";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { useAgentStore, type StoredMessage } from "@/lib/store/agent-store";
import { ChatLoading } from "@/components/agent/chat-loading";
import { ThoughtProcess } from "@/components/agent/thought-process";
import { MarkdownRenderer } from "@/components/agent/markdown-renderer";
import { ReplyApprovalCard } from "@/components/agent/tool-ui/reply-approval-card";
import { executeReplyToReview } from "@/lib/agent/actions";
import { ApprovalDialog } from "@/components/agent/approval-dialog";
import { getAgentStatsAction } from "@/app/actions/analytics";
import {
  getPerformanceMetrics,
  type PerformanceMetrics,
} from "@/app/actions/performance";
import {
  getOrCreateTabChatAction,
  getChatMessagesAction,
} from "@/app/actions/chat";
import type { LocationDetail } from "@/app/data/locations";
import { getPendingActionsAction } from "@/app/actions/agent-actions";
import { approveAgentAction, rejectAgentAction } from "@/app/actions/agent";
import { checkAndLoadBriefing, saveBriefing } from "@/app/actions/briefing";
import {
  getChatsAction,
  createChatAction,
  saveChatMessagesAction,
  deleteChatAction,
} from "@/app/actions/chat";
import {
  getRecommendationsAction,
  getLocationInsightsAction,
} from "@/app/actions/analytics";
import type { Recommendation } from "@/lib/ai/memory";

// ============================================================================
// Types
// ============================================================================

interface LocationOverviewClientProps {
  location: LocationDetail;
}

interface LocationStats {
  rating: number;
  totalReviews: number;
  totalPosts: number;
  pendingReplies: number;
}

interface PendingAction {
  id: string;
  actionType: string;
  actionData: unknown;
  reasoning: string;
  createdAt: Date;
}

interface ChatSession {
  id: string;
  title: string;
  createdAt: Date;
  updatedAt?: Date;
  messageCount?: number;
}

interface AIInsight {
  type: "alert" | "opportunity" | "trend";
  title: string;
  description: string;
  severity?: "critical" | "warning" | "info";
  trend?: "up" | "down" | "stable";
  actionLabel?: string;
  actionPrompt?: string;
}

// ============================================================================
// Helper Functions
// ============================================================================

function getMessageText(message: UIMessage): string {
  if (
    message.parts &&
    Array.isArray(message.parts) &&
    message.parts.length > 0
  ) {
    const textParts = message.parts
      .filter((part) => {
        if (part.type === "text") return true;
        if (part.type === "tool-invocation" || part.type === "step-start")
          return false;
        return false;
      })
      .map((part) => {
        const textPart = part as { type: "text"; text: string };
        return textPart.text || "";
      })
      .filter(Boolean)
      .join("");

    if (textParts) {
      return textParts;
    }
  }

  const msgWithContent = message as unknown as { content?: string };
  if (msgWithContent.content && typeof msgWithContent.content === "string") {
    return msgWithContent.content;
  }

  return "";
}

function formatNumber(num: number): string {
  if (num >= 1000000) return `${(num / 1000000).toFixed(1)}M`;
  if (num >= 1000) return `${(num / 1000).toFixed(1)}K`;
  return num.toString();
}

// ============================================================================
// Quick Actions Config
// ============================================================================

const QUICK_ACTIONS = [
  {
    icon: Newspaper,
    color: "text-primary",
    labelKey: "action_create_post",
    promptKey: "prompt_create_post",
  },
  {
    icon: BarChart3,
    color: "text-blue-400",
    labelKey: "action_daily_briefing",
    promptKey: "prompt_daily_briefing",
  },
  {
    icon: MessageSquare,
    color: "text-emerald-400",
    labelKey: "action_reply_pending",
    promptKey: "prompt_reply_pending",
  },
  {
    icon: Bot,
    color: "text-purple-400",
    labelKey: "action_activate_autoreply",
    promptKey: "prompt_activate_autoreply",
  },
  {
    icon: User,
    color: "text-cyan-400",
    labelKey: "action_complete_profile",
    promptKey: "prompt_complete_profile",
  },
  {
    icon: Star,
    color: "text-amber-400",
    labelKey: "action_weekly_priorities",
    promptKey: "prompt_weekly_priorities",
  },
];

// ============================================================================
// Sidebar Components
// ============================================================================

function QuickStats({
  stats,
  metrics,
}: {
  stats: LocationStats | null;
  metrics: PerformanceMetrics | null;
}) {
  const t = useTranslations("location_overview");
  return (
    <div className="p-4 border-b border-white/5">
      <div className="text-[10px] text-zinc-500 uppercase tracking-wider mb-3">
        {t("quick_glance")}
      </div>
      <div className="grid grid-cols-2 gap-2">
        <div className="bg-zinc-900/50 border border-white/5 rounded-xl p-3 text-center">
          <div className="flex items-center justify-center gap-1 mb-1">
            <Star className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />
            <span className="text-lg font-bold text-white">
              {stats?.rating ? stats.rating.toFixed(1) : "—"}
            </span>
          </div>
          <div className="text-[10px] text-zinc-500">{t("rating")}</div>
        </div>
        <div className="bg-zinc-900/50 border border-white/5 rounded-xl p-3 text-center">
          <div className="text-lg font-bold text-emerald-400 mb-1">
            {stats?.totalReviews ?? 0}
          </div>
          <div className="text-[10px] text-zinc-500">{t("reviews")}</div>
        </div>
        <div className="bg-zinc-900/50 border border-white/5 rounded-xl p-3 text-center">
          <div className="text-lg font-bold text-blue-400 mb-1">
            {formatNumber(metrics?.views.total ?? 0)}
          </div>
          <div className="text-[10px] text-zinc-500">{t("views")}</div>
        </div>
        <div className="bg-zinc-900/50 border border-white/5 rounded-xl p-3 text-center">
          <div className="text-lg font-bold text-primary mb-1">
            {stats?.totalPosts ?? 0}
          </div>
          <div className="text-[10px] text-zinc-500">{t("posts")}</div>
        </div>
      </div>
    </div>
  );
}

function PendingActionsSection({
  actions,
  onActionClick,
}: {
  actions: PendingAction[];
  onActionClick: (action: PendingAction) => void;
}) {
  const t = useTranslations("agent");

  if (actions.length === 0) return null;

  return (
    <div className="p-4 border-b border-white/5">
      <div className="flex items-center justify-between mb-3">
        <span className="text-[10px] text-zinc-500 uppercase tracking-wider">
          {t("pending_approval")}
        </span>
        <span className="px-2 py-0.5 bg-amber-500/10 text-amber-400 text-[10px] font-medium rounded-full">
          {actions.length}
        </span>
      </div>
      <div className="space-y-2">
        {actions.map((action) => (
          <button
            key={action.id}
            onClick={() => onActionClick(action)}
            className="w-full p-3 rounded-xl bg-zinc-900/50 border border-white/5 cursor-pointer hover:border-white/10 transition text-left"
          >
            <div className="flex items-center gap-2 mb-1">
              <MessageSquare
                className={cn(
                  "w-3.5 h-3.5",
                  action.actionType === "reply_to_review"
                    ? "text-emerald-400"
                    : "text-primary",
                )}
              />
              <span className="text-xs font-medium text-white">
                {action.actionType === "reply_to_review"
                  ? t("reply_to_review")
                  : t("create_post")}
              </span>
            </div>
            <p className="text-[11px] text-zinc-500 truncate">
              {t("pending_action_desc")}
            </p>
          </button>
        ))}
      </div>
    </div>
  );
}

function AIInsightsSection({
  insights,
  recommendations,
  onActionClick,
}: {
  insights: AIInsight[];
  recommendations: Recommendation[];
  onActionClick: (prompt: string) => void;
}) {
  const t = useTranslations("location_overview");

  const hasContent = insights.length > 0 || recommendations.length > 0;
  if (!hasContent) return null;

  return (
    <div className="p-4 border-b border-white/5">
      <div className="text-[10px] text-zinc-500 uppercase tracking-wider mb-3 flex items-center gap-2">
        <Zap className="w-3 h-3 text-primary" />
        {t("ai_insights")}
      </div>

      <div className="space-y-2">
        {/* Alerts & Trends */}
        {insights.slice(0, 3).map((insight, index) => (
          <div
            key={index}
            className={cn(
              "p-3 rounded-xl border cursor-pointer transition-all hover:scale-[1.02]",
              insight.type === "alert" && insight.severity === "critical"
                ? "bg-red-500/10 border-red-500/20"
                : insight.type === "alert" && insight.severity === "warning"
                  ? "bg-amber-500/10 border-amber-500/20"
                  : insight.type === "opportunity"
                    ? "bg-emerald-500/10 border-emerald-500/20"
                    : "bg-blue-500/10 border-blue-500/20",
            )}
            onClick={() =>
              insight.actionPrompt && onActionClick(insight.actionPrompt)
            }
          >
            <div className="flex items-center gap-2 mb-1">
              {insight.type === "alert" ? (
                <AlertTriangle
                  className={cn(
                    "w-3.5 h-3.5",
                    insight.severity === "critical"
                      ? "text-red-400"
                      : "text-amber-400",
                  )}
                />
              ) : insight.type === "opportunity" ? (
                <Target className="w-3.5 h-3.5 text-emerald-400" />
              ) : insight.trend === "up" ? (
                <TrendingUp className="w-3.5 h-3.5 text-emerald-400" />
              ) : (
                <TrendingDown className="w-3.5 h-3.5 text-red-400" />
              )}
              <span className="text-xs font-medium text-white">
                {insight.title}
              </span>
            </div>
            <p className="text-[11px] text-zinc-400 line-clamp-2">
              {insight.description}
            </p>
            {insight.actionLabel && (
              <div className="mt-2 flex items-center gap-1 text-[10px] text-primary font-medium">
                {insight.actionLabel}
                <ArrowUpRight className="w-3 h-3" />
              </div>
            )}
          </div>
        ))}

        {/* Smart Recommendations */}
        {recommendations.slice(0, 2).map((rec) => (
          <div
            key={rec.id}
            className="p-3 rounded-xl bg-purple-500/10 border border-purple-500/20 cursor-pointer transition-all hover:scale-[1.02]"
            onClick={() =>
              rec.suggestedAction && onActionClick(rec.suggestedAction)
            }
          >
            <div className="flex items-center gap-2 mb-1">
              <Lightbulb className="w-3.5 h-3.5 text-purple-400" />
              <span className="text-xs font-medium text-white">
                {rec.title}
              </span>
              <span className="ms-auto text-[9px] text-purple-400 bg-purple-500/20 px-1.5 py-0.5 rounded-full">
                {Math.round(rec.confidence * 100)}%
              </span>
            </div>
            <p className="text-[11px] text-zinc-400 line-clamp-2">
              {rec.description}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}

function ChatHistorySection({
  sessions,
  currentSessionId,
  currentMessageCount,
  onNewChat,
  onSelectSession,
  onDeleteSession,
  isLoading,
}: {
  sessions: ChatSession[];
  currentSessionId: string | null;
  currentMessageCount: number;
  onNewChat: () => void;
  onSelectSession: (sessionId: string) => void;
  onDeleteSession: (sessionId: string) => void;
  isLoading: boolean;
}) {
  const t = useTranslations("agent");

  const formatDate = (date: Date) => {
    const now = new Date();
    const diff = now.getTime() - new Date(date).getTime();
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));

    if (days === 0) return t("today");
    if (days === 1) return t("yesterday");
    if (days < 7) return t("days_ago", { count: days });
    return new Date(date).toLocaleDateString();
  };

  return (
    <>
      <div className="flex-1 overflow-y-auto p-4">
        <div className="text-[10px] text-zinc-500 uppercase tracking-wider mb-3">
          {t("chat_history")}
        </div>

        {isLoading ? (
          <div className="flex items-center justify-center py-4">
            <Loader2 className="w-4 h-4 animate-spin text-zinc-500" />
          </div>
        ) : (
          <div className="space-y-1">
            {/* Current unsaved session */}
            {currentMessageCount > 0 && !currentSessionId && (
              <div className="p-3 rounded-xl bg-primary/10 border-s-2 border-primary">
                <div className="text-sm font-medium text-white mb-1">
                  {t("current_chat")}
                </div>
                <div className="text-[11px] text-zinc-500">
                  {currentMessageCount} {t("messages")} • {t("not_saved")}
                </div>
              </div>
            )}

            {/* Saved sessions */}
            {sessions.map((session) => (
              <div
                key={session.id}
                onClick={() => onSelectSession(session.id)}
                className={cn(
                  "p-3 rounded-xl cursor-pointer transition group relative",
                  session.id === currentSessionId
                    ? "bg-primary/10 border-s-2 border-primary"
                    : "bg-zinc-900/50 border border-white/5 hover:bg-zinc-800/50",
                )}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-medium text-white mb-1 truncate">
                      {session.title || t("untitled_chat")}
                    </div>
                    <div className="text-[11px] text-zinc-500">
                      {session.messageCount || 0} {t("messages")} •{" "}
                      {formatDate(session.updatedAt || session.createdAt)}
                    </div>
                  </div>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onDeleteSession(session.id);
                    }}
                    className="opacity-0 group-hover:opacity-100 p-1 hover:bg-red-500/20 rounded transition"
                  >
                    <Trash2 className="w-3.5 h-3.5 text-red-400" />
                  </button>
                </div>
              </div>
            ))}

            {/* Empty state */}
            {sessions.length === 0 && currentMessageCount === 0 && (
              <div className="p-3 rounded-xl bg-zinc-900/50 border border-white/5">
                <div className="text-sm font-medium text-zinc-400 mb-1">
                  {t("no_messages")}
                </div>
                <div className="text-[11px] text-zinc-600">
                  {t("start_conversation")}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      <div className="p-4 border-t border-white/5">
        <button
          onClick={onNewChat}
          className="w-full p-3 rounded-xl border border-primary/30 bg-primary/5 text-primary text-sm font-medium hover:bg-primary/10 transition flex items-center justify-center gap-2"
        >
          <Plus className="w-4 h-4" />
          {t("new_chat")}
        </button>
      </div>
    </>
  );
}

// ============================================================================
// Empty State Component
// ============================================================================

function ChatEmptyState({
  locationName,
  onPromptClick,
  upgradeRequired,
}: {
  locationName: string;
  onPromptClick: (prompt: string) => void;
  upgradeRequired: boolean;
}) {
  const t = useTranslations("agent");
  const [input, setInput] = useState("");
  const inputRef = useRef<HTMLTextAreaElement>(null);

  const handleSubmit = () => {
    if (!input.trim() || upgradeRequired) return;
    onPromptClick(input);
    setInput("");
  };

  return (
    <div className="flex-1 flex flex-col items-center justify-center p-8">
      {/* Logo + Title */}
      <div className="text-center mb-10">
        <div className="w-20 h-20 mx-auto mb-6">
          <img
            src="/nnh-logo.png"
            alt="NNH AI Studio"
            className="w-full h-full object-contain"
          />
        </div>
        <h1 className="text-3xl font-bold text-white mb-2">
          {t("how_can_help")}
        </h1>
        <p className="text-zinc-400 text-sm max-w-md">
          {t("agent_intro_1")}{" "}
          <span className="text-primary font-medium">{locationName}</span>.{" "}
          {t("agent_intro_2")}
        </p>
      </div>

      {/* Input Box */}
      <div className="w-full max-w-2xl mb-8">
        {upgradeRequired ? (
          <div className="bg-gradient-to-r from-amber-500/10 to-orange-500/10 border border-amber-500/20 rounded-2xl p-4">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-12 h-12 rounded-2xl bg-amber-500/20 flex items-center justify-center shrink-0">
                <Crown className="w-6 h-6 text-amber-400" />
              </div>
              <div className="flex-1 min-w-0">
                <h4 className="text-sm font-semibold text-white">
                  {t("upgrade_unlock_ai")}
                </h4>
                <p className="text-xs text-zinc-400 mt-0.5">
                  {t("upgrade_description")}
                </p>
              </div>
            </div>
            <Link href="/pricing" className="block">
              <Button className="w-full bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-white rounded-xl h-10">
                <Sparkles className="w-4 h-4 mr-2" />
                {t("upgrade_cta")}
              </Button>
            </Link>
          </div>
        ) : (
          <div className="bg-zinc-900/60 backdrop-blur-xl border border-white/10 rounded-2xl p-1 transition-all focus-within:border-primary/50 focus-within:shadow-[0_0_0_3px_rgba(255,107,0,0.1)]">
            <div className="flex items-end gap-2 p-3">
              <Textarea
                ref={inputRef}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder={t("input_placeholder")}
                rows={1}
                className="flex-1 bg-transparent border-0 resize-none text-white placeholder-zinc-500 outline-none text-sm leading-relaxed py-2 min-h-[40px] max-h-[120px]"
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    handleSubmit();
                  }
                }}
              />
              <Button
                onClick={handleSubmit}
                disabled={!input.trim()}
                size="icon"
                className="p-3 rounded-xl bg-primary hover:bg-orange-600 text-white transition-all hover:scale-105 shadow-lg h-10 w-10"
              >
                <Send className="w-5 h-5" />
              </Button>
            </div>
          </div>
        )}
      </div>

      {/* Quick Actions */}
      {!upgradeRequired && (
        <div className="w-full max-w-3xl">
          <div className="flex flex-wrap items-center justify-center gap-2">
            {QUICK_ACTIONS.map((action, index) => (
              <button
                key={index}
                onClick={() => onPromptClick(t(action.promptKey))}
                className="flex items-center gap-2 px-4 py-2.5 rounded-full border border-white/10 bg-zinc-900/50 text-zinc-300 text-xs font-medium hover:border-primary/50 hover:bg-primary/10 transition"
              >
                <action.icon className={cn("w-4 h-4", action.color)} />
                {t(action.labelKey)}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Powered By */}
      <div className="mt-10">
        <p className="text-[11px] text-zinc-600">
          Powered by <span className="text-zinc-500">Gemini 2.0</span> •{" "}
          <span className="text-zinc-500">Claude</span>
        </p>
      </div>
    </div>
  );
}

// ============================================================================
// Main Client Component
// ============================================================================

export function LocationOverviewClient({
  location,
}: LocationOverviewClientProps) {
  const t = useTranslations("agent");
  const locationId = location.id;

  const scrollRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const [input, setInput] = useState("");
  const [stats, setStats] = useState<LocationStats | null>(null);
  const [metrics, setMetrics] = useState<PerformanceMetrics | null>(null);
  const [pendingActions, setPendingActions] = useState<PendingAction[]>([]);
  const [aiInsights, setAiInsights] = useState<AIInsight[]>([]);
  const [recommendations, setRecommendations] = useState<Recommendation[]>([]);
  const [upgradeRequired, setUpgradeRequired] = useState(false);
  const [subscriptionChecked, setSubscriptionChecked] = useState(false);
  const [initialMessagesLoaded, setInitialMessagesLoaded] = useState(false);

  // Chat session state
  const [chatSessions, setChatSessions] = useState<ChatSession[]>([]);
  const [currentChatId, setCurrentChatId] = useState<string | null>(null);
  const [loadingSessions, setLoadingSessions] = useState(true);
  const lastSavedMessagesRef = useRef<string>("");

  const [selectedAction, setSelectedAction] = useState<PendingAction | null>(
    null,
  );
  const [pendingApproval, setPendingApproval] = useState<{
    action: "reply_to_review" | "create_post";
    preview: string;
    data: Record<string, unknown>;
  } | null>(null);

  // Zustand store
  const pageContext = useAgentStore((state) => state.context);

  // Transport for chat
  const transport = useMemo(
    () =>
      new DefaultChatTransport({
        api: "/api/chat",
        body: {
          locationId,
          chatId: currentChatId,
          activeTab: "overview",
          pageContext:
            pageContext.pageType !== "general" ? pageContext : undefined,
        },
      }),
    [locationId, currentChatId, pageContext],
  );

  // Chat hook
  const {
    messages,
    sendMessage,
    setMessages,
    status,
    error: _chatError,
  } = useChat({
    transport,
    onError: (error) => {
      const errorString = String(error);
      if (
        errorString.includes("AI_NOT_AVAILABLE") ||
        errorString.includes("Upgrade to Starter") ||
        errorString.includes("403") ||
        errorString.includes("Forbidden")
      ) {
        setUpgradeRequired(true);
        toast.error("Upgrade to Starter plan to use AI features", {
          action: {
            label: "Upgrade",
            onClick: () => (window.location.href = "/pricing"),
          },
        });
      } else {
        toast.error("Failed to send message. Please try again.");
      }
    },
  });

  const isLoading = status === "streaming" || status === "submitted";

  // Check subscription status
  useEffect(() => {
    async function checkSubscription() {
      try {
        const { getSubscriptionStatus } =
          await import("@/app/actions/subscription");
        const result = await getSubscriptionStatus({});
        if (result.success && result.data) {
          setUpgradeRequired(!result.data.canUseAI);
        }
      } catch (error) {
        console.error("Failed to check subscription:", error);
      } finally {
        setSubscriptionChecked(true);
      }
    }
    checkSubscription();
  }, []);

  // Load stats and metrics
  useEffect(() => {
    async function fetchData() {
      try {
        // Fetch stats
        const statsResult = await getAgentStatsAction({ locationId });
        if (statsResult.success && statsResult.data) {
          setStats(statsResult.data.stats);
        }

        // Fetch performance metrics
        const metricsResult = await getPerformanceMetrics({
          locationId,
          daysBack: 7,
        });
        if (metricsResult.success && metricsResult.data) {
          setMetrics(metricsResult.data);
        }

        // Fetch pending actions
        const actionsResult = await getPendingActionsAction({
          locationId,
          limit: 10,
        });
        if (actionsResult.success && actionsResult.data) {
          setPendingActions(actionsResult.data as PendingAction[]);
        }

        // Fetch AI recommendations
        const recsResult = await getRecommendationsAction({ locationId });
        if (recsResult.success && recsResult.data) {
          setRecommendations(recsResult.data);
        }

        // Fetch location insights for alerts
        const insightsResult = await getLocationInsightsAction({ locationId });
        if (insightsResult.success && insightsResult.data) {
          const insights: AIInsight[] = [];

          // Convert anomalies to alerts
          if (insightsResult.data.ratingAnomalies?.length > 0) {
            insightsResult.data.ratingAnomalies.forEach((anomaly) => {
              insights.push({
                type: "alert",
                title:
                  anomaly.anomalyType === "rating_drop"
                    ? "Rating Drop Detected"
                    : "Rating Spike",
                description: `Daily rating: ${anomaly.dailyRating?.toFixed(1)} (expected: ${anomaly.expectedRating?.toFixed(1)})`,
                severity: anomaly.severity,
                actionLabel: "Analyze",
                actionPrompt:
                  "Analyze the recent rating changes and suggest actions",
              });
            });
          }

          // Add sentiment trend
          if (insightsResult.data.sentimentSummary) {
            const sentiment = insightsResult.data.sentimentSummary;
            const avgSentiment =
              (sentiment.positiveCount - sentiment.negativeCount) /
              (sentiment.totalReviews || 1);
            insights.push({
              type: "trend",
              title: "Sentiment Trend",
              description: `${sentiment.positiveCount} positive, ${sentiment.negativeCount} negative reviews`,
              trend:
                avgSentiment > 0.2
                  ? "up"
                  : avgSentiment < -0.2
                    ? "down"
                    : "stable",
              actionLabel: "View Details",
              actionPrompt: "Give me a detailed sentiment analysis",
            });
          }

          setAiInsights(insights);
        }
      } catch (error) {
        console.error("Failed to fetch data:", error);
      }
    }

    fetchData();
  }, [locationId]);

  // Load chat sessions from database
  useEffect(() => {
    async function loadChatSessions() {
      try {
        setLoadingSessions(true);
        const result = await getChatsAction({ locationId, limit: 20 });
        if (result.success && Array.isArray(result.data)) {
          setChatSessions(result.data as ChatSession[]);
        }
      } catch (error) {
        console.error("Failed to load chat sessions:", error);
      } finally {
        setLoadingSessions(false);
        setInitialMessagesLoaded(true);
      }
    }
    loadChatSessions();
  }, [locationId]);

  // Auto-save messages to database
  useEffect(() => {
    async function saveMessages() {
      if (!currentChatId || messages.length === 0) return;

      // Create a hash of current messages to avoid duplicate saves
      const messagesHash = JSON.stringify(
        messages.map((m) => ({
          role: m.role,
          content: m.parts?.[0]?.type === "text" ? m.parts[0].text : "",
        })),
      );

      if (messagesHash === lastSavedMessagesRef.current) return;
      lastSavedMessagesRef.current = messagesHash;

      try {
        await saveChatMessagesAction({
          chatId: currentChatId,
          messages: messages.map((m) => ({
            role: m.role as "user" | "assistant" | "system" | "data",
            content: m.parts?.[0]?.type === "text" ? m.parts[0].text : "",
          })),
        });

        // Update session in local state
        setChatSessions((prev) =>
          prev.map((s) =>
            s.id === currentChatId
              ? { ...s, messageCount: messages.length, updatedAt: new Date() }
              : s,
          ),
        );
      } catch (error) {
        console.error("Failed to save messages:", error);
      }
    }

    // Debounce saves
    const timeoutId = setTimeout(saveMessages, 1000);
    return () => clearTimeout(timeoutId);
  }, [messages, currentChatId]);

  // Load messages when selecting a session
  const handleSelectSession = async (sessionId: string) => {
    if (sessionId === currentChatId) return;

    try {
      const result = await getChatMessagesAction({ chatId: sessionId });
      if (result.success && Array.isArray(result.data)) {
        const uiMessages: UIMessage[] = result.data.map((m) => ({
          id: m.id,
          role: m.role as "user" | "assistant",
          parts: [{ type: "text" as const, text: m.content || "" }],
          createdAt: new Date(m.createdAt),
        }));
        setMessages(uiMessages);
        setCurrentChatId(sessionId);
        lastSavedMessagesRef.current = JSON.stringify(
          uiMessages.map((m) => ({
            role: m.role,
            content: m.parts?.[0]?.type === "text" ? m.parts[0].text : "",
          })),
        );
      }
    } catch (error) {
      console.error("Failed to load session messages:", error);
      toast.error(t("failed_load_chat"));
    }
  };

  // Create new chat session
  const handleNewChat = async () => {
    // Clear current messages
    setMessages([]);
    setCurrentChatId(null);
    lastSavedMessagesRef.current = "";
  };

  // Delete chat session
  const handleDeleteSession = async (sessionId: string) => {
    try {
      console.log("[Delete Chat] Starting delete for:", sessionId);
      const result = await deleteChatAction({ chatId: sessionId });
      console.log("[Delete Chat] Result:", result);

      if (result.success && result.data?.deleted) {
        console.log(
          "[Delete Chat] Before filter, sessions:",
          chatSessions.length,
        );
        setChatSessions((prev) => {
          const filtered = prev.filter((s) => s.id !== sessionId);
          console.log("[Delete Chat] After filter, sessions:", filtered.length);
          return filtered;
        });
        if (currentChatId === sessionId) {
          setMessages([]);
          setCurrentChatId(null);
          lastSavedMessagesRef.current = "";
        }
        toast.success(t("chat_deleted"));
      } else {
        console.error(
          "[Delete Chat] Delete failed or no rows deleted:",
          result,
        );
        toast.error(t("failed_delete_chat"));
      }
    } catch (error) {
      console.error("[Delete Chat] Error:", error);
      toast.error(t("failed_delete_chat"));
    }
  };

  // Create session on first message if not exists
  const handleSendMessage = async (messageContent: string) => {
    // If no current session, create one first
    if (!currentChatId && messageContent.trim()) {
      try {
        const title =
          messageContent.substring(0, 50) +
          (messageContent.length > 50 ? "..." : "");
        const result = await createChatAction({ locationId, title });
        if (result.success && result.data) {
          const newSession = result.data as ChatSession;
          setCurrentChatId(newSession.id);
          setChatSessions((prev) => [newSession, ...prev]);
        }
      } catch (error) {
        console.error("Failed to create chat session:", error);
      }
    }

    // Send the message
    sendMessage({
      role: "user",
      parts: [{ type: "text", text: messageContent }],
    });
  };

  // Auto-load daily briefing on first visit
  const hasTriggeredBriefing = useRef(false);
  const isAutoBriefingRef = useRef(false); // Track if this is an auto-triggered briefing that needs saving
  useEffect(() => {
    async function loadDailyBriefing() {
      // Only run once, when no messages, not loading, and subscription is checked
      if (
        hasTriggeredBriefing.current ||
        !initialMessagesLoaded ||
        !subscriptionChecked ||
        messages.length > 0 ||
        upgradeRequired ||
        isLoading
      ) {
        return;
      }

      try {
        const result = await checkAndLoadBriefing({
          locationId,
          cooldownHours: 8,
        });

        if (!result.success || !result.data) return;

        const { canTrigger, messages: cachedMessages } = result.data;

        // If we have cached messages, load them
        if (cachedMessages && cachedMessages.length > 0) {
          const uiMessages: UIMessage[] = cachedMessages.map(
            (m: {
              id: string;
              role: "user" | "assistant";
              content: string;
              createdAt: string;
            }) => ({
              id: m.id,
              role: m.role as "user" | "assistant",
              parts: [{ type: "text" as const, text: m.content }],
              createdAt: new Date(m.createdAt),
            }),
          );
          setMessages(uiMessages);
          hasTriggeredBriefing.current = true;
          return;
        }

        // If can trigger new briefing, auto-send request
        if (canTrigger) {
          hasTriggeredBriefing.current = true;
          isAutoBriefingRef.current = true; // Mark as auto-briefing to save when done
          sendMessage({
            role: "user",
            parts: [{ type: "text", text: t("prompt_daily_briefing") }],
          });
        }
      } catch (error) {
        console.error("Failed to load daily briefing:", error);
      }
    }

    loadDailyBriefing();
  }, [
    locationId,
    initialMessagesLoaded,
    subscriptionChecked,
    messages.length,
    upgradeRequired,
    isLoading,
    setMessages,
    sendMessage,
    t,
  ]);

  // Save messages when AI finishes
  const prevStatusRef = useRef(status);
  useEffect(() => {
    const wasLoading =
      prevStatusRef.current === "streaming" ||
      prevStatusRef.current === "submitted";
    const isNowReady = status === "ready";

    if (wasLoading && isNowReady && messages.length > 0) {
      const storedMsgs: StoredMessage[] = messages
        .filter((m) => m.role === "user" || m.role === "assistant")
        .map((m) => {
          const msgWithDate = m as UIMessage & { createdAt?: Date };
          return {
            id: m.id,
            role: m.role as "user" | "assistant",
            content: getMessageText(m),
            createdAt:
              msgWithDate.createdAt?.toISOString() || new Date().toISOString(),
          };
        })
        .filter((m) => m.content);

      if (storedMsgs.length > 0) {
        // Save auto-briefing to database for cooldown tracking
        if (isAutoBriefingRef.current) {
          isAutoBriefingRef.current = false; // Reset flag
          saveBriefing({
            locationId,
            briefingType: "daily_overview",
            summary: { messages: storedMsgs },
          })
            .then((result) => {
              if (result.success) {
                console.log(
                  "[Daily Briefing] Saved to database for cooldown tracking",
                );
              }
            })
            .catch((error) => {
              console.error("[Daily Briefing] Failed to save:", error);
            });
        }
      }
    }

    prevStatusRef.current = status;
  }, [status, locationId, messages]);

  // Initialize tab chat (load or create)
  useEffect(() => {
    async function initTabChat() {
      try {
        // Get or create chat for overview tab
        const chat = await getOrCreateTabChatAction({
          locationId,
          tabName: "overview",
        });

        if (chat && chat.success && chat.data) {
          setCurrentChatId(chat.data.id);

          // Load chat history
          const historyResult = await getChatMessagesAction({
            chatId: chat.data.id,
          });
          if (
            historyResult &&
            historyResult.success &&
            historyResult.data &&
            historyResult.data.length > 0
          ) {
            const uiMessages = historyResult.data.map(
              (msg: {
                id: string;
                role: "user" | "assistant" | "system" | "data";
                content: string | null;
                createdAt: Date;
              }) => ({
                id: msg.id,
                role: msg.role,
                content: msg.content || "",
                createdAt: msg.createdAt,
              }),
            ) as unknown as UIMessage[];
            setMessages(uiMessages);
          }

          setInitialMessagesLoaded(true);
        }
      } catch (error) {
        console.error("[Tab Chat] Failed to initialize:", error);
        setInitialMessagesLoaded(true); // Continue even if failed
      }
    }

    initTabChat();
  }, [locationId, setMessages]);

  // Auto-scroll
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isLoading]);

  // Check for approval requests
  useEffect(() => {
    messages.forEach((msg) => {
      if (msg.role === "assistant") {
        const parts = msg.parts || [];
        parts.forEach((part) => {
          if (part.type === "tool-result" && "output" in part && part.output) {
            const result = part.output as {
              requiresApproval?: boolean;
              action?: string;
              preview?: string;
              data?: Record<string, unknown>;
            };

            if (result?.requiresApproval && result.action && result.preview) {
              setPendingApproval({
                action: result.action as "reply_to_review" | "create_post",
                preview: result.preview,
                data: result.data || {},
              });
            }
          }
        });
      }
    });
  }, [messages]);

  const handleInputChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setInput(e.target.value);
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
      textareaRef.current.style.height = `${textareaRef.current.scrollHeight}px`;
    }
  };

  const handleSubmit = (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!input.trim() || isLoading || upgradeRequired) return;

    handleSendMessage(input);
    setInput("");
  };

  const handleActionClick = (action: PendingAction) => {
    setSelectedAction(action);
    // Open approval modal
    const actionData = action.actionData as Record<string, unknown> | null;
    setPendingApproval({
      action: action.actionType as "reply_to_review" | "create_post",
      preview: action.reasoning || "",
      data: actionData || {},
    });
  };

  const handleApprove = async (editedContent?: string) => {
    if (!pendingApproval || !selectedAction) return;

    const { action } = pendingApproval;

    try {
      // Build modifications if content was edited
      const modifications: Record<string, unknown> = {};
      if (editedContent) {
        if (action === "reply_to_review") {
          modifications.suggestedReply = editedContent;
        } else if (action === "create_post") {
          modifications.content = editedContent;
        }
      }

      // Approve the action via the proper server action
      const result = await approveAgentAction({
        actionId: selectedAction.id,
        modifications:
          Object.keys(modifications).length > 0 ? modifications : undefined,
      });

      if (result.success) {
        toast.success(
          action === "reply_to_review"
            ? t("reply_posted_successfully")
            : t("post_published"),
        );

        // Remove from pending actions
        setPendingActions((prev) =>
          prev.filter((a) => a.id !== selectedAction.id),
        );
        setSelectedAction(null);
      } else {
        toast.error(result.error || t("error_executing_action"));
      }
    } catch (error) {
      console.error("Error approving action:", error);
      toast.error(t("error_executing_action"));
    }

    setPendingApproval(null);
  };

  const handleReject = async (reason?: string) => {
    if (!selectedAction) return;

    try {
      // Reject the action via the proper server action
      const result = await rejectAgentAction({
        actionId: selectedAction.id,
        reason: reason || undefined,
      });

      if (result.success) {
        toast.info(t("action_cancelled"));

        // Remove from pending actions
        setPendingActions((prev) =>
          prev.filter((a) => a.id !== selectedAction.id),
        );
        setSelectedAction(null);
      } else {
        toast.error(result.error || t("error_rejecting_action"));
      }
    } catch (error) {
      console.error("Error rejecting action:", error);
      toast.error(t("error_rejecting_action"));
    }

    setPendingApproval(null);
  };

  // Note: Stored messages available via getTabMessages if needed

  return (
    <div className="flex flex-row w-full h-full min-h-0 overflow-hidden">
      {/* Chat Area */}
      <div className="flex-1 flex flex-col bg-mesh min-h-0 overflow-hidden relative">
        {/* Watermark Logo - Always visible */}
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-0">
          <img
            src="/nnh-logo.png"
            alt=""
            className="w-32 h-32 object-contain opacity-[0.12]"
          />
        </div>
        {/* Empty State OR Messages */}
        <div className="relative z-10 flex-1 flex flex-col min-h-0">
          {messages.length === 0 && !isLoading && initialMessagesLoaded ? (
            <ChatEmptyState
              locationName={location.locationName}
              onPromptClick={(prompt) => {
                if (!upgradeRequired) {
                  sendMessage({
                    role: "user",
                    parts: [{ type: "text", text: prompt }],
                  });
                }
              }}
              upgradeRequired={upgradeRequired}
            />
          ) : (
            <>
              {/* Messages */}
              <div
                className="flex-1 overflow-y-auto p-4 space-y-4"
                ref={scrollRef}
              >
                {messages.map((message: UIMessage) => {
                  if (message.role === "system") return null;

                  const isUser = message.role === "user";
                  const messageText = getMessageText(message);

                  const toolInvocations = (
                    message.parts?.filter(
                      (part) => part.type === "tool-invocation",
                    ) || []
                  ).map((toolPart) => {
                    const invocation = toolPart as unknown as {
                      type: "tool-invocation";
                      toolCallId: string;
                      toolName: string;
                      args: Record<string, unknown>;
                      state: "partial-call" | "call" | "result";
                      result?: unknown;
                    };
                    return {
                      toolCallId: invocation.toolCallId,
                      toolName: invocation.toolName,
                      state: invocation.state,
                      args: invocation.args,
                      result: invocation.result,
                    };
                  });

                  const hasToolParts = toolInvocations.length > 0;

                  // Check for review reply approval
                  const reviewContextData = toolInvocations.find(
                    (tool) =>
                      tool.state === "result" &&
                      tool.toolName === "get_review_context" &&
                      tool.result,
                  );

                  let dnaSettings: {
                    tone: string;
                    emojis: boolean;
                    discount: boolean;
                  } | null = null;
                  let reviewId: string | null = null;

                  if (reviewContextData?.result) {
                    const result = reviewContextData.result as {
                      reviewId?: string;
                      dnaSettings?: {
                        tone: string;
                        useEmojis: boolean;
                        allowDiscount: boolean;
                      };
                    };
                    reviewId = result.reviewId || null;
                    if (result.dnaSettings) {
                      dnaSettings = {
                        tone: result.dnaSettings.tone,
                        emojis: result.dnaSettings.useEmojis,
                        discount: result.dnaSettings.allowDiscount || false,
                      };
                    }
                  }

                  const isGeneratedReply =
                    !isUser &&
                    reviewId &&
                    dnaSettings &&
                    messageText &&
                    messageText.length > 20;

                  if (!messageText && !hasToolParts) return null;

                  return (
                    <div
                      key={message.id}
                      className={cn(
                        "flex gap-3 animate-in slide-in-from-bottom-2 fade-in duration-300",
                        isUser ? "justify-end" : "justify-start",
                      )}
                    >
                      {!isUser && (
                        <Avatar className="h-8 w-8 shrink-0">
                          <AvatarFallback className="bg-zinc-800">
                            <Bot className="h-4 w-4 text-white/70" />
                          </AvatarFallback>
                        </Avatar>
                      )}

                      <div
                        className={cn(
                          "flex flex-col gap-2 max-w-[80%] group",
                          isUser && "items-end",
                        )}
                      >
                        {!isUser && hasToolParts && (
                          <ThoughtProcess tools={toolInvocations} />
                        )}

                        {messageText && (
                          <div className="relative">
                            <div
                              className={cn(
                                isUser
                                  ? "whitespace-pre-wrap text-sm leading-relaxed bg-primary text-primary-foreground rounded-2xl rounded-te-sm px-4 py-3"
                                  : "bg-zinc-900 text-foreground rounded-2xl rounded-ts-sm px-4 py-3",
                              )}
                            >
                              {isUser ? (
                                messageText
                              ) : (
                                <MarkdownRenderer
                                  content={messageText}
                                  basePath={`/dashboard/locations/${locationId}`}
                                />
                              )}
                            </div>

                            {/* Message Actions */}
                            <div
                              className={cn(
                                "absolute top-0 flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity",
                                isUser ? "end-full me-2" : "start-full ms-2",
                              )}
                            >
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-7 w-7 hover:bg-muted"
                                onClick={() => {
                                  navigator.clipboard.writeText(messageText);
                                  toast.success(t("copied_to_clipboard"));
                                }}
                                title={t("copy_message")}
                              >
                                <Copy className="h-3.5 w-3.5" />
                              </Button>
                              {!isUser && (
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="h-7 w-7 hover:bg-muted"
                                  onClick={() => {
                                    toast.info(t("regenerating_response"));
                                  }}
                                  title={t("regenerate_response")}
                                >
                                  <RefreshCw className="h-3.5 w-3.5" />
                                </Button>
                              )}
                              {isUser && (
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="h-7 w-7 hover:bg-muted"
                                  onClick={() => {
                                    setInput(messageText);
                                    toast.info(t("message_copied_to_input"));
                                  }}
                                  title={t("edit_message")}
                                >
                                  <Edit2 className="h-3.5 w-3.5" />
                                </Button>
                              )}
                            </div>
                          </div>
                        )}

                        {/* Feedback buttons */}
                        {!isUser && messageText && (
                          <div className="flex items-center gap-1 mt-1">
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-7 px-2 text-xs text-muted-foreground hover:text-green-600 hover:bg-green-50"
                              onClick={() => {
                                toast.success(t("thanks_feedback"));
                              }}
                            >
                              <ThumbsUp className="h-3.5 w-3.5 mr-1" />
                              {t("helpful")}
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-7 px-2 text-xs text-muted-foreground hover:text-red-600 hover:bg-red-50"
                              onClick={() => {
                                toast.info(t("thanks_feedback"));
                              }}
                            >
                              <ThumbsDown className="h-3.5 w-3.5 mr-1" />
                              {t("not_helpful")}
                            </Button>
                          </div>
                        )}

                        {/* Reply Approval Card */}
                        {isGeneratedReply && reviewId && dnaSettings && (
                          <div className="mt-2 w-full">
                            <ReplyApprovalCard
                              reviewId={reviewId}
                              replyText={messageText}
                              usedDNA={dnaSettings}
                              onApprove={async (reviewId, replyText) => {
                                try {
                                  await executeReplyToReview({
                                    reviewId,
                                    replyText,
                                  });
                                  toast.success(t("reply_posted_successfully"));
                                } catch (error) {
                                  toast.error(t("error_posting_reply"));
                                  throw error;
                                }
                              }}
                            />
                          </div>
                        )}
                      </div>

                      {isUser && (
                        <Avatar className="h-8 w-8 shrink-0">
                          <AvatarFallback className="bg-zinc-700">
                            <User className="h-4 w-4 text-white" />
                          </AvatarFallback>
                        </Avatar>
                      )}
                    </div>
                  );
                })}

                {isLoading && <ChatLoading />}
              </div>

              {/* Input Area */}
              <div
                className={cn(
                  "shrink-0 p-4 border-t border-white/5",
                  upgradeRequired && "opacity-50 pointer-events-none",
                )}
              >
                <form onSubmit={handleSubmit} className="flex items-end gap-2">
                  <Textarea
                    ref={textareaRef}
                    value={input}
                    onChange={handleInputChange}
                    placeholder={
                      upgradeRequired
                        ? t("upgrade_to_use_ai")
                        : t("ask_anything")
                    }
                    disabled={isLoading || upgradeRequired}
                    className="flex-1 min-h-[40px] max-h-[120px] bg-zinc-900/50 border-white/10 rounded-xl resize-none text-sm py-2.5 px-3"
                    rows={1}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && !e.shiftKey) {
                        e.preventDefault();
                        handleSubmit();
                      }
                    }}
                  />
                  <Button
                    onClick={handleSubmit}
                    disabled={isLoading || !input.trim() || upgradeRequired}
                    size="icon"
                    className="h-10 w-10 rounded-xl bg-primary shrink-0"
                    type="button"
                  >
                    {isLoading ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Send className="h-4 w-4" />
                    )}
                  </Button>
                </form>
                <p className="text-[10px] text-muted-foreground text-center mt-2">
                  {t("ai_disclaimer")}
                </p>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Sidebar */}
      <div className="w-80 shrink-0 border-s border-white/5 bg-zinc-950/30 flex flex-col min-h-0 overflow-hidden">
        <QuickStats stats={stats} metrics={metrics} />
        <PendingActionsSection
          actions={pendingActions}
          onActionClick={handleActionClick}
        />
        <AIInsightsSection
          insights={aiInsights}
          recommendations={recommendations}
          onActionClick={(prompt) => {
            if (!upgradeRequired) {
              handleSendMessage(prompt);
            }
          }}
        />
        <ChatHistorySection
          sessions={chatSessions}
          currentSessionId={currentChatId}
          currentMessageCount={messages.length}
          onNewChat={handleNewChat}
          onSelectSession={handleSelectSession}
          onDeleteSession={handleDeleteSession}
          isLoading={loadingSessions}
        />
      </div>

      {/* Approval Dialog */}
      {pendingApproval && (
        <ApprovalDialog
          open={!!pendingApproval}
          onOpenChange={(open) => !open && setPendingApproval(null)}
          action={pendingApproval.action}
          preview={pendingApproval.preview}
          data={pendingApproval.data}
          onApprove={handleApprove}
          onReject={handleReject}
        />
      )}
    </div>
  );
}
