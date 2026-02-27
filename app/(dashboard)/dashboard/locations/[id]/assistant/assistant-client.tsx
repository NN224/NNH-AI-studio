"use client";

import { useCallback, useMemo, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { ChatInterface } from "../_components/chat";
import { useChatManagement } from "../_hooks/use-chat-management";
import { useUserPlan } from "@/hooks/use-user-plan";
import { AIUpgradePrompt } from "@/components/billing";
import { postReply } from "@/app/actions/reviews";
import { createPostAction } from "@/app/actions/posts";
import { isErrorCode } from "@/lib/errors";
import type { LocationStats } from "@/components/agent/empty-chat-state";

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
  const [_isPending, startTransition] = useTransition();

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
      startTransition(async () => {
        try {
          const result = await postReply({ reviewId, replyText });
          if (result.success) {
            toast.success(t("reply_posted"));
            router.refresh();
          } else {
            const errorMessage = getErrorMessage(result.error);
            toast.error(
              errorMessage !== "" ? errorMessage : t("failed_post_reply"),
            );
          }
        } catch (error) {
          toast.error(
            error instanceof Error ? error.message : t("failed_post_reply"),
          );
        }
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
      const prompt = `Help me draft a reply for the ${action.rating}-star review by ${action.reviewerName}`;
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

      startTransition(async () => {
        try {
          const result = await createPostAction({
            locationId: targetLocationId,
            summary: content,
            topicType: "STANDARD",
            callToAction: validatedAction
              ? { actionType: validatedAction }
              : undefined,
          });

          if (result.success) {
            toast.success(t("post_published"));
            router.refresh();
          } else {
            const errorMessage = getErrorMessage(result.error);
            toast.error(
              errorMessage !== "" ? errorMessage : t("failed_publish_post"),
            );
          }
        } catch (error) {
          toast.error(
            error instanceof Error ? error.message : t("failed_publish_post"),
          );
        }
      });
    },
    [getErrorMessage, router, t, startTransition],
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
