"use client";

import { useTranslations } from "next-intl";
import { Bot, ArrowRight } from "lucide-react";
import Link from "next/link";
import { DailyBriefCard } from "./DailyBriefCard";
import { ProfileHealthScore } from "./ProfileHealthScore";
import { BusinessHealthHero } from "./BusinessHealthHero";
import { WeeklyComparison } from "./WeeklyComparison";
import { CustomerInteractions } from "./CustomerInteractions";
import { PriorityActions } from "./PriorityActions";
import { LocationInfoCard } from "./LocationInfoCard";
import type { LocationDetail } from "@/app/data/locations";
import type {
  DailyBriefData,
  DraftStatus,
  PostStatus,
  OverviewPerformanceData,
} from "@/app/data/overview";

interface OverviewContentProps {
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
  performanceData: OverviewPerformanceData;
  handleRefresh: () => void;
  handleBatchApproveDrafts?: (ids: string[]) => Promise<void>;
}

export function OverviewContent({
  headerSlot,
  location,
  briefData,
  memoizedDrafts,
  memoizedPosts,
  performanceData,
  handleRefresh,
  handleBatchApproveDrafts,
}: OverviewContentProps): React.JSX.Element {
  const tDailyBrief = useTranslations("daily_brief");
  const t = useTranslations("overview_page");
  const locationId = location.id;
  const locationName = location.locationName ?? "";
  const primaryName = locationName.trim().split(" ")[0] ?? "";
  const displayName =
    primaryName !== "" ? primaryName : tDailyBrief("default_name");

  const comparison = performanceData?.comparison ?? null;
  const averageRating = location.averageRating
    ? parseFloat(location.averageRating)
    : 0;

  const handleBatchApproveDraftsSafe = async (ids: string[]): Promise<void> => {
    if (handleBatchApproveDrafts === undefined) return;
    await handleBatchApproveDrafts(ids);
  };

  return (
    <div className="flex-1 flex flex-col gap-5 p-4 lg:p-6 overflow-auto bg-mesh scrollbar-thin">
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

      {/* ROW 1: Business Health Hero + Profile Completeness */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 lg:gap-5">
        <div className="lg:col-span-2">
          <BusinessHealthHero
            location={location}
            comparison={comparison}
          />
        </div>
        <ProfileHealthScore location={location} />
      </div>

      {/* ROW 2: Priority Actions + Weekly Comparison */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 lg:gap-5">
        <PriorityActions location={location} />
        <div className="lg:col-span-2">
          <WeeklyComparison
            comparison={comparison}
            averageRating={averageRating}
          />
        </div>
      </div>

      {/* ROW 3: Customer Interactions + Location Info */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 lg:gap-5">
        <div className="lg:col-span-2">
          <CustomerInteractions comparison={comparison} />
        </div>
        <LocationInfoCard location={location} />
      </div>

      {/* AI Assistant CTA */}
      <Link
        href={`/dashboard/locations/${locationId}/assistant`}
        className="group flex items-center gap-4 p-4 rounded-xl border border-white/10 bg-zinc-900/30 hover:border-brand/30 hover:bg-brand/5 transition-all duration-300"
      >
        <div className="p-3 rounded-xl bg-brand/10 group-hover:bg-brand/20 transition-colors">
          <Bot className="h-6 w-6 text-brand" />
        </div>
        <div className="flex-1">
          <h3 className="text-sm font-medium text-white">
            {t("assistant_cta_title")}
          </h3>
          <p className="text-xs text-zinc-400 mt-0.5">
            {t("assistant_cta_desc")}
          </p>
        </div>
        <ArrowRight className="h-5 w-5 text-zinc-500 group-hover:text-brand group-hover:translate-x-1 transition-all" />
      </Link>
    </div>
  );
}
