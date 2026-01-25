"use client";

import { ActionItems } from "./ActionItems";
import { AILearningIndicator } from "./AILearningIndicator";
import { NotificationSettings } from "./NotificationSettings";
import { OverviewErrorBoundary } from "./OverviewErrorBoundary";
import { ChatSidebar } from "../../_components/chat";
import type { DailyBriefData, AiLearningStats } from "@/app/data/overview";
import type { Chat } from "../../_hooks/use-chat-management";

interface OverviewSidebarProps {
  briefData: DailyBriefData | null;
  learningStats: AiLearningStats | null;
  currentChatId: string | null;
  chatList: Chat[];
  isLoadingChats: boolean;
  isDeleting: boolean;
  handleSelectChat: (id: string) => Promise<void>;
  createNewChat: () => Promise<void>;
  deleteAllChats: () => Promise<void>;
  refreshChatList: () => void;
  handleApproveDraft: (id: string) => Promise<void>;
  handleRejectDraft: (id: string) => Promise<void>;
  handleEditDraft: (id: string, reply: string) => Promise<void>;
  handleApprovePost: (id: string) => Promise<void>;
  handleRejectPost: (id: string) => Promise<void>;
}

export function OverviewSidebar({
  briefData,
  learningStats,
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
}: OverviewSidebarProps) {
  return (
    <aside className="hidden lg:flex lg:w-96 flex-col border-l border-white/5 bg-zinc-950/40 backdrop-blur-xl overflow-auto scrollbar-thin relative">
      <div className="absolute inset-0 bg-mesh opacity-50 pointer-events-none" />
      {/* Chat Sidebar */}
      <ChatSidebar
        currentChatId={currentChatId}
        chatList={chatList}
        isLoadingChats={isLoadingChats}
        onChatSelect={handleSelectChat}
        onNewChat={createNewChat}
        onDeleteAll={deleteAllChats}
        onRefresh={async () => refreshChatList()}
        isDeleting={isDeleting}
      />

      {/* Action Items */}
      {briefData && (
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
        <NotificationSettings />
      </OverviewErrorBoundary>
    </aside>
  );
}
