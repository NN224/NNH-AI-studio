"use client";

import {
  useState,
  useEffect,
  useRef,
  useMemo,
  useCallback,
  useOptimistic,
  useTransition,
} from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { toast } from "sonner";

import { EmptyStateOnboarding } from "./_components/EmptyStateOnboarding";

// Sub-components
import { OverviewContent } from "./_components/overview-content";
import { OverviewSidebar } from "./_components/overview-sidebar";

// Actions
import { triggerDailyBrief } from "@/app/actions/daily-brief";
import { postReply } from "@/app/actions/reviews";
import {
  approveReviewDraft,
  rejectReviewDraft,
  updateReviewDraft,
  approveSuggestedPost,
  rejectSuggestedPost,
} from "@/app/actions/overview";
import { createPostAction } from "@/app/actions/posts";

// Types
import type { LocationDetail } from "@/app/data/locations";
import type {
  DailyBriefData,
  AiLearningStats,
  DraftStatus,
  PostStatus,
} from "@/app/data/overview";
import type { LocationStats } from "@/components/agent/empty-chat-state";
import type { PendingAction } from "@/components/agent/pending-approvals-banner";
import { useUserPlan } from "@/hooks/use-user-plan";
import { useChatManagement } from "../_hooks/use-chat-management";
import { AIUpgradePrompt } from "@/components/billing";
import { isErrorCode } from "@/lib/errors";

// ============================================================================
// Constants & Validators
// ============================================================================

/**
 * Delay before auto-sending daily briefing message (in milliseconds)
 * Ensures the chat UI is fully initialized before sending the message
 */
const AUTO_BRIEF_DELAY_MS = 1000;

// Valid status values for drafts and posts (must match types from overview.ts)
const DRAFT_STATUS_SET = new Set<DraftStatus>([
  "pending",
  "approved",
  "rejected",
  "edited",
]);
const POST_STATUS_SET = new Set<PostStatus>([
  "pending",
  "approved",
  "rejected",
]);

function isValidDraftStatus(s: string): s is DraftStatus {
  return DRAFT_STATUS_SET.has(s as DraftStatus);
}

