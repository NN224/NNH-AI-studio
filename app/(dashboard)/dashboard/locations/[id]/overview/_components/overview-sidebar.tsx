"use client";

import { ActionItems } from "./ActionItems";
import { OverviewErrorBoundary } from "./OverviewErrorBoundary";
import type { DailyBriefData } from "@/app/data/overview";

interface OverviewSidebarProps {
  briefData: DailyBriefData | null;
  handleApproveDraft: (id: string) => void;
  handleRejectDraft: (id: string) => void;
  handleEditDraft: (id: string, reply: string) => void;
  handleApprovePost: (id: string) => void;
  handleRejectPost: (id: string) => void;
}

export function OverviewSidebar({
  briefData,
  handleApproveDraft,
  handleRejectDraft,
  handleEditDraft,
  handleApprovePost,
  handleRejectPost,
}: OverviewSidebarProps): React.JSX.Element {
  return (
    <aside className="hidden lg:flex lg:w-96 flex-col border-l border-border bg-card backdrop-blur-xl overflow-auto scrollbar-thin relative">
      <div className="absolute inset-0 bg-mesh opacity-50 pointer-events-none" />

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
    </aside>
  );
}
