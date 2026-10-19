"use client";

import { useTranslations } from "next-intl";
import { DailyBriefCard } from "./DailyBriefCard";
import { NarrativeHero } from "./NarrativeHero";
import { CompactProfileHealth } from "./CompactProfileHealth";
import { MetricsStrip } from "./MetricsStrip";
import { SmartSuggestions } from "./SmartSuggestions";
import type { LocationDetail } from "@/app/data/locations";
import type {
  DailyBriefData,
  OverviewPerformanceData,
} from "@/app/data/overview";
import { sanitizeUrl } from "@/lib/utils";
import type { DraftActionHandler, DraftEditHandler } from "./ReviewDraftCard";
import type {
  PostActionHandler,
  PostRegenerateHandler,
} from "./SuggestedPostCard";

export type BriefMode = "daily" | "weekly" | "none";

interface OverviewContentProps {
  location: LocationDetail;
  briefData: DailyBriefData | null;
  performanceData: OverviewPerformanceData;
  canUseDailyBrief: boolean;
  briefMode?: BriefMode;
  remainingReplies?: number;
  replyQuota?: number;
  nextBriefAt?: string;
  handleRefresh: () => void;
  handleBatchApproveDrafts: (ids: string[]) => Promise<void>;
  handleApproveDraft: DraftActionHandler;
  handleRejectDraft: DraftActionHandler;
  handleEditDraft: DraftEditHandler;
  handleApprovePost: PostActionHandler;
  handleRejectPost: PostActionHandler;
  handleRegeneratePost: PostRegenerateHandler;
}

export function OverviewContent({
  location,
  briefData,
  performanceData,
  canUseDailyBrief,
  briefMode,
  remainingReplies,
  replyQuota,
  nextBriefAt,
  handleRefresh,
  handleBatchApproveDrafts,
  handleApproveDraft,
  handleRejectDraft,
  handleEditDraft,
  handleApprovePost,
  handleRejectPost,
  handleRegeneratePost,
}: OverviewContentProps): React.JSX.Element {
  const tDailyBrief = useTranslations("daily_brief");
  const locationId = location.id;
  const locationName = location.locationName ?? "";
  const primaryName = locationName.trim().split(" ")[0] ?? "";
  const displayName =
    primaryName !== "" ? primaryName : tDailyBrief("default_name");

  const comparison = performanceData?.comparison ?? null;
  const averageRating =
    (location.averageRating ?? "") !== ""
      ? parseFloat(location.averageRating ?? "0")
      : 0;

  const sanitizedMapsUri = sanitizeUrl(location.metadata?.mapsUri ?? null);

  return (
    <div className="flex-1 flex flex-col gap-4 p-4 lg:p-6 overflow-auto bg-mesh scrollbar-thin max-w-7xl mx-auto w-full">
      {/* 1. NarrativeHero */}
      <NarrativeHero
        location={location}
        comparison={comparison}
        pendingReviews={location.pendingReviewsCount ?? 0}
        mapsUri={sanitizedMapsUri}
      />

      {/* 2. CompactProfileHealth */}
      <CompactProfileHealth location={location} />

      {/* 3. MetricsStrip */}
      <MetricsStrip comparison={comparison} averageRating={averageRating} />

      {/* 4. ONE 'Today' action section */}
      <DailyBriefCard
        userName={displayName}
        locationId={locationId}
        canUseDailyBrief={canUseDailyBrief}
        briefMode={briefMode}
        pendingReviewsCount={location.pendingReviewsCount ?? 0}
        remainingReplies={remainingReplies}
        replyQuota={replyQuota}
        nextBriefAt={nextBriefAt}
        drafts={briefData?.reviewDrafts ?? []}
        posts={briefData?.suggestedPosts ?? []}
        onRefresh={handleRefresh}
        onBatchApprove={handleBatchApproveDrafts}
        onApproveDraft={handleApproveDraft}
        onRejectDraft={handleRejectDraft}
        onEditDraft={handleEditDraft}
        onApprovePost={handleApprovePost}
        onRejectPost={handleRejectPost}
        onRegeneratePost={handleRegeneratePost}
      />

      {/* 5. SmartSuggestions */}
      <SmartSuggestions location={location} comparison={comparison} />
    </div>
  );
}
