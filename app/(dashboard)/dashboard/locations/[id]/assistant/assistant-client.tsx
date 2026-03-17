"use client";

import { useCallback, useMemo, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { ChatInterface } from "../_components/chat";
import { useChatManagement } from "../_hooks/use-chat-management";
import { useUserPlan } from "@/hooks/use-user-plan";
import { AIUpgradePrompt } from "@/components/billing";
import { postReply } from "@/app/actions/reviews";
import { createPostAction } from "@/app/actions/posts";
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
}: AssistantClientProps): React.JSX.Element {
  const t = useTranslations("overview_page");
  const tErrors = useTranslations("errors");
  const router = useRouter();
  const { features } = useUserPlan();
  const [, startTransition] = useTransition();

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
          errorMessage !== "" ? errorMessage : t("failed_post_reply"),
        );
      }

      startTransition(() => {
        router.refresh();
      });
    },
    [getErrorMessage, router, t, startTransition],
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
          ? `The review says: "${reviewComment}".`
          : "The review has no written comment.";
      const prompt = `Help me draft a reply for review ${action.reviewId} by ${action.reviewerName}. This is a ${action.rating}-star review. ${commentContext}`;
      void handleSuggestedPrompt(prompt);
    },
    [handleSuggestedPrompt],
  );

  const handlePublishPost = useCallback(
    async (
      targetLocationId: string,
      content: string,
      callToAction?: string,
    ): Promise<void> => {
      // Validate callToAction against allowed values
      const ALLOWED_ACTIONS = [
        "BOOK",
        "ORDER",
        "LEARN_MORE",
        "SIGN_UP",
        "CALL",
      ] as const;
      type ValidActionType = (typeof ALLOWED_ACTIONS)[number];

      const hasCallToAction = callToAction !== undefined && callToAction !== "";
      const validatedAction: ValidActionType | undefined =
        hasCallToAction &&
        ALLOWED_ACTIONS.includes(callToAction as ValidActionType)
          ? (callToAction as ValidActionType)
          : undefined;

      const result = await createPostAction({
        locationId: targetLocationId,
        summary: content,
        topicType: "STANDARD",
        callToAction: validatedAction
          ? { actionType: validatedAction }
          : undefined,
      });

      if (!result.success) {
        const errorMessage = getErrorMessage(result.error);
        throw new Error(
          errorMessage !== "" ? errorMessage : t("failed_publish_post"),
        );
      }

      startTransition(() => {
        router.refresh();
      });
    },
    [getErrorMessage, router, t, startTransition],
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
          errorMessage !== "" ? errorMessage : t("tool_execution_failed"),
        );
      }

      startTransition(() => {
        router.refresh();
      });
    },
    [getErrorMessage, router, startTransition, t],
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
        loadChatHistory={loadChatHistory}
        scrollRef={scrollRef}
        textareaRef={textareaRef}
        agentStats={agentStats}
        features={features}
        onApproveReply={handleApproveReply}
        onPublishPost={handlePublishPost}
        onApproveToolAction={handleApproveToolAction}
        onActionClick={handleActionClick}
        className="flex-1"
      />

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
