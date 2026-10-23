"use client";

import { OverviewContent } from "./_components/overview-content";
import { useOptimisticBriefData } from "./_components/use-optimistic-brief-data";
import { useOverviewActions } from "./_components/use-overview-actions";

import type { LocationDetail } from "@/app/data/locations";
import type {
  DailyBriefData,
  OverviewPerformanceData,
} from "@/app/data/overview";
import type { Priority } from "@/lib/audit/priorities";

// ============================================================================
// Types
// ============================================================================

type BriefMode = "daily" | "weekly" | "none";

interface LocationOverviewClientProps {
  location: LocationDetail;
  briefData: DailyBriefData | null;
  performanceData: OverviewPerformanceData;
  canUseDailyBrief: boolean;
  briefMode?: BriefMode;
  remainingReplies?: number;
  replyQuota?: number;
  nextBriefAt?: string;
  priorities: Priority[];
  reviewUrl: string | null;
  auditIssueCount: number;
}

// ============================================================================
// Main Component
// ============================================================================

export function LocationOverviewClient({
  location,
  briefData,
  performanceData,
  canUseDailyBrief,
  briefMode,
  remainingReplies,
  replyQuota,
  nextBriefAt,
  priorities,
  reviewUrl,
  auditIssueCount,
}: LocationOverviewClientProps): React.JSX.Element {
  const locationId = location.id;

  // Optimistic UI for drafts and posts
  const [optimisticBriefData, setOptimisticBriefData] =
    useOptimisticBriefData(briefData);

  const {
    handleRefresh,
    handleApproveDraft,
    handleRejectDraft,
    handleEditDraft,
    handleApprovePost,
    handleRejectPost,
    handleRegeneratePost,
    handleBatchApproveDrafts,
  } = useOverviewActions(locationId, setOptimisticBriefData);

  return (
    <div className="flex flex-col h-full overflow-hidden">
      <div className="flex-1 flex overflow-hidden">
        <OverviewContent
          location={location}
          briefData={optimisticBriefData}
          performanceData={performanceData}
          canUseDailyBrief={canUseDailyBrief}
          briefMode={briefMode}
          remainingReplies={remainingReplies}
          replyQuota={replyQuota}
          nextBriefAt={nextBriefAt}
          priorities={priorities}
          reviewUrl={reviewUrl}
          auditIssueCount={auditIssueCount}
          handleRefresh={handleRefresh}
          handleBatchApproveDrafts={handleBatchApproveDrafts}
          handleApproveDraft={handleApproveDraft}
          handleRejectDraft={handleRejectDraft}
          handleEditDraft={handleEditDraft}
          handleApprovePost={handleApprovePost}
          handleRejectPost={handleRejectPost}
          handleRegeneratePost={handleRegeneratePost}
        />
      </div>
    </div>
  );
}