function isValidPostStatus(s: string): s is PostStatus {
  return POST_STATUS_SET.has(s as PostStatus);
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
  const tErrors = useTranslations("errors");
  const tDailyBrief = useTranslations("daily_brief");
  const router = useRouter();
  const locationId = location.id;
  const { features } = useUserPlan();

  // Chat Management Hook (Unified)
  const {
    currentChatId,
    chatList,
    isLoadingChats,
    isCreatingChat,
    isDeleting,
    messages,
    isLoading,
    input,
    setInput,
    isLoadingHistory,
    historyError,
    historyLoaded,
    isChatEmpty,
    selectChat,
    createNewChat,
    deleteAllChats,
    refreshChatList,
    handleSend,
    handleKeyDown,
    loadChatHistory,
    handleSuggestedPrompt,
    scrollRef,
    textareaRef,
    showUpgradeDialog,
    setShowUpgradeDialog,
    dismissUpgrade,
  } = useChatManagement({
    locationId,
    tabName: "overview",
  });

  // Local State
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  // Refs
  const analysisTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const hasAutoBriefedRef = useRef(false);
  const handleSendRef = useRef(handleSend);

  // Keep handleSendRef in sync
  useEffect(() => {
    handleSendRef.current = handleSend;
  }, [handleSend]);

  // Auto-initiate daily briefing
  useEffect(() => {
    if (
      isChatEmpty &&
      historyLoaded &&
      !isLoading &&
      !hasAutoBriefedRef.current
    ) {
      // Set flag immediately to prevent races
      hasAutoBriefedRef.current = true;
      // We use a small delay to ensure everything is ready
      const timer = setTimeout(() => {
        handleSendRef.current(t("prompt_daily_briefing"));
      }, AUTO_BRIEF_DELAY_MS);
      return () => clearTimeout(timer);
    }
  }, [isChatEmpty, historyLoaded, isLoading, t]);

  // Optimistic UI for drafts and posts
  const [optimisticBriefData, setOptimisticBriefData] = useOptimistic(
    briefData,
    (
      state,
      action:
        | {
            type: "approve" | "reject" | "edit";
            id: string;
            itemType: "draft" | "post";
            data?: { draftReply: string };
          }
        | {
            type: "batch_approve_drafts";
            ids: string[];
          },
    ) => {
      if (!state) return state;

      // Handle Batch Approval
      if (action.type === "batch_approve_drafts") {
        const approvedCount = action.ids.length;
        return {
          ...state,
          quickStats: {
            ...state.quickStats,
            pendingReplies: Math.max(
              0,
              state.quickStats.pendingReplies - approvedCount,
            ),
          },
          reviewDrafts: state.reviewDrafts.map((d) =>
            action.ids.includes(d.id)
              ? { ...d, status: "approved" as const }
              : d,
          ),
        };
      }

      // Handle Single Item Actions
      if (action.itemType === "draft") {
        const isCurrentlyPending =
          state.reviewDrafts.find((d) => d.id === action.id)?.status ===
          "pending";
        const isResolution =
          action.type === "approve" || action.type === "reject";

        return {
          ...state,
          quickStats: {
            ...state.quickStats,
            pendingReplies:
              isCurrentlyPending && isResolution
                ? Math.max(0, state.quickStats.pendingReplies - 1)
                : state.quickStats.pendingReplies,
          },
          reviewDrafts: state.reviewDrafts.map((d) =>
            d.id === action.id
              ? {
                  ...d,
                  status: (() => {
                    if (action.type === "approve") return "approved" as const;
                    if (action.type === "reject") return "rejected" as const;
                    return "edited" as const;
                  })(),
                  draftReply: action.data?.draftReply ?? d.draftReply,
                }
              : d,
          ),
        };
      } else {
        return {
          ...state,
          suggestedPosts: state.suggestedPosts.map((p) =>
            p.id === action.id
              ? {
                  ...p,
                  status:
                    action.type === "approve"
                      ? ("approved" as const)
                      : ("rejected" as const),
                }
              : p,
          ),
        };
      }
    },
  );

  // Refresh callback for components
  const handleRefresh = useCallback(() => {
    router.refresh();
  }, [router]);

  const handleBatchApproveDrafts = useCallback(
    async (ids: string[]) => {
      setOptimisticBriefData({ type: "batch_approve_drafts", ids });
      handleRefresh();
    },
    [setOptimisticBriefData, handleRefresh],
  );

  // Check if this is a NEW user who needs onboarding
  const isNewUserNeedingOnboarding =
    briefData !== null &&
    briefData.reviewDrafts.length === 0 &&
    briefData.suggestedPosts.length === 0 &&
    briefData.quickStats.pendingReplies === 0;

  // Memoize transformed arrays
  const memoizedDrafts = useMemo(
    () =>
      optimisticBriefData?.reviewDrafts.map((d) => ({
        id: d.id,
        reviewId: d.reviewId,
        draftReply: d.draftReply,
        confidence: d.confidence || "0.5",
        status: isValidDraftStatus(d.status) ? d.status : ("pending" as const),
        createdAt: d.createdAt,
      })) ?? [],
    [optimisticBriefData?.reviewDrafts],
  );

  const memoizedPosts = useMemo(
    () =>
      optimisticBriefData?.suggestedPosts.map((p) => ({
        id: p.id,
        content: p.content,
        status: isValidPostStatus(p.status) ? p.status : ("pending" as const),
        scheduledFor: p.scheduledFor,
        topicType: p.topicType,
        createdAt: p.createdAt,
      })) ?? [],
    [optimisticBriefData?.suggestedPosts],
  );

  const agentStats = useMemo<LocationStats>(
    () => ({
      rating: Number(location.averageRating ?? 0),
      totalReviews: Number(location.totalReviewCount ?? 0),
      pendingReplies: Number(
        optimisticBriefData?.quickStats.pendingReplies ?? 0,
      ),
      ratingChange: 0,
      positiveUnreplied: 0,
      negativeUnreplied: 0,
      neutralUnreplied: 0,
      newReviewsThisWeek: 0,
    }),
    [
      optimisticBriefData?.quickStats.pendingReplies,
      location.averageRating,
      location.totalReviewCount,
    ],
  );

  const pendingReviewActions = useMemo<PendingAction[]>(
    () =>
      optimisticBriefData?.reviewDrafts
        .filter((draft) => draft.status === "pending")
        .map((draft) => {
          const review = draft.review;
          const reviewerName = review?.reviewerName?.trim();
          const draftReplyText = draft.draftReply ?? "";
          const description =
            draftReplyText.length > 100
              ? `${draftReplyText.slice(0, 100)}…`
              : draftReplyText;

          let priority: PendingAction["priority"] = "medium";
          if (review?.starRating && review.starRating <= 2) {
            priority = "high";
          } else if (review?.starRating && review.starRating >= 4) {
            priority = "low";
          }

          return {
            id: draft.id,
            type: "review_reply",
            title: reviewerName || tDailyBrief("anonymous_reviewer"),
            description,
            createdAt: draft.createdAt,
            priority,
          };
        }) ?? [],
    [optimisticBriefData?.reviewDrafts, tDailyBrief],
  );

  const getErrorMessage = useCallback(
    (error?: string | null) => {
      if (!error) return "";
      return isErrorCode(error) ? tErrors(error) : error;
    },
    [tErrors],
  );

  // Cleanup timeouts on unmount to prevent memory leaks
  useEffect(() => {
    return () => {
      if (analysisTimeoutRef.current) {
        clearTimeout(analysisTimeoutRef.current);
        analysisTimeoutRef.current = null;
      }
    };
  }, []);

  // Handle AI-generated reply approval
  const handleAgentApproveReply = useCallback(
    async (reviewId: string, replyText: string) => {
      const result = await postReply({ reviewId, replyText });
      if (result.success) {
        toast.success(t("reply_posted"));
        router.refresh();
      } else {
        throw new Error(
          getErrorMessage(result.error) || t("failed_post_reply"),
        );
      }
    },
    [getErrorMessage, router, t],
  );

  // Handle AI-generated post publishing
  const handleAgentPublishPost = useCallback(
    async (
      targetLocationId: string,
      content: string,
      callToAction?: string,
    ) => {
      const result = await createPostAction({
        locationId: targetLocationId,
        summary: content,
        topicType: "STANDARD",
        callToAction: callToAction
          ? {
              actionType: callToAction as
                | "BOOK"
                | "ORDER"
                | "LEARN_MORE"
                | "SIGN_UP"
                | "CALL",
            }
          : undefined,
      });

      if (result.success) {
        toast.success(t("post_published"));
        router.refresh();
      } else {
        throw new Error(
          getErrorMessage(result.error) || t("failed_publish_post"),
        );
      }
    },
    [getErrorMessage, router, t],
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
        if (result.code === "AI_NOT_AVAILABLE") {
          setShowUpgradeDialog(true);
          setIsAnalyzing(false);
          return;
        }
        const errorMessage =
          getErrorMessage(result.error) || t("failed_generate");
        toast.error(errorMessage);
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

  const [, startActionTransition] = useTransition();

  const handleApproveDraft = (draftId: string) => {
    startActionTransition(async () => {
      setOptimisticBriefData({
        type: "approve",
        id: draftId,
        itemType: "draft",
      });
      const result = await approveReviewDraft({ draftId });
      if (!result.success) {
        throw new Error(
          getErrorMessage(result.error) || t("failed_to_approve"),
        );
      }
      handleRefresh();
    });
  };

  const handleRejectDraft = (draftId: string) => {
    startActionTransition(async () => {
      setOptimisticBriefData({
        type: "reject",
        id: draftId,
        itemType: "draft",
      });
      const result = await rejectReviewDraft({ draftId });
      if (!result.success) {
        throw new Error(getErrorMessage(result.error) || t("failed_to_reject"));
      }
      handleRefresh();
    });
  };

  const handleEditDraft = (draftId: string, newReply: string) => {
    startActionTransition(async () => {
      setOptimisticBriefData({
        type: "edit",
        id: draftId,
        itemType: "draft",
        data: { draftReply: newReply },
      });
      const result = await updateReviewDraft({ draftId, draftReply: newReply });
      if (!result.success) {
        throw new Error(getErrorMessage(result.error) || t("failed_to_update"));
      }
      handleRefresh();
    });
  };

  const handleApprovePost = (postId: string) => {
    startActionTransition(async () => {
      setOptimisticBriefData({ type: "approve", id: postId, itemType: "post" });
      const result = await approveSuggestedPost({ postId });
      if (!result.success) {
        throw new Error(
          getErrorMessage(result.error) || t("failed_to_approve"),
        );
      }
      handleRefresh();
    });
  };

  const handleRejectPost = (postId: string) => {
    startActionTransition(async () => {
      setOptimisticBriefData({ type: "reject", id: postId, itemType: "post" });
      const result = await rejectSuggestedPost({ postId });
      if (!result.success) {
        throw new Error(getErrorMessage(result.error) || t("failed_to_reject"));
      }
      handleRefresh();
    });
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
        <OverviewContent
          location={location}
          briefData={optimisticBriefData}
          memoizedDrafts={memoizedDrafts}
          memoizedPosts={memoizedPosts}
          agentStats={agentStats}
          pendingReviewActions={pendingReviewActions}
          handleRefresh={handleRefresh}
          handleBatchApproveDrafts={handleBatchApproveDrafts}
          currentChatId={currentChatId}
          chatList={chatList}
          isLoadingChats={isLoadingChats}
          isCreatingChat={isCreatingChat}
          isLoadingHistory={isLoadingHistory}
          historyError={historyError}
          isChatEmpty={isChatEmpty}
          messages={messages}
          isLoading={isLoading}
          input={input}
          setInput={setInput}
          handleSend={handleSend}
          handleKeyDown={handleKeyDown}
          handleSuggestedPrompt={handleSuggestedPrompt}
          handleAgentApproveReply={handleAgentApproveReply}
          handleSelectChat={selectChat}
          createNewChat={createNewChat}
          loadChatHistory={loadChatHistory}
          features={features}
          scrollRef={scrollRef}
          textareaRef={textareaRef}
          onPublishPost={handleAgentPublishPost}
        />

        {/* Right Column: Sidebar (Desktop only) */}
        <OverviewSidebar
          briefData={optimisticBriefData}
          learningStats={learningStats}
          currentChatId={currentChatId}
          chatList={chatList}
          isLoadingChats={isLoadingChats}
          isDeleting={isDeleting}
          handleSelectChat={selectChat}
          createNewChat={createNewChat}
          deleteAllChats={deleteAllChats}
          refreshChatList={refreshChatList}
          handleApproveDraft={handleApproveDraft}
          handleRejectDraft={handleRejectDraft}
          handleEditDraft={handleEditDraft}
          handleApprovePost={handleApprovePost}
          handleRejectPost={handleRejectPost}
        />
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
