"use client";

import { useState, useEffect, useRef, useMemo, useCallback } from "react";
import { useRouter } from "next/navigation";
import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport } from "ai";
import { useTranslations } from "next-intl";
import { Send, Loader2, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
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

// Chat Components
import { ChatSidebar, ChatHeader, ChatMessages } from "./_components/chat";

// Actions
import { triggerDailyBrief } from "@/app/actions/daily-brief";
import { postReply } from "@/app/actions/reviews";
import {
  getOrCreateTabChatAction,
  getChatMessagesAction,
  saveChatMessagesAction,
} from "@/app/actions/chat";
import {
  approveReviewDraft,
  rejectReviewDraft,
  updateReviewDraft,
  approveSuggestedPost,
  rejectSuggestedPost,
} from "@/app/actions/overview";

// Types
import type { LocationDetail } from "@/app/data/locations";
import type {
  DailyBriefData,
  AiLearningStats,
  DraftStatus,
  PostStatus,
} from "@/app/data/overview";
import { ChatLoading } from "@/components/agent/chat-loading";
import { EmptyChatState } from "@/components/agent/empty-chat-state";
import { PendingApprovalsBanner } from "@/components/agent/pending-approvals-banner";
import { useUserPlan } from "@/hooks/use-user-plan";
import { useChatManagement } from "./_hooks/use-chat-management";
import { useAIAccess } from "@/hooks/use-ai-access";
import { AIUpgradePrompt } from "@/components/billing";

// ============================================================================
// Constants & Validators
// ============================================================================

// Valid status values for drafts and posts (must match types from overview.ts)
const DRAFT_STATUSES: readonly DraftStatus[] = [
  "pending",
  "approved",
  "rejected",
  "edited",
];
const POST_STATUSES: readonly PostStatus[] = [
  "pending",
  "approved",
  "rejected",
];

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
  const { features } = useUserPlan();

  // Chat Management Hook
  const {
    currentChatId,
    chatList,
    isLoadingChats,
    isCreatingChat,
    isDeleting,
    selectChat,
    createNewChat,
    deleteAllChats,
    refreshChatList,
  } = useChatManagement({
    locationId,
    tabName: "overview",
  });

  // State
  const [input, setInput] = useState("");
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isLoadingHistory, setIsLoadingHistory] = useState(false);
  const [historyLoaded, setHistoryLoaded] = useState(false);
  const [historyError, setHistoryError] = useState<string | null>(null);

  // Refs
  const scrollRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const analysisTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const saveTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const lastSavedMessagesRef = useRef<string>("");
  const latestMessagesRef = useRef<
    Array<{ role: "user" | "assistant" | "system" | "data"; content: string }>
  >([]);
  const latestMessagesJsonRef = useRef<string>("");
  const loadRequestIdRef = useRef<number>(0);
  const isCreatingChatRef = useRef<boolean>(false);

  // Refresh callback for components
  const handleRefresh = () => {
    router.refresh();
  };

  // Check if this is a NEW user who needs onboarding
  const isNewUserNeedingOnboarding =
    briefData !== null &&
    briefData.reviewDrafts.length === 0 &&
    briefData.suggestedPosts.length === 0 &&
    briefData.quickStats.pendingReplies === 0;

  // Memoize transformed arrays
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

  // AI Access hook for unified error handling
  const {
    showUpgradeDialog,
    setShowUpgradeDialog,
    handleAIError,
    dismissUpgrade,
  } = useAIAccess();

  // Chat hook
  const { messages, sendMessage, setMessages, status } = useChat({
    transport,
    onError: (error) => {
      if (!handleAIError(error)) {
        toast.error(t("failed_send_message"));
      }
    },
  });

  const isLoading = status === "streaming" || status === "submitted";
  const isChatEmpty = !isLoadingHistory && messages.length === 0;

  // Cleanup timeouts on unmount to prevent memory leaks
  useEffect(() => {
    return () => {
      if (analysisTimeoutRef.current) {
        clearTimeout(analysisTimeoutRef.current);
        analysisTimeoutRef.current = null;
      }
      if (saveTimeoutRef.current) {
        clearTimeout(saveTimeoutRef.current);
        saveTimeoutRef.current = null;
      }
    };
  }, []);

  // Load chat history (lazy - only when needed)
  const loadChatHistory = useCallback(
    async (targetChatId?: string | null) => {
      // Increment request ID to track this specific request
      const thisRequestId = ++loadRequestIdRef.current;

      setIsLoadingHistory(true);
      setHistoryError(null);

      try {
        let activeChatId = targetChatId ?? currentChatId;

        if (!activeChatId) {
          // Prevent duplicate chat creation from concurrent calls
          if (isCreatingChatRef.current) {
            return;
          }
          isCreatingChatRef.current = true;

          try {
            const chatResult = await getOrCreateTabChatAction({
              locationId,
              tabName: "overview",
            });

            const createdChat =
              chatResult.success && chatResult.data ? chatResult.data : null;
            if (createdChat) {
              activeChatId = createdChat.id;
            }
          } finally {
            isCreatingChatRef.current = false;
          }
        }

        // Check if a newer request was started - if so, abort this one
        if (thisRequestId !== loadRequestIdRef.current) return;

        if (activeChatId) {
          const messagesResult = await getChatMessagesAction({
            chatId: activeChatId,
          });

          // Check again after async operation
          if (thisRequestId !== loadRequestIdRef.current) return;

          if (
            messagesResult.success &&
            messagesResult.data &&
            messagesResult.data.length > 0
          ) {
            const loadedMessages = messagesResult.data
              .filter((m) => m.role === "user" || m.role === "assistant")
              .map((m) => ({
                id: m.id,
                role: m.role as "user" | "assistant",
                parts: [{ type: "text" as const, text: m.content || "" }],
              }));

            if (loadedMessages.length > 0) {
              setMessages(loadedMessages);
              lastSavedMessagesRef.current = JSON.stringify(
                loadedMessages.map((m) => ({
                  role: m.role,
                  content: m.parts[0].text,
                })),
              );
            } else {
              setMessages([]);
            }
          } else {
            setMessages([]);
          }
        } else {
          if (thisRequestId === loadRequestIdRef.current) {
            setHistoryError(t("failed_load_chat_history"));
            toast.error(t("failed_load_chat_history"));
          }
        }
      } catch (error) {
        if (thisRequestId === loadRequestIdRef.current) {
          console.error("[Chat] Failed to load history:", error);
          setHistoryError(t("failed_load_chat_history"));
          toast.error(t("failed_load_chat_history"));
        }
      } finally {
        if (thisRequestId === loadRequestIdRef.current) {
          setIsLoadingHistory(false);
          setHistoryLoaded(true);
        }
      }
    },
    [currentChatId, locationId, setMessages, t],
  );

  // Handle chat selection
  const handleSelectChat = useCallback(
    async (nextChatId: string) => {
      if (!nextChatId || nextChatId === currentChatId) return;
      selectChat(nextChatId);
      setMessages([]);
      lastSavedMessagesRef.current = "";
      await loadChatHistory(nextChatId);
    },
    [currentChatId, loadChatHistory, selectChat, setMessages],
  );

  // Memoize messages to save (avoid re-computing on every render)
  const messagesToSave = useMemo(
    () =>
      messages.map((m) => ({
        role: m.role as "user" | "assistant" | "system" | "data",
        content:
          m.parts
            ?.filter(
              (p): p is { type: "text"; text: string } => p.type === "text",
            )
            .map((p) => p.text)
            .join("") || "",
      })),
    [messages],
  );

  const messagesJson = useMemo(
    () => JSON.stringify(messagesToSave),
    [messagesToSave],
  );

  // Save messages when they change (debounced)
  useEffect(() => {
    latestMessagesRef.current = messagesToSave;
    latestMessagesJsonRef.current = messagesJson;

    if (!currentChatId || messages.length === 0 || isLoading || !historyLoaded)
      return;

    if (messagesJson === lastSavedMessagesRef.current) return;

    if (saveTimeoutRef.current) {
      clearTimeout(saveTimeoutRef.current);
    }

    saveTimeoutRef.current = setTimeout(async () => {
      const pendingMessages = latestMessagesRef.current;
      const pendingJson = latestMessagesJsonRef.current;
      try {
        await saveChatMessagesAction({
          chatId: currentChatId,
          messages: pendingMessages,
        });
        lastSavedMessagesRef.current = pendingJson;
      } catch (error) {
        console.error("[Chat] Failed to save messages:", error);
      }
    }, 2000); // Increased from 1s to 2s for less frequent saves

    return () => {
      if (saveTimeoutRef.current) {
        clearTimeout(saveTimeoutRef.current);
      }

      // On cleanup, attempt to save pending messages synchronously using sendBeacon
      const pendingJson = latestMessagesJsonRef.current;
      if (
        currentChatId &&
        pendingJson &&
        pendingJson !== lastSavedMessagesRef.current
      ) {
        // Try sendBeacon for reliable background save during unload
        if (typeof navigator !== "undefined" && navigator.sendBeacon) {
          const payload = JSON.stringify({
            chatId: currentChatId,
            messages: latestMessagesRef.current,
          });
          const blob = new Blob([payload], { type: "application/json" });

          // Attempt sendBeacon to /api/chat/save endpoint
          // Note: This requires a corresponding API endpoint that accepts POST
          const sent = navigator.sendBeacon("/api/chat/save", blob);

          if (!sent) {
            // Fallback: attempt synchronous save (may be cancelled by browser)
            console.warn("[Chat] sendBeacon failed, messages may not be saved");
          }
        }
      }
    };
  }, [
    currentChatId,
    messagesToSave,
    messagesJson,
    messages.length,
    isLoading,
    historyLoaded,
  ]);

  // Register beforeunload handler for reliable save on navigation/close
  useEffect(() => {
    const handleBeforeUnload = () => {
      const pendingJson = latestMessagesJsonRef.current;
      if (
        currentChatId &&
        pendingJson &&
        pendingJson !== lastSavedMessagesRef.current
      ) {
        if (typeof navigator !== "undefined" && navigator.sendBeacon) {
          const payload = JSON.stringify({
            chatId: currentChatId,
            messages: latestMessagesRef.current,
          });
          const blob = new Blob([payload], { type: "application/json" });
          navigator.sendBeacon("/api/chat/save", blob);
        }
      }
    };

    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => {
      window.removeEventListener("beforeunload", handleBeforeUnload);
    };
  }, [currentChatId]);

  // Auto-scroll to bottom
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  // Cleanup timeouts on unmount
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

    // Lazy load chat history on first message
    if (!historyLoaded && messages.length === 0) {
      await loadChatHistory();
    }

    const userMessage = input.trim();
    setInput("");
    textareaRef.current?.focus();

    try {
      await sendMessage({
        role: "user",
        parts: [{ type: "text", text: userMessage }],
      });
    } catch (error) {
      console.error("[Chat] Unexpected error:", error);
      toast.error(t("failed_send_message"));
    }
  }, [
    input,
    isLoading,
    sendMessage,
    t,
    historyLoaded,
    messages.length,
    loadChatHistory,
  ]);

  // Handle keyboard shortcuts
  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  // Handle AI-generated reply approval
  const handleAgentApproveReply = useCallback(
    async (reviewId: string, replyText: string) => {
      const result = await postReply({ reviewId, replyText });
      if (result.success) {
        toast.success(t("reply_posted"));
        router.refresh();
      } else {
        throw new Error(result.error || t("failed_post_reply"));
      }
    },
    [router, t],
  );

  // Handle suggested prompt from EmptyChatState
  const handleSuggestedPrompt = useCallback(
    async (prompt: string) => {
      if (!prompt.trim() || isLoading) return;

      // Lazy load chat history on first interaction
      if (!historyLoaded && messages.length === 0) {
        await loadChatHistory();
      }

      try {
        await sendMessage({
          role: "user",
          parts: [{ type: "text", text: prompt }],
        });
      } catch (error) {
        console.error("[Chat] Error sending suggested prompt:", error);
        toast.error(t("failed_send_message"));
      }
    },
    [
      isLoading,
      sendMessage,
      t,
      historyLoaded,
      messages.length,
      loadChatHistory,
    ],
  );

  // Handle Start AI Analysis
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
  // ActionItems Handlers
  // ============================================================================

  const handleApproveDraft = async (draftId: string) => {
    const result = await approveReviewDraft({ draftId });
    if (!result.success) {
      throw new Error(result.error || t("failed_to_approve"));
    }
    handleRefresh();
  };

  const handleRejectDraft = async (draftId: string) => {
    const result = await rejectReviewDraft({ draftId });
    if (!result.success) {
      throw new Error(result.error || t("failed_to_reject"));
    }
    handleRefresh();
  };

  const handleEditDraft = async (draftId: string, newReply: string) => {
    const result = await updateReviewDraft({ draftId, draftReply: newReply });
    if (!result.success) {
      throw new Error(result.error || t("failed_to_update"));
    }
    handleRefresh();
  };

  const handleApprovePost = async (postId: string) => {
    const result = await approveSuggestedPost({ postId });
    if (!result.success) {
      throw new Error(result.error || t("failed_to_approve"));
    }
    handleRefresh();
  };

  const handleRejectPost = async (postId: string) => {
    const result = await rejectSuggestedPost({ postId });
    if (!result.success) {
      throw new Error(result.error || t("failed_to_reject"));
    }
    handleRefresh();
  };

  // ============================================================================
  // Render
  // ============================================================================

  // ONBOARDING: Show empty state with "Start Analysis" button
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
    <div className="flex flex-col h-full overflow-hidden">
      {/* Two-Column Layout */}
      <div className="flex-1 flex overflow-hidden">
        {/* Left Column: Main Content */}
        <div className="flex-1 flex flex-col gap-6 p-4 lg:p-6 overflow-auto">
          {/* Pending Approvals Banner */}
          <PendingApprovalsBanner
            locationId={locationId}
            type="reviews"
            className="shrink-0"
          />

          {/* Daily Brief - Only show if there are pending drafts */}
          {briefData && memoizedDrafts.length > 0 && (
            <DailyBriefCard
              userName={location.locationName?.trim().split(" ")[0] || "there"}
              locationId={locationId}
              drafts={memoizedDrafts}
              posts={[]}
              onRefresh={handleRefresh}
            />
          )}

          {/* Profile Health + Tonight's Brief */}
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

          {/* Chat Interface */}
          <OverviewErrorBoundary>
            <Card className="flex-1 flex flex-col min-h-[500px] border-brand/20 bg-gradient-to-br from-surface-dark to-zinc-900/50">
              {/* Desktop Header - Simple branding only */}
              <ChatHeader
                locationName={location.locationName}
                showHistoryControls={false}
                className="hidden lg:flex"
              />

              {/* Mobile Header - With history controls */}
              <ChatHeader
                locationName={location.locationName}
                showHistoryControls={true}
                currentChatId={currentChatId}
                chatList={chatList}
                isLoadingChats={isLoadingChats}
                isCreatingChat={isCreatingChat}
                onChatSelect={handleSelectChat}
                onNewChat={createNewChat}
                className="lg:hidden"
              />

              {/* Chat Content */}
              {isLoadingHistory ? (
                <div className="flex-1 flex items-center justify-center">
                  <div className="flex flex-col items-center gap-3 text-muted-foreground">
                    <Loader2 className="size-6 animate-spin text-brand" />
                    <span className="text-sm">
                      {t("loading_chat_history") || "Loading chat history..."}
                    </span>
                  </div>
                </div>
              ) : historyError ? (
                <div className="flex-1 flex items-center justify-center">
                  <div className="flex flex-col items-center gap-3 text-muted-foreground">
                    <Sparkles className="size-6 text-brand" />
                    <span className="text-sm">{historyError}</span>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => loadChatHistory()}
                    >
                      {t("retry")}
                    </Button>
                  </div>
                </div>
              ) : isChatEmpty ? (
                <EmptyChatState
                  locationId={locationId}
                  activeTab="overview"
                  onSuggestedPrompt={handleSuggestedPrompt}
                  upgradeRequired={!features.ai}
                />
              ) : (
                <>
                  {/* Messages */}
                  <div
                    ref={scrollRef}
                    className="flex-1 overflow-y-auto p-4 space-y-4"
                  >
                    <ChatMessages
                      messages={messages}
                      locationId={locationId}
                      onApproveReply={handleAgentApproveReply}
                    />
                    {isLoading && <ChatLoading />}
                  </div>

                  {/* Input */}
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
                      />
                      <Button
                        onClick={handleSend}
                        disabled={!input.trim() || isLoading}
                        className="shrink-0 bg-gradient-to-r from-brand to-orange-600 hover:from-brand/90 hover:to-orange-600/90"
                        aria-label={
                          isLoading ? t("sending") : t("send_message")
                        }
                      >
                        {isLoading ? (
                          <Loader2 className="size-5 animate-spin" />
                        ) : (
                          <Send className="size-5" />
                        )}
                      </Button>
                    </div>
                  </div>
                </>
              )}
            </Card>
          </OverviewErrorBoundary>
        </div>

        {/* Right Column: Sidebar (Desktop only) */}
        <aside className="hidden lg:flex lg:w-96 flex-col border-l border-border overflow-auto">
          {/* Chat Sidebar */}
          <ChatSidebar
            currentChatId={currentChatId}
            chatList={chatList}
            isLoadingChats={isLoadingChats}
            onChatSelect={handleSelectChat}
            onNewChat={createNewChat}
            onDeleteAll={deleteAllChats}
            onRefresh={refreshChatList}
            isDeleting={isDeleting}
          />

          {/* Action Items */}
          {briefData && (
            <OverviewErrorBoundary>
              <ActionItems
                reviewDrafts={briefData.reviewDrafts}
                suggestedPosts={briefData.suggestedPosts}
                onApproveDraft={handleApproveDraft}
                onRejectDraft={handleRejectDraft}
                onEditDraft={handleEditDraft}
                onApprovePost={handleApprovePost}
                onRejectPost={handleRejectPost}
              />
            </OverviewErrorBoundary>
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

      {/* AI Upgrade Dialog */}
      <AIUpgradePrompt
        variant="dialog"
        open={showUpgradeDialog}
        onOpenChange={setShowUpgradeDialog}
        onDismiss={dismissUpgrade}
        feature="AI Chat"
      />
    </div>
  );
}
