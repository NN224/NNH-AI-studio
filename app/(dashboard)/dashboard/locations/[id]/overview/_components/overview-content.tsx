"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { ArrowRight, CheckCircle2 } from "lucide-react";
import { PriorityCard } from "./PriorityCard";
import { NarrativeHero } from "./NarrativeHero";
import { MetricsStrip } from "./MetricsStrip";
import { DailyBriefCard } from "./DailyBriefCard";
import { MorePriorities } from "./MorePriorities";
import type { LocationDetail } from "@/app/data/locations";
import type {
  DailyBriefData,
  OverviewPerformanceData,
} from "@/app/data/overview";
import type { Priority } from "@/lib/audit/priorities";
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
  priorities: Priority[];
  reviewUrl: string | null;
  auditIssueCount: number;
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
  priorities,
  reviewUrl,
  auditIssueCount,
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
  const tPriority = useTranslations("overview_priority");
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
    <div className="flex-1 flex flex-col gap-4 p-4 lg:p-6 overflow-auto bg-mesh scrollbar-thin max-w-7xl mx-auto w-full [&>*]:shrink-0">
      {/* 1. PriorityCard (or all-good green banner) */}
      {priorities.length > 0 && priorities[0] ? (
        <PriorityCard
          priority={priorities[0]}
          locationId={locationId}
          locationName={locationName}
          reviewUrl={reviewUrl}
        />
      ) : (
        <Link
          href={`/dashboard/locations/${locationId}/audit`}
          className="flex items-center gap-2.5 px-4 py-2.5 rounded-xl border border-emerald-500/30 bg-emerald-950/20 text-emerald-400 hover:bg-emerald-950/30 hover:border-emerald-500/40 transition-colors text-sm font-medium group"
        >
          <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400" />
          <span className="flex-1">{tPriority("all_good_banner")}</span>
          <ArrowRight className="w-4 h-4 text-emerald-400/70 group-hover:translate-x-0.5 transition-transform rtl:rotate-180 shrink-0" />
        </Link>
      )}

      {/* 2. NarrativeHero */}
      <NarrativeHero
        location={location}
        comparison={comparison}
        pendingReviews={location.pendingReviewsCount ?? 0}
        mapsUri={sanitizedMapsUri}
      />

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

      {/* 5. MorePriorities */}
      <MorePriorities
        priorities={priorities}
        locationId={locationId}
        auditIssueCount={auditIssueCount}
      />
    </div>
  );
}
