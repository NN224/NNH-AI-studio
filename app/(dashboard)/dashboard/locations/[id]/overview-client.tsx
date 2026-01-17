"use client";

import { useState, useEffect, useRef, useMemo, useCallback } from "react";
import { useRouter } from "next/navigation";
import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport } from "ai";
import { useTranslations } from "next-intl";
import { Send, Bot, User, Loader2, Sparkles, Menu, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Textarea } from "@/components/ui/textarea";
import { Card } from "@/components/ui/card";
import { toast } from "sonner";

// Overview Components
import {
  DailyBriefCard,
  ActionItems,
  EmptyStateOnboarding,
  AILearningIndicator,
  NotificationSettings,
  OverviewErrorBoundary,
  TonightsBrief,
  ProfileHealthScore,
  QuickActions,
} from "@/components/dashboard/overview";

// Actions
import {
  approveReviewDraft,
  rejectReviewDraft,
  updateReviewDraft,
  approveSuggestedPost,
  rejectSuggestedPost,
} from "@/app/actions/overview";
import { triggerDailyBrief } from "@/app/actions/daily-brief";

// Types
import type { LocationDetail } from "@/app/data/locations";
import type { DailyBriefData, AiLearningStats } from "@/app/data/overview";
import { MarkdownRenderer } from "@/components/agent/markdown-renderer";
import { ChatLoading } from "@/components/agent/chat-loading";

// ============================================================================
// Types & Validators
// ============================================================================

// Valid status values for drafts and posts
const DRAFT_STATUSES = ["pending", "approved", "rejected", "edited"] as const;
const POST_STATUSES = ["pending", "approved", "rejected"] as const;

type DraftStatus = (typeof DRAFT_STATUSES)[number];
type PostStatus = (typeof POST_STATUSES)[number];

function isValidDraftStatus(s: string): s is DraftStatus {
  return DRAFT_STATUSES.includes(s as DraftStatus);
}

function isValidPostStatus(s: string): s is PostStatus {
  return POST_STATUSES.includes(s as PostStatus);
}

interface LocationOverviewClientProps {
  location: LocationDetail;
  briefData: DailyBriefData | null;
  learningStats: AiLearningStats | null;
}

// ============================================================================
// Main Component
// ============================================================================

