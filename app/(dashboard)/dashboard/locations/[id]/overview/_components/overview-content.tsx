"use client";

import { useTranslations } from "next-intl";
import { DailyBriefCard } from "./DailyBriefCard";
import { ProfileHealthScore } from "./ProfileHealthScore";
import { TonightsBrief } from "./TonightsBrief";
import { QuickActions } from "./QuickActions";
import { OverviewErrorBoundary } from "./OverviewErrorBoundary";
import { ChatInterface } from "../../_components/chat";
import { type LocationStats } from "@/components/agent/empty-chat-state";
import type { LocationDetail } from "@/app/data/locations";
import type {
  DailyBriefData,
  DraftStatus,
  PostStatus,
} from "@/app/data/overview";
import type { Chat, UIMessage } from "../../_hooks/use-chat-management";

/**
 * TODO: Refactor to reduce prop drilling
 * Consider extracting chat-related props into a dedicated ChatContext or custom useChat hook
 * to avoid passing ~20 individual props through the component tree.
 *
 * Chat props that could be extracted:
 * - currentChatId, chatList, isLoadingChats, isCreatingChat
 * - isLoadingHistory, historyError, isChatEmpty, messages, isLoading
 * - input, setInput, handleSend, handleKeyDown, handleSuggestedPrompt
 * - handleSelectChat, createNewChat, loadChatHistory, scrollRef, textareaRef
 */
interface OverviewContentProps {
  /** Server-rendered header slot (OverviewHeader) */
  headerSlot: React.ReactNode;
  location: LocationDetail;
  briefData: DailyBriefData | null;
  memoizedDrafts: Array<{
    id: string;
    reviewId: string;
    draftReply: string;
    confidence: string;
    status: DraftStatus;
    createdAt: Date;
  }>;
  memoizedPosts: Array<{
    id: string;
    content: string;
    status: PostStatus;
    scheduledFor: string | null;
    topicType: string | null;
    createdAt: Date;
  }>;
  agentStats: LocationStats;
  handleRefresh: () => void;
  handleBatchApproveDrafts?: (ids: string[]) => Promise<void>;
  onPublishPost: (
    locationId: string,
    content: string,
    callToAction?: string,
  ) => Promise<void>;
  // Chat props
  currentChatId: string | null;
  chatList: Chat[];
  isLoadingChats: boolean;
  isCreatingChat: boolean;
  isLoadingHistory: boolean;
  historyError: string | null;
  isChatEmpty: boolean;
  messages: UIMessage[];
  isLoading: boolean;
  input: string;
  setInput: (val: string) => void;
  handleSend: () => Promise<void>;
  handleKeyDown: (e: React.KeyboardEvent<HTMLTextAreaElement>) => void;
  handleSuggestedPrompt: (prompt: string) => Promise<void>;
  handleAgentApproveReply: (
    reviewId: string,
    replyText: string,
  ) => Promise<void>;
  handleSelectChat: (id: string) => Promise<void>;
  createNewChat: () => Promise<void>;
  loadChatHistory: (id?: string | null) => Promise<void>;
  features: { ai: boolean };
  scrollRef: React.RefObject<HTMLDivElement | null>;
  textareaRef: React.RefObject<HTMLTextAreaElement | null>;
}

export function OverviewContent({
  headerSlot,
  location,
  briefData,
  memoizedDrafts,
  memoizedPosts,
  agentStats,
  handleRefresh,
  handleBatchApproveDrafts,
  onPublishPost,
  currentChatId,
  chatList,
  isLoadingChats,
  isCreatingChat,
  isLoadingHistory,
  historyError,
  isChatEmpty,
  messages,
  isLoading,
  input,
  setInput,
  handleSend,
  handleKeyDown,
  handleSuggestedPrompt,
  handleAgentApproveReply,
  handleSelectChat,
  createNewChat,
  loadChatHistory,
  features,
  scrollRef,
  textareaRef,
}: OverviewContentProps): React.JSX.Element {
  const tDailyBrief = useTranslations("daily_brief");
  const locationId = location.id;
  const locationName = location.locationName ?? "";
  const primaryName = locationName.trim().split(" ")[0] ?? "";
  const displayName =
    primaryName !== "" ? primaryName : tDailyBrief("default_name");

  const handleBatchApproveDraftsSafe = async (ids: string[]): Promise<void> => {
    if (handleBatchApproveDrafts === undefined) return;
    await handleBatchApproveDrafts(ids);
  };

  const handleSendSafe = async (): Promise<void> => {
    await handleSend();
  };

  const handleSuggestedPromptSafe = async (prompt: string): Promise<void> => {
    await handleSuggestedPrompt(prompt);
  };

  const handleSelectChatSafe = async (id: string): Promise<void> => {
    await handleSelectChat(id);
  };

  const createNewChatSafe = async (): Promise<void> => {
    await createNewChat();
  };

  const loadChatHistorySafe = async (id?: string | null): Promise<void> => {
    await loadChatHistory(id);
  };

  const handleAgentApproveReplySafe = async (
    reviewId: string,
    replyText: string,
  ): Promise<void> => {
    await handleAgentApproveReply(reviewId, replyText);
  };

  const onPublishPostSafe = async (
    targetLocationId: string,
    content: string,
    callToAction?: string,
  ): Promise<void> => {
    await onPublishPost(targetLocationId, content, callToAction);
  };

  return (
    <div className="flex-1 flex flex-col gap-6 p-4 lg:p-6 overflow-auto bg-mesh scrollbar-thin">
      {headerSlot}

      {/* Daily Brief - Only show if there are pending drafts */}
      {briefData !== null && memoizedDrafts.length > 0 && (
        <DailyBriefCard
          userName={displayName}
          locationId={locationId}
          drafts={memoizedDrafts}
          posts={[]}
          onRefresh={handleRefresh}
          onBatchApprove={handleBatchApproveDraftsSafe}
        />
      )}

      {/* Profile Health + Tonight's Brief */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-start">
        <ProfileHealthScore location={location} />
        {briefData !== null && (
          <TonightsBrief
            stats={briefData.quickStats}
            pendingDrafts={memoizedDrafts.length}
            pendingPosts={memoizedPosts.length}
            locationName={locationName}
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
        <ChatInterface
          locationId={locationId}
          locationName={location.locationName}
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
          handleSend={handleSendSafe}
          handleKeyDown={handleKeyDown}
          handleSuggestedPrompt={handleSuggestedPromptSafe}
          handleSelectChat={handleSelectChatSafe}
          createNewChat={createNewChatSafe}
          loadChatHistory={loadChatHistorySafe}
          scrollRef={scrollRef}
          textareaRef={textareaRef}
          agentStats={agentStats}
          features={features}
          onApproveReply={handleAgentApproveReplySafe}
          onPublishPost={onPublishPostSafe}
        />
      </OverviewErrorBoundary>
    </div>
  );
}
