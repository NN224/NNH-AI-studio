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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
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
import { postReply } from "@/app/actions/reviews";
import {
  getOrCreateTabChatAction,
  getChatsAction,
  getChatMessagesAction,
  createChatAction,
  deleteAllChatsAction,
  saveChatMessagesAction,
} from "@/app/actions/chat";

// Types
import type { LocationDetail } from "@/app/data/locations";
import type { DailyBriefData, AiLearningStats } from "@/app/data/overview";
import { ChatLoading } from "@/components/agent/chat-loading";
import { ToolMessageRenderer } from "@/components/agent/tool-message-renderer";
import { EmptyChatState } from "@/components/agent/empty-chat-state";
import { PendingApprovalsBanner } from "@/components/agent/pending-approvals-banner";
import { useUserPlan } from "@/hooks/use-user-plan";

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
  const { features } = useUserPlan();

  // State
  const [input, setInput] = useState("");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [chatId, setChatId] = useState<string | null>(null);
  const [isLoadingHistory, setIsLoadingHistory] = useState(true);
  const [historyLoaded, setHistoryLoaded] = useState(false);
  const [historyError, setHistoryError] = useState<string | null>(null);
  const [historyRetry, setHistoryRetry] = useState(0);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [chatList, setChatList] = useState<
    Array<{
      id: string;
      title: string;
      updatedAt: Date | string | null;
      metadata?: Record<string, unknown> | null;
    }>
  >([]);
  const [isLoadingChats, setIsLoadingChats] = useState(false);
  const [isCreatingChat, setIsCreatingChat] = useState(false);

  // Refresh callback for components
  const handleRefresh = () => {
    router.refresh();
  };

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

  // Note: Welcome message is now handled by EmptyChatState component

  const loadChatList = useCallback(async () => {
    setIsLoadingChats(true);
    try {
      const chatsResult = await getChatsAction({ locationId, limit: 30 });
      if (chatsResult.success && Array.isArray(chatsResult.data)) {
        const overviewChats = chatsResult.data.filter((chat) => {
          const metadata = chat.metadata as { tabName?: string } | null;
          return !metadata?.tabName || metadata.tabName === "overview";
        });
        const mappedChats = overviewChats.map((chat) => ({
          id: chat.id,
          title: chat.title,
          updatedAt: chat.updatedAt ?? chat.createdAt ?? null,
          metadata:
            chat.metadata && typeof chat.metadata === "object"
              ? (chat.metadata as Record<string, unknown>)
              : null,
        }));
        setChatList(mappedChats);
      } else {
        setChatList([]);
      }
    } catch (error) {
      console.error("[Chat] Failed to load chat list:", error);
      setChatList([]);
    } finally {
      setIsLoadingChats(false);
    }
  }, [locationId]);

  const loadChatHistory = useCallback(
    async (targetChatId?: string | null) => {
      setIsLoadingHistory(true);
      setHistoryError(null);

      try {
        let activeChatId = targetChatId ?? chatId;

        if (!activeChatId) {
          const chatResult = await getOrCreateTabChatAction({
            locationId,
            tabName: "overview",
          });

          const createdChat =
            chatResult.success && chatResult.data ? chatResult.data : null;
          if (createdChat) {
            activeChatId = createdChat.id;
            setChatId(createdChat.id);
            setChatList((prev) => {
              const exists = prev.some((chat) => chat.id === createdChat.id);
              if (exists) return prev;
              return [
                {
                  id: createdChat.id,
                  title: createdChat.title,
                  updatedAt: createdChat.createdAt ?? null,
                  metadata: { tabName: "overview" },
                },
                ...prev,
              ];
            });
          }
        }

        if (activeChatId) {
          const messagesResult = await getChatMessagesAction({
            chatId: activeChatId,
          });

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
          }
        } else {
          setHistoryError(t("failed_load_chat_history"));
          toast.error(t("failed_load_chat_history"));
        }
      } catch (error) {
        console.error("[Chat] Failed to load history:", error);
        setHistoryError(t("failed_load_chat_history"));
        toast.error(t("failed_load_chat_history"));
      } finally {
        setIsLoadingHistory(false);
        setHistoryLoaded(true);
      }
    },
    [chatId, locationId, setMessages, t],
  );

  // 💾 Load or create chat on mount + retry
  useEffect(() => {
    let cancelled = false;

    if (!cancelled) {
      void loadChatList();
      void loadChatHistory();
    }

    return () => {
      cancelled = true;
    };
  }, [loadChatHistory, loadChatList, historyRetry]);

  const handleSelectChat = useCallback(
    async (nextChatId: string) => {
      if (!nextChatId || nextChatId === chatId) return;
      setChatId(nextChatId);
      setMessages([]);
      lastSavedMessagesRef.current = "";
      await loadChatHistory(nextChatId);
    },
    [chatId, loadChatHistory, setMessages],
  );

  const handleNewChat = useCallback(async () => {
    if (isCreatingChat) return;
    setIsCreatingChat(true);
    try {
      const created = await createChatAction({
        locationId,
        title: t("new_chat"),
        metadata: { tabName: "overview" },
      });
      if (created.success && created.data?.id) {
        const newChatId = created.data.id;
        setChatId(newChatId);
        setMessages([]);
        lastSavedMessagesRef.current = "";
        setHistoryError(null);
        setIsLoadingHistory(false);
        setHistoryLoaded(true);
        setChatList((prev) => [
          {
            id: newChatId,
            title: created.data?.title ?? t("new_chat"),
            updatedAt: created.data?.createdAt ?? null,
            metadata: { tabName: "overview" },
          },
          ...prev.filter((chat) => chat.id !== newChatId),
        ]);
      } else {
        toast.error(t("failed_create_chat"));
      }
    } catch (error) {
      console.error("[Chat] Failed to create new chat:", error);
      toast.error(t("failed_create_chat"));
    } finally {
      setIsCreatingChat(false);
    }
  }, [isCreatingChat, locationId, setMessages, t]);

  const handleDeleteAllChats = useCallback(async () => {
    try {
      const result = await deleteAllChatsAction({
        locationId,
        tabName: "overview",
      });
      if (result.success) {
        toast.success(
          t("delete_all_chats_success", { count: result.data?.deleted ?? 0 }),
        );
        setChatId(null);
        setMessages([]);
        lastSavedMessagesRef.current = "";
        await loadChatList();
        await loadChatHistory();
      } else {
        toast.error(t("delete_all_chats_failed"));
      }
    } catch (error) {
      console.error("[Chat] Failed to delete all chats:", error);
      toast.error(t("delete_all_chats_failed"));
    }
  }, [loadChatHistory, loadChatList, locationId, setMessages, t]);

  // 💾 Save messages when they change (debounced)
  useEffect(() => {
    // Convert messages to saveable format (extract text from parts)
    const messagesToSave = messages.map((m) => ({
      role: m.role as "user" | "assistant" | "system" | "data",
      content:
        m.parts
          ?.filter(
            (p): p is { type: "text"; text: string } => p.type === "text",
          )
          .map((p) => p.text)
          .join("") || "",
    }));

    const messagesJson = JSON.stringify(messagesToSave);
    latestMessagesRef.current = messagesToSave;
    latestMessagesJsonRef.current = messagesJson;

    if (!chatId || messages.length === 0 || isLoading || !historyLoaded) return;

    // Skip if nothing changed
    if (messagesJson === lastSavedMessagesRef.current) return;

    // Debounce saves
    if (saveTimeoutRef.current) {
      clearTimeout(saveTimeoutRef.current);
    }

    saveTimeoutRef.current = setTimeout(async () => {
      const pendingMessages = latestMessagesRef.current;
      const pendingJson = latestMessagesJsonRef.current;
      try {
        await saveChatMessagesAction({
          chatId,
          messages: pendingMessages,
        });
        lastSavedMessagesRef.current = pendingJson;
      } catch (error) {
        console.error("[Chat] Failed to save messages:", error);
      }
    }, 1000); // Save 1 second after last change

    return () => {
      if (saveTimeoutRef.current) {
        clearTimeout(saveTimeoutRef.current);
        // If there are pending unsaved messages, save them immediately
        const pendingJson = latestMessagesJsonRef.current;
        const pendingMessages = latestMessagesRef.current;
        if (pendingJson !== lastSavedMessagesRef.current) {
          void (async () => {
            try {
              await saveChatMessagesAction({
                chatId,
                messages: pendingMessages,
              });
              lastSavedMessagesRef.current = pendingJson;
            } catch (error) {
              console.error(
                "[Chat] Failed to save messages on unmount:",
                error,
              );
            }
          })();
        }
      }
    };
  }, [chatId, messages, isLoading, historyLoaded]);

  // 💾 Persist unsaved messages for recovery on reload/unload
  useEffect(() => {
    const key = `overviewChatPendingSave:${locationId}`;

    const persistPending = () => {
      if (!chatId || latestMessagesRef.current.length === 0) return;
      const pendingJson = latestMessagesJsonRef.current;
      if (pendingJson === lastSavedMessagesRef.current) return;
      try {
        const payload = JSON.stringify({
          chatId,
          messages: latestMessagesRef.current,
        });
        localStorage.setItem(key, payload);
      } catch (error) {
        console.error("[Chat] Failed to persist pending messages:", error);
      }
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === "hidden") {
        persistPending();
      }
    };

    window.addEventListener("beforeunload", persistPending);
    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      window.removeEventListener("beforeunload", persistPending);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [chatId, locationId]);

  // 💾 Restore pending messages if they weren't saved
  useEffect(() => {
    if (!chatId) return;
    const key = `overviewChatPendingSave:${locationId}`;

    try {
      const raw = localStorage.getItem(key);
      if (!raw) return;
      const parsed = JSON.parse(raw) as {
        chatId: string;
        messages: Array<{
          role: "user" | "assistant" | "system" | "data";
          content: string;
        }>;
      };
      if (parsed.chatId !== chatId || parsed.messages.length === 0) return;

      void (async () => {
        try {
          await saveChatMessagesAction({
            chatId,
            messages: parsed.messages,
          });
          localStorage.removeItem(key);
          lastSavedMessagesRef.current = JSON.stringify(parsed.messages);
        } catch (error) {
          console.error("[Chat] Failed to restore pending messages:", error);
        }
      })();
    } catch (error) {
      console.error("[Chat] Failed to parse pending messages:", error);
    }
  }, [chatId, locationId]);

  // Auto-scroll to bottom
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  // Cleanup timeouts on unmount to prevent memory leaks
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

  // 🤖 Handle AI-generated reply approval (Generative UI)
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

  // 💬 Handle suggested prompt from EmptyChatState
  const handleSuggestedPrompt = useCallback(
    async (prompt: string) => {
      if (!prompt.trim() || isLoading) return;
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
    [isLoading, sendMessage, t],
  );

  // Check if chat is empty (no messages yet, excluding loading state)
  const isChatEmpty = !isLoadingHistory && messages.length === 0;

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
        {/* Pending Approvals Banner - Show when AI has prepared actions */}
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

              <div className="flex items-center gap-2">
                <Select
                  value={chatId ?? undefined}
                  onValueChange={handleSelectChat}
                  disabled={isLoadingChats || chatList.length === 0}
                >
                  <SelectTrigger className="h-8 w-[180px] text-xs">
                    <SelectValue
                      placeholder={
                        isLoadingChats ? t("loading_chats") : t("chat_history")
                      }
                    />
                  </SelectTrigger>
                  <SelectContent>
                    {chatList.map((chat) => (
                      <SelectItem key={chat.id} value={chat.id}>
                        {chat.title}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                <Button
                  variant="outline"
                  size="sm"
                  className="h-8"
                  onClick={handleNewChat}
                  disabled={isCreatingChat}
                >
                  {isCreatingChat ? (
                    <Loader2 className="size-4 animate-spin" />
                  ) : (
                    t("new_chat")
                  )}
                </Button>
                <AlertDialog
                  open={deleteDialogOpen}
                  onOpenChange={setDeleteDialogOpen}
                >
                  <AlertDialogTrigger asChild>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-8 text-destructive hover:text-destructive"
                    >
                      {t("delete_all_chats")}
                    </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>
                        {t("delete_all_chats_title")}
                      </AlertDialogTitle>
                      <AlertDialogDescription>
                        {t("delete_all_chats_confirm")}
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>{t("cancel")}</AlertDialogCancel>
                      <AlertDialogAction
                        onClick={async () => {
                          setDeleteDialogOpen(false);
                          await handleDeleteAllChats();
                        }}
                      >
                        {t("confirm")}
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>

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
            </div>

            {/* Chat Content - Loading, EmptyChatState, or Messages */}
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
                    onClick={() => setHistoryRetry((v) => v + 1)}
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
                        message.role === "user"
                          ? "justify-end"
                          : "justify-start",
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
                            : "bg-zinc-900/50 border border-zinc-800 max-h-[320px] overflow-y-auto pr-1",
                        )}
                      >
                        {message.role === "assistant" ? (
                          <ToolMessageRenderer
                            message={message}
                            locationId={locationId}
                            onApproveReply={handleAgentApproveReply}
                          />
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
              </>
            )}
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