export function LocationOverviewClient({
  location,
  briefData,
  learningStats,
}: LocationOverviewClientProps) {
  const t = useTranslations("overview_page");
  const router = useRouter();
  const locationId = location.id;

  // State
  const [input, setInput] = useState("");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  // Refresh callback for components
  const handleRefresh = () => {
    router.refresh();
  };

  // Refs
  const scrollRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const welcomeInitializedRef = useRef(false);
  const analysisTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Calculate counts (reserved for future use)
  const _hasPendingTasks = briefData
    ? briefData.reviewDrafts.length > 0 || briefData.suggestedPosts.length > 0
    : false;

  // Check if this is a NEW user who needs onboarding
  // Show onboarding only if: no pending tasks AND no unreplied reviews (truly new)
  // pendingReplies is now ALL TIME (not just 24h) for accurate detection
  const isNewUserNeedingOnboarding =
    briefData !== null &&
    briefData.reviewDrafts.length === 0 &&
    briefData.suggestedPosts.length === 0 &&
    briefData.quickStats.pendingReplies === 0;

  // Memoize transformed arrays to prevent unnecessary re-renders
  const memoizedDrafts = useMemo(
    () =>
      briefData?.reviewDrafts.map((d) => ({
        id: d.id,
        reviewId: d.reviewId,
        draftReply: d.draftReply,
        confidence: d.confidence || "0.5",
        status: isValidDraftStatus(d.status) ? d.status : ("pending" as const),
        createdAt: d.createdAt,
      })) ?? [],
    [briefData?.reviewDrafts],
  );

  const memoizedPosts = useMemo(
    () =>
      briefData?.suggestedPosts.map((p) => ({
        id: p.id,
        content: p.content,
        status: isValidPostStatus(p.status) ? p.status : ("pending" as const),
        scheduledFor: p.scheduledFor,
        topicType: p.topicType,
        createdAt: p.createdAt,
      })) ?? [],
    [briefData?.suggestedPosts],
  );

  // Chat transport
  const transport = useMemo(
    () =>
      new DefaultChatTransport({
        api: "/api/chat",
        body: {
          locationId,
          activeTab: "overview",
        },
      }),
    [locationId],
  );

  // Chat hook
  const { messages, sendMessage, setMessages, status } = useChat({
    transport,
    onError: (error) => {
      const errorString = String(error);
      if (
        errorString.includes("AI_NOT_AVAILABLE") ||
        errorString.includes("Upgrade")
      ) {
        toast.error(t("upgrade_required"), {
          action: {
            label: t("upgrade"),
            onClick: () => router.push("/pricing"),
          },
        });
      } else {
        toast.error(t("failed_send_message"));
      }
    },
  });

  const isLoading = status === "streaming" || status === "submitted";

  // Empty state - add welcome message (runs once when briefData loads)
  useEffect(() => {
    // Only run once when component mounts and no messages exist
    // Use ref to prevent re-initialization on re-renders
    if (
      !welcomeInitializedRef.current &&
      messages.length === 0 &&
      briefData !== null
    ) {
      welcomeInitializedRef.current = true;
      const welcomeMessage = getWelcomeMessage(briefData, t);
      setMessages([
        {
          id: "welcome",
          role: "assistant",
          parts: [{ type: "text", text: welcomeMessage }],
        },
      ]);
    }
  }, [briefData, messages.length, setMessages, t]);

  // Auto-scroll to bottom
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  // Cleanup timeout on unmount to prevent memory leaks
  useEffect(() => {
    return () => {
      if (analysisTimeoutRef.current) {
        clearTimeout(analysisTimeoutRef.current);
      }
    };
  }, []);

  // Handle send message
  const handleSend = useCallback(async () => {
    if (!input.trim() || isLoading) return;

    const userMessage = input.trim();
    setInput("");
    textareaRef.current?.focus();

    try {
      await sendMessage({
        role: "user",
        parts: [{ type: "text", text: userMessage }],
      });
    } catch (error) {
      // useChat's onError handles most errors, but catch any unexpected ones
      console.error("[Chat] Unexpected error:", error);
      toast.error(t("failed_send_message"));
    }
  }, [input, isLoading, sendMessage, t]);

  // Handle keyboard shortcuts
  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  // Handle individual draft actions
  const handleApproveDraft = async (draftId: string) => {
    const result = await approveReviewDraft({ draftId });
    if (result.success) {
      toast.success(t("draft_approved"));
      router.refresh();
    } else {
      toast.error(result.error || t("failed_approve_draft"));
    }
  };

  const handleRejectDraft = async (draftId: string) => {
    const result = await rejectReviewDraft({ draftId });
    if (result.success) {
      toast.success(t("draft_rejected"));
      router.refresh();
    } else {
      toast.error(result.error || t("failed_reject_draft"));
    }
  };

  const handleEditDraft = async (draftId: string, newReply: string) => {
    const result = await updateReviewDraft({ draftId, draftReply: newReply });
    if (result.success) {
      toast.success(t("draft_updated"));
      router.refresh();
    } else {
      toast.error(result.error || t("failed_update_draft"));
    }
  };

  // Handle post actions
  const handleApprovePost = async (postId: string) => {
    const result = await approveSuggestedPost({ postId });
    if (result.success) {
      toast.success(t("post_approved"));
      router.refresh();
    } else {
      toast.error(result.error || t("failed_approve_post"));
    }
  };

  const handleRejectPost = async (postId: string) => {
    const result = await rejectSuggestedPost({ postId });
    if (result.success) {
      toast.success(t("post_rejected"));
      router.refresh();
    } else {
      toast.error(result.error || t("failed_reject_post"));
    }
  };

  // 🚀 Handle Start AI Analysis (Onboarding)
  const handleStartAnalysis = async () => {
    setIsAnalyzing(true);

    try {
      const result = await triggerDailyBrief({ locationId });

      if (result.success && result.data) {
        const { draftsCreated, postsCreated } = result.data;

        toast.success(
          <div>
            <p className="font-semibold">{t("analysis_complete")} 🎉</p>
            <p className="text-xs mt-1">
              {t("generated_count", {
                drafts: draftsCreated,
                posts: postsCreated,
              })}
            </p>
          </div>,
        );

        // Refresh page to show new data (with cleanup ref)
        analysisTimeoutRef.current = setTimeout(() => {
          router.refresh();
          setIsAnalyzing(false);
        }, 1500);
      } else {
        toast.error(result.error || t("failed_generate"));
        setIsAnalyzing(false);
      }
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : t("failed_start_analysis"),
      );
      setIsAnalyzing(false);
    }
  };

  // ============================================================================
  // Render
  // ============================================================================

  // 🎯 ONBOARDING: Show empty state with "Start Analysis" button
  // Show ONLY for truly new users OR when currently analyzing
  if (isNewUserNeedingOnboarding || isAnalyzing) {
    return (
      <EmptyStateOnboarding
        locationName={location.locationName}
        onStartAnalysis={handleStartAnalysis}
        isAnalyzing={isAnalyzing}
      />
    );
  }

  return (
    <div className="h-full flex flex-col lg:flex-row gap-6 p-4 lg:p-6 overflow-y-auto lg:overflow-hidden">
      {/* Main Content Area - independently scrollable */}
      <div className="flex-1 flex flex-col gap-6 min-w-0 lg:overflow-y-auto">
        {/* Daily Brief - Only show if there are pending drafts */}
        {briefData && memoizedDrafts.length > 0 && (
          <DailyBriefCard
            userName={location.locationName?.trim().split(" ")[0] || "there"}
            locationId={locationId}
            drafts={memoizedDrafts}
            posts={[]} // Posts are handled in sidebar ActionItems only
            onRefresh={handleRefresh}
          />
        )}

        {/* Profile Health + Tonight's Brief - Side by side */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <ProfileHealthScore location={location} />
          {briefData && (
            <TonightsBrief
              stats={briefData.quickStats}
              pendingDrafts={memoizedDrafts.length}
              pendingPosts={memoizedPosts.length}
              locationName={location.locationName}
            />
          )}
        </div>

        {/* Quick Actions */}
        <QuickActions
          locationId={locationId}
          pendingReviewsCount={location.pendingReviewsCount}
        />

        {/* Agent Chat Interface - Takes flex-1 to fill remaining space */}
        <OverviewErrorBoundary>
          <Card className="flex-1 flex flex-col min-h-[500px] border-brand/20 bg-gradient-to-br from-surface-dark to-zinc-900/50">
            {/* Chat Header */}
            <div className="flex items-center justify-between p-4 border-b border-zinc-800">
              <div className="flex items-center gap-3">
                <div className="size-10 rounded-xl bg-gradient-to-br from-brand to-orange-600 flex items-center justify-center shadow-lg shadow-brand/20">
                  <Sparkles className="size-5 text-white" />
                </div>
                <div>
                  <h2 className="text-lg font-semibold">{t("ai_assistant")}</h2>
                  <p className="text-xs text-muted-foreground">
                    {location.locationName}
                  </p>
                </div>
              </div>

              {/* Mobile sidebar toggle */}
              <Button
                variant="ghost"
                size="sm"
                className="lg:hidden"
                onClick={() => setSidebarOpen(!sidebarOpen)}
              >
                {sidebarOpen ? (
                  <X className="size-5" />
                ) : (
                  <Menu className="size-5" />
                )}
              </Button>
            </div>

            {/* Chat Messages */}
            <div
              ref={scrollRef}
              className="flex-1 overflow-y-auto p-4 space-y-4"
            >
              {messages.map((message, index) => (
                <div
                  key={message.id ?? `msg-${index}`}
                  className={cn(
                    "flex gap-3",
                    message.role === "user" ? "justify-end" : "justify-start",
                  )}
                >
                  {/* Assistant Avatar */}
                  {message.role === "assistant" && (
                    <Avatar className="size-8 shrink-0">
                      <AvatarFallback className="bg-gradient-to-br from-brand to-orange-600">
                        <Bot className="size-4 text-white" />
                      </AvatarFallback>
                    </Avatar>
                  )}

                  {/* Message Content */}
                  <div
                    className={cn(
                      "max-w-[80%] rounded-2xl px-4 py-3",
                      message.role === "user"
                        ? "bg-brand text-white"
                        : "bg-zinc-900/50 border border-zinc-800",
                    )}
                  >
                    {message.role === "assistant" ? (
                      <MarkdownRenderer content={getMessageText(message)} />
                    ) : (
                      <p className="text-sm whitespace-pre-wrap">
                        {getMessageText(message)}
                      </p>
                    )}
                  </div>

                  {/* User Avatar */}
                  {message.role === "user" && (
                    <Avatar className="size-8 shrink-0">
                      <AvatarFallback className="bg-blue-500">
                        <User className="size-4 text-white" />
                      </AvatarFallback>
                    </Avatar>
                  )}
                </div>
              ))}

              {/* Loading Indicator */}
              {isLoading && <ChatLoading />}
            </div>

            {/* Chat Input */}
            <div className="p-4 border-t border-zinc-800">
              <div className="flex gap-2">
                <Textarea
                  ref={textareaRef}
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder={t("chat_placeholder")}
                  className="min-h-[60px] resize-none"
                  disabled={isLoading}
                  aria-label={t("chat_placeholder")}
                  aria-describedby="chat-instructions"
                />
                <Button
                  onClick={handleSend}
                  disabled={!input.trim() || isLoading}
                  className="shrink-0 bg-gradient-to-r from-brand to-orange-600 hover:from-brand/90 hover:to-orange-600/90"
                  aria-label={t("send_message")}
                >
                  {isLoading ? (
                    <Loader2 className="size-5 animate-spin" />
                  ) : (
                    <Send className="size-5" />
                  )}
                </Button>
              </div>
              <p
                id="chat-instructions"
                className="text-xs text-muted-foreground mt-2"
              >
                {t("press_enter")}
              </p>
            </div>
          </Card>
        </OverviewErrorBoundary>
      </div>

      {/* Sidebar - Action Items (Desktop: always visible, Mobile: toggle) */}
      <aside
        className={cn(
          "w-full md:max-w-sm lg:max-w-md space-y-6 shrink-0 lg:overflow-y-auto",
          "transition-all duration-300 ease-in-out",
          // Desktop: always visible
          "lg:block lg:opacity-100 lg:translate-x-0",
          // Mobile: animated toggle
          sidebarOpen
            ? "block opacity-100 translate-x-0"
            : "hidden opacity-0 translate-x-full",
        )}
      >
        {briefData ? (
          <ActionItems
            reviewDrafts={briefData.reviewDrafts}
            suggestedPosts={briefData.suggestedPosts}
            onApproveDraft={handleApproveDraft}
            onRejectDraft={handleRejectDraft}
            onEditDraft={handleEditDraft}
            onApprovePost={handleApprovePost}
            onRejectPost={handleRejectPost}
          />
        ) : (
          <EmptyStateSidebar locationName={location.locationName} />
        )}

        {/* AI Learning Indicator */}
        <OverviewErrorBoundary>
          <AILearningIndicator data={learningStats ?? undefined} />
        </OverviewErrorBoundary>

        {/* Notification Settings */}
        <OverviewErrorBoundary>
          <NotificationSettings />
        </OverviewErrorBoundary>
      </aside>
    </div>
  );
}

