"use client";

import { useTranslations } from "next-intl";
import { DailyBriefCard } from "./DailyBriefCard";
import { ProfileHealthScore } from "./ProfileHealthScore";
import { TonightsBrief } from "./TonightsBrief";
import { QuickActions } from "./QuickActions";
import { OverviewErrorBoundary } from "./OverviewErrorBoundary";
import { ChatInterface } from "../../_components/chat";
import { type LocationStats } from "@/components/agent/empty-chat-state";
import { OverviewHeader } from "./overview-header";
import type { LocationDetail } from "@/app/data/locations";
import type {
  DailyBriefData,
  DraftStatus,
  PostStatus,
} from "@/app/data/overview";
import type { PendingAction } from "@/components/agent/pending-approvals-banner";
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
  pendingReviewActions: PendingAction[];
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
  location,
  briefData,
  memoizedDrafts,
  memoizedPosts,
  agentStats,
  pendingReviewActions,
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
}: OverviewContentProps) {
  const tDailyBrief = useTranslations("daily_brief");
  const locationId = location.id;

  return (
    <div className="flex-1 flex flex-col gap-6 p-4 lg:p-6 overflow-auto bg-mesh scrollbar-thin">
      {/* Pending Approvals Banner */}
      <OverviewHeader
        locationId={locationId}
        pendingReviewActions={pendingReviewActions}
      />

      {/* Daily Brief - Only show if there are pending drafts */}
      {briefData && memoizedDrafts.length > 0 && (
        <DailyBriefCard
          userName={
            location.locationName?.trim().split(" ")[0] ||
            tDailyBrief("default_name")
          }
          locationId={locationId}
          drafts={memoizedDrafts}
          posts={[]}
          onRefresh={handleRefresh}
          onBatchApprove={handleBatchApproveDrafts}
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
          handleSend={handleSend}
          handleKeyDown={handleKeyDown}
          handleSuggestedPrompt={handleSuggestedPrompt}
          handleSelectChat={handleSelectChat}
          createNewChat={createNewChat}
          loadChatHistory={loadChatHistory}
          scrollRef={scrollRef}
          textareaRef={textareaRef}
          agentStats={agentStats}
          features={features}
          onApproveReply={handleAgentApproveReply}
          onPublishPost={onPublishPost}
        />
      </OverviewErrorBoundary>
    </div>
  );
}
