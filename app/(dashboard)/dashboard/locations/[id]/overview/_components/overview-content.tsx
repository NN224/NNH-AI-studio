"use client";

import { useTranslations } from "next-intl";
import { DailyBriefCard } from "./DailyBriefCard";
import { NeedsYouQueue } from "./needs-you-queue";
import { OverviewHeader } from "./overview-header";
import type { LocationDetail } from "@/app/data/locations";
import type { DailyBriefData } from "@/app/data/overview";
import { isDraftAwaitingApproval } from "@/lib/reviews/overview-review-drafts";
import { VISIBLE_PRIORITIES, type Priority } from "@/lib/audit/priorities";
import { sanitizeUrl } from "@/lib/utils";
import type { DraftActionHandler, DraftEditHandler } from "./ReviewDraftCard";
import type {
  PostActionHandler,
  PostRegenerateHandler,
} from "./SuggestedPostCard";

type BriefMode = "daily" | "weekly" | "none";

interface OverviewContentProps {
  location: LocationDetail;
  briefData: DailyBriefData | null;
  profileScore: number | null;
  aside: React.ReactNode;
  descriptionFix: React.ReactNode;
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
  profileScore,
  aside,
  descriptionFix,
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
  const locationId = location.id;
  const locationName = location.locationName ?? "";
  const primaryName = locationName.trim().split(" ")[0] ?? "";
  const displayName =
    primaryName !== "" ? primaryName : tDailyBrief("default_name");

  const sanitizedMapsUri = sanitizeUrl(location.metadata?.mapsUri ?? null);

  const drafts = briefData?.reviewDrafts ?? [];
  const posts = briefData?.suggestedPosts ?? [];
  // Count only what the queue shows.
  const needsCount =
    Math.min(priorities.length, VISIBLE_PRIORITIES) +
    drafts.filter((d) => isDraftAwaitingApproval(d.status)).length +
    posts.filter((p) => p.status === "pending").length +
    (descriptionFix !== null && descriptionFix !== undefined ? 1 : 0);

  return (
    <div className="mx-auto w-full max-w-7xl space-y-8 px-4 py-6 sm:px-6 lg:px-10">
      <OverviewHeader
        location={location}
        needsCount={needsCount}
        profileScore={profileScore}
        mapsUri={sanitizedMapsUri}
      />
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="min-w-0">
          <NeedsYouQueue
            needsCount={needsCount}
            priorities={priorities}
            locationId={locationId}
            locationName={locationName}
            reviewUrl={reviewUrl}
            auditIssueCount={auditIssueCount}
            descriptionFix={descriptionFix}
          >
            <DailyBriefCard
              userName={displayName}
              locationId={locationId}
              canUseDailyBrief={canUseDailyBrief}
              briefMode={briefMode}
              pendingReviewsCount={location.pendingReviewsCount ?? 0}
              remainingReplies={remainingReplies}
              replyQuota={replyQuota}
              nextBriefAt={nextBriefAt}
              drafts={drafts}
              posts={posts}
              onRefresh={handleRefresh}
              onBatchApprove={handleBatchApproveDrafts}
              onApproveDraft={handleApproveDraft}
              onRejectDraft={handleRejectDraft}
              onEditDraft={handleEditDraft}
              onApprovePost={handleApprovePost}
              onRejectPost={handleRejectPost}
              onRegeneratePost={handleRegeneratePost}
            />
          </NeedsYouQueue>
        </div>
        <aside className="space-y-4 lg:sticky lg:top-6 lg:self-start">
          {aside}
        </aside>
      </div>
    </div>
  );
}