// ============================================================================
// Helper Components
// ============================================================================

/**
 * Empty State Sidebar
 * Shown when there's no data yet (new location)
 */
function EmptyStateSidebar({ locationName }: { locationName: string }) {
  const t = useTranslations("overview_page");
  return (
    <Card className="p-6 text-center border-dashed">
      <div className="size-16 mx-auto rounded-full bg-brand/10 flex items-center justify-center mb-4">
        <Sparkles className="size-8 text-brand" />
      </div>
      <h3 className="text-lg font-semibold mb-2">
        {t("welcome_to", { location: locationName })}
      </h3>
      <p className="text-sm text-muted-foreground mb-4">
        {t("assistant_ready")}
      </p>
      <div className="text-xs text-muted-foreground space-y-1">
        <p>✓ {t("auto_reply")}</p>
        <p>✓ {t("post_ideas")}</p>
        <p>✓ {t("smart_insights")}</p>
      </div>
    </Card>
  );
}

// ============================================================================
// Helper Functions
// ============================================================================

interface MessagePart {
  type: string;
  text?: string;
}

interface UIMessage {
  parts?: MessagePart[];
  content?: string | unknown;
}

/**
 * Extract text content from UIMessage
 */
function getMessageText(message: UIMessage): string {
  // Try parts first
  if (message.parts && Array.isArray(message.parts)) {
    const textParts = message.parts
      .filter((part) => part.type === "text")
      .map((part) => part.text || "")
      .filter(Boolean)
      .join("");
    if (textParts) return textParts;
  }

  // Fallback to content property
  if (typeof message.content === "string") {
    return message.content;
  }

  return "";
}

