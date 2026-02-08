"use client";

import { ActionItems } from "./ActionItems";
import { AILearningIndicator } from "./ai-learning-indicator";
import { NotificationSettings } from "./NotificationSettings";
import { OverviewErrorBoundary } from "./OverviewErrorBoundary";
import { ChatSidebar } from "../../_components/chat";
import type { DailyBriefData, AiLearningStats } from "@/app/data/overview";
import type { Chat } from "../../_hooks/use-chat-management";

interface NotificationSettingsData {
  urgentReviewsEnabled: boolean;
  dailyDigestEnabled: boolean;
  digestTime: string;
  weeklyReportEnabled: boolean;
}

interface OverviewSidebarProps {
  briefData: DailyBriefData | null;
  learningStats: AiLearningStats | null;
  notificationSettings?: NotificationSettingsData;
  currentChatId: string | null;
  chatList: Chat[];
  isLoadingChats: boolean;
  isDeleting: boolean;
  handleSelectChat: (id: string) => Promise<void>;
  createNewChat: () => Promise<void>;
  deleteAllChats: () => Promise<void>;
  refreshChatList: () => Promise<void>;
  handleApproveDraft: (id: string) => void;
  handleRejectDraft: (id: string) => void;
  handleEditDraft: (id: string, reply: string) => void;
  handleApprovePost: (id: string) => void;
  handleRejectPost: (id: string) => void;
}

/**
 * OverviewSidebar Component
 *
 * Desktop-only sidebar that displays chat history, pending action items,
 * AI learning progress, and notification settings.
 *
 * @param props - OverviewSidebarProps
 * @param props.briefData - Daily brief data containing review drafts and suggested posts
 * @param props.learningStats - AI learning statistics for the learning indicator
 * @param props.notificationSettings - Optional initial notification settings from server (defaults to standard values)
 * @param props.currentChatId - Currently selected chat ID for highlighting
 * @param props.chatList - Array of available chat conversations
 * @param props.isLoadingChats - Whether chat list is loading
 * @param props.isDeleting - Whether delete operation is in progress
 * @param props.handleSelectChat - Handler for chat selection
 * @param props.createNewChat - Handler to create a new chat
 * @param props.deleteAllChats - Handler to delete all chats
 * @param props.refreshChatList - Handler to refresh the chat list
 * @param props.handleApproveDraft - Handler for approving a review draft
 * @param props.handleRejectDraft - Handler for rejecting a review draft
 * @param props.handleEditDraft - Handler for editing a review draft
 * @param props.handleApprovePost - Handler for approving a suggested post
 * @param props.handleRejectPost - Handler for rejecting a suggested post
 * @returns React element rendering the sidebar with chat, actions, learning indicator, and settings
 *
 * @example
 * ```tsx
 * <OverviewSidebar
 *   briefData={dailyBriefData}
 *   learningStats={aiStats}
 *   currentChatId={chatId}
 *   chatList={chats}
 *   isLoadingChats={false}
 *   isDeleting={false}
 *   handleSelectChat={handleSelect}
 *   createNewChat={createChat}
 *   deleteAllChats={deleteAll}
 *   refreshChatList={refresh}
 *   handleApproveDraft={approveDraft}
 *   handleRejectDraft={rejectDraft}
 *   handleEditDraft={editDraft}
 *   handleApprovePost={approvePost}
 *   handleRejectPost={rejectPost}
 * />
 * ```
 */
export function OverviewSidebar({
  briefData,
  learningStats,
  notificationSettings,
  currentChatId,
  chatList,
  isLoadingChats,
  isDeleting,
  handleSelectChat,
  createNewChat,
  deleteAllChats,
  refreshChatList,
  handleApproveDraft,
  handleRejectDraft,
  handleEditDraft,
  handleApprovePost,
  handleRejectPost,
}: OverviewSidebarProps): React.JSX.Element {
  const handleSelectChatSafe = async (id: string): Promise<void> => {
    await handleSelectChat(id);
  };

  const createNewChatSafe = async (): Promise<void> => {
    await createNewChat();
  };

  const deleteAllChatsSafe = async (): Promise<void> => {
    await deleteAllChats();
  };

  const refreshChatListSafe = async (): Promise<void> => {
    await refreshChatList();
  };

  return (
    <aside className="hidden lg:flex lg:w-96 flex-col border-l border-border bg-card backdrop-blur-xl overflow-auto scrollbar-thin relative">
      <div className="absolute inset-0 bg-mesh opacity-50 pointer-events-none" />
      {/* Chat Sidebar */}
      <ChatSidebar
        currentChatId={currentChatId}
        chatList={chatList}
        isLoadingChats={isLoadingChats}
        onChatSelect={handleSelectChatSafe}
        onNewChat={createNewChatSafe}
        onDeleteAll={deleteAllChatsSafe}
        onRefresh={refreshChatListSafe}
        isDeleting={isDeleting}
      />

      {/* Action Items */}
      {briefData !== null && (
        <OverviewErrorBoundary>
          <ActionItems
            reviewDrafts={briefData.reviewDrafts.filter(
              (d) => d.status === "pending",
            )}
            suggestedPosts={briefData.suggestedPosts.filter(
              (p) => p.status === "pending",
            )}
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
        <NotificationSettings
          initialSettings={
            notificationSettings ?? {
              urgentReviewsEnabled: true,
              dailyDigestEnabled: true,
              digestTime: "08:00",
              weeklyReportEnabled: true,
            }
          }
        />
      </OverviewErrorBoundary>
    </aside>
  );
}
