"use client";

import { useCallback, useMemo } from "react";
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
}

export function AssistantClient({
  locationId,
  locationName,
  averageRating,
  totalReviewCount,
}: AssistantClientProps): React.JSX.Element {
  const t = useTranslations("overview_page");
  const tErrors = useTranslations("errors");
  const router = useRouter();
  const { features } = useUserPlan();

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
      pendingReplies: 0,
      ratingChange: 0,
      positiveUnreplied: 0,
      negativeUnreplied: 0,
      neutralUnreplied: 0,
      newReviewsThisWeek: 0,
    }),
    [averageRating, totalReviewCount],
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
      if (result.success) {
        toast.success(t("reply_posted"));
        router.refresh();
      } else {
        const errorMessage = getErrorMessage(result.error);
        throw new Error(
          errorMessage !== "" ? errorMessage : t("failed_post_reply"),
        );
      }
    },
    [getErrorMessage, router, t],
  );

  const handlePublishPost = useCallback(
    async (
      targetLocationId: string,
      content: string,
      callToAction?: string,
    ): Promise<void> => {
      const hasCallToAction = callToAction !== undefined && callToAction !== "";
      const result = await createPostAction({
        locationId: targetLocationId,
        summary: content,
        topicType: "STANDARD",
        callToAction: hasCallToAction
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
        const errorMessage = getErrorMessage(result.error);
        throw new Error(
          errorMessage !== "" ? errorMessage : t("failed_publish_post"),
        );
      }
    },
    [getErrorMessage, router, t],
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