/**
 * Generate welcome message based on brief data
 */
function getWelcomeMessage(
  briefData: DailyBriefData,
  t: (key: string, params?: Record<string, string | number>) => string,
): string {
  const { reviewDrafts, suggestedPosts, quickStats } = briefData;

  // New location - no data yet
  if (
    reviewDrafts.length === 0 &&
    suggestedPosts.length === 0 &&
    quickStats.newReviews24h === 0
  ) {
    return `# ${t("welcome_greeting")} 👋

${t("what_can_help")}
- 🌟 ${t("draft_replies")}
- 📝 ${t("create_posts")}
- 📊 ${t("analyze_performance")}
- 💡 ${t("suggest_improvements")}

**${t("getting_started")}**
- ${t("ask_anything")}
- ${t("start_generating")}
- ${t("approve_edit_reject")}

${t("try_asking")}`;
  }

  // Has pending tasks
  if (reviewDrafts.length > 0 || suggestedPosts.length > 0) {
    const parts = [];

    if (reviewDrafts.length > 0) {
      parts.push(
        `📝 **${t("review_drafts_ready", { count: reviewDrafts.length })}**`,
      );
    }

    if (suggestedPosts.length > 0) {
      parts.push(
        `📱 **${t("post_suggestions_waiting", { count: suggestedPosts.length })}**`,
      );
    }

    if (quickStats.urgentReviews > 0) {
      parts.push(
        `⚠️ **${t("urgent_needs_attention", { count: quickStats.urgentReviews })}**`,
      );
    }

    return `# ${t("lets_tackle")} 🚀

${parts.join("\n")}

${t("check_sidebar")}

${t("what_focus_today")}`;
  }

  // Has activity but no pending tasks
  const ratingPart = quickStats.averageRating24h
    ? ` ${t("with_avg_rating", { rating: quickStats.averageRating24h.toFixed(1) })}`
    : "";

  return `# ${t("all_caught_up")} ✅

${t("new_reviews_24h", { count: quickStats.newReviews24h })}${ratingPart}.

${t("no_pending_now")}

${t("how_help_today")}`;
}
