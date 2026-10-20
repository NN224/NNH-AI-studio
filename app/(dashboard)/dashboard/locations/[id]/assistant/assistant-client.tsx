"use client";

import { useCallback, useMemo, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { ChatInterface } from "../_components/chat";
import { useChatManagement } from "../_hooks/use-chat-management";
import { useUserPlan } from "@/hooks/use-user-plan";
import { AIUpgradePrompt } from "@/components/billing";
import { postReply } from "@/app/actions/reviews";
import { isErrorCode } from "@/lib/errors";
import type { LocationStats } from "@/components/agent/empty-chat-state";
import {
  executeApprovedAgentToolAction,
  type ApprovedAgentToolActionInput,
  type ApprovedAgentToolActionName,
} from "@/app/actions/agent-tool-actions";

interface AssistantClientProps {
  locationId: string;
  locationName: string;
  averageRating: number;
  totalReviewCount: number;
  pendingReplies: number;
  ratingChange: number;
  positiveUnreplied: number;
  negativeUnreplied: number;
  neutralUnreplied: number;
  newReviewsThisWeek: number;
  daysSinceLastPost?: number | null;
  isGoogleConnected?: boolean;
  googleStatus?: string;
  chatLimit?: number;
  chatUsed?: number;
  chatRemaining?: number;
}

export function AssistantClient({
  locationId,
  locationName,
  averageRating,
  totalReviewCount,
  pendingReplies,
  ratingChange,
  positiveUnreplied,
  negativeUnreplied,
  neutralUnreplied,
  newReviewsThisWeek,
  daysSinceLastPost = null,
  isGoogleConnected = true,
  googleStatus = "connected",
  chatLimit: chatLimitProp,
  chatUsed: chatUsedProp,
  chatRemaining: chatRemainingProp,
}: AssistantClientProps): React.JSX.Element {
  const tOverview = useTranslations("overview_page");
  const tAgent = useTranslations("agent");
  const tErrors = useTranslations("errors");
  const router = useRouter();
  const { usage, quotas, remaining } = useUserPlan();
  const [, startTransition] = useTransition();

  const effectiveChatUsed = chatUsedProp ?? usage.chatMessagesPerMonth;
  const effectiveChatLimit = chatLimitProp ?? quotas.chatMessagesPerMonth;
  const effectiveChatRemaining =
    chatRemainingProp ?? remaining.chatMessagesPerMonth;

  const {
    currentChatId,
    chatList,
    isLoadingChats,
    isCreatingChat,
    messages,
    isLoading,
    input,
    setInput,
    isLoadingHistory,
    historyError,
    isChatEmpty,
    selectChat,
    createNewChat,
    renameChat,
    deleteChat,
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
    tabName: "assistant",
  });

  const agentStats = useMemo<LocationStats>(
    () => ({
      rating: averageRating,
      totalReviews: totalReviewCount,
      pendingReplies,
      ratingChange,
      positiveUnreplied,
      negativeUnreplied,
      neutralUnreplied,
      newReviewsThisWeek,
      daysSinceLastPost,
    }),
    [
      averageRating,
      totalReviewCount,
      pendingReplies,
      ratingChange,
      positiveUnreplied,
      negativeUnreplied,
      neutralUnreplied,
      newReviewsThisWeek,
      daysSinceLastPost,
    ],
  );

  const getErrorMessage = useCallback(
    (error?: string | null): string => {
      if (error === null || error === undefined || error === "") return "";
      return isErrorCode(error) ? tErrors(error) : error;
    },
    [tErrors],
  );

  const handleApproveReply = useCallback(
    async (reviewId: string, replyText: string): Promise<void> => {
      const result = await postReply({ reviewId, replyText });

      if (!result.success) {
        const errorMessage = getErrorMessage(result.error);
        throw new Error(
          errorMessage !== "" ? errorMessage : tOverview("failed_post_reply"),
        );
      }

      startTransition(() => {
        router.refresh();
      });
    },
    [getErrorMessage, router, tOverview, startTransition],
  );

  const handleActionClick = useCallback(
    (action: {
      reviewId: string;
      reviewerName: string;
      rating: number;
      comment: string;
    }): void => {
      const reviewComment = action.comment.trim();
      const commentContext =
        reviewComment !== ""
          ? tAgent("review_comment_text", { comment: reviewComment })
          : tAgent("review_no_comment_text");
      const prompt = tAgent("prompt_draft_review_reply", {
        reviewId: action.reviewId,
        reviewerName: action.reviewerName,
        rating: action.rating,
        commentContext,
      });
      void handleSuggestedPrompt(prompt);
    },
    [handleSuggestedPrompt, tAgent],
  );

  const handleApproveToolAction = useCallback(
    async (
      actionName: string,
      confirmationData: Record<string, unknown>,
    ): Promise<void> => {
      const approvedAction = {
        action: actionName as ApprovedAgentToolActionName,
        payload: confirmationData,
      } as ApprovedAgentToolActionInput;

      const result = await executeApprovedAgentToolAction(approvedAction);

      if (!result.success) {
        const errorMessage = getErrorMessage(result.error);
        throw new Error(
          errorMessage !== "" ? errorMessage : tAgent("tool_execution_failed"),
        );
      }
      // The action reports its own failures inside data (e.g. Google
      // rejected the change), which the safe-action wrapper marks as success.
      const outcome = result.data as { success?: boolean; message?: string };
      if (outcome?.success === false) {
        throw new Error(
          typeof outcome.message === "string" && outcome.message !== ""
            ? outcome.message
            : tAgent("tool_execution_failed"),
        );
      }

      startTransition(() => {
        router.refresh();
      });
    },
    [getErrorMessage, router, startTransition, tAgent],
  );

  return (
    <div className="flex flex-col h-full overflow-hidden">
      <ChatInterface
        locationId={locationId}
        locationName={locationName}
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
        handleSelectChat={selectChat}
        createNewChat={createNewChat}
        renameChat={renameChat}
        deleteChat={deleteChat}
        loadChatHistory={loadChatHistory}
        scrollRef={scrollRef}
        textareaRef={textareaRef}
        agentStats={agentStats}
        chatUsed={effectiveChatUsed}
        chatLimit={effectiveChatLimit}
        chatRemaining={effectiveChatRemaining}
        isGoogleConnected={isGoogleConnected}
        googleStatus={googleStatus}
        onApproveReply={handleApproveReply}
        onApproveToolAction={handleApproveToolAction}
        onActionClick={handleActionClick}
        className="flex-1"
      />

      <AIUpgradePrompt
        variant="dialog"
        open={showUpgradeDialog}
        onOpenChange={setShowUpgradeDialog}
        onDismiss={dismissUpgrade}
        feature={tAgent("feature_ai_chat")}
        code="QUOTA_EXCEEDED"
        used={effectiveChatUsed}
        limit={effectiveChatLimit}
      />
    </div>
  );
}
