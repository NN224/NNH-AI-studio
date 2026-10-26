import { getLocation } from "@/app/data/locations";
import { getOverviewPerformance } from "@/app/data/overview";
import { getLocationAudit } from "@/app/data/audit";
import { getOverviewHubData } from "@/app/data/overview-hub";
import { getOverviewFacts } from "@/app/data/overview-reasons";
import { getLocationReviewStats } from "@/app/data/review-stats";
import { getEntitlements } from "@/app/data/subscription";
import {
  auditVerdict,
  pickAssistantTopic,
  postsVerdict,
  profileVerdict,
  reviewsVerdict,
  type HubVerdict,
} from "@/lib/overview/hub-verdicts";
import { rankPriorities } from "@/lib/audit/priorities";
import { getCachedAuth } from "@/lib/auth";
import { sanitizeUrl } from "@/lib/utils";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { Suspense } from "react";
import { AssistantCard } from "./_components/assistant-card";
import { AuditCard } from "./_components/audit-card";
import { PerformanceSlot, SummarySlot } from "./_components/hub-slots";
import { OverviewHeader } from "./_components/overview-header";
import { PostsCard } from "./_components/posts-card";
import { ProfileCard } from "./_components/profile-card";
import { ReviewsCard } from "./_components/reviews-card";
import {
  OverviewLoading,
  PerformanceCardSkeleton,
  SummarySkeleton,
} from "./_components/skeletons";

interface PageProps {
  params: Promise<{
    id: string;
  }>;
}

// Dynamic Metadata - Shows location name in browser tab
export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { id } = await params;

  // SECURITY: Avoid leaking location data to unauthenticated users
  const { isAuthenticated } = await getCachedAuth();

  if (!isAuthenticated) {
    return {
      title: "Overview | NNH AI Studio",
      description: "Your AI-powered business management dashboard",
    };
  }

  const location = await getLocation(id);

  return {
    title: location
      ? `${location.locationName} | NNH AI Studio`
      : "Overview | NNH AI Studio",
    description: location
      ? `Manage ${location.locationName} with AI-powered insights`
      : "Your AI-powered business management dashboard",
  };
}

const EMPTY_STARS = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 } as const;

async function OverviewDataFetcher({
  locationId,
}: {
  locationId: string;
}): Promise<React.JSX.Element> {
  // Google data is slow: start it now, stream it in below.
  const performance = getOverviewPerformance(locationId);
  const [location, hub, audit, facts, stats, entitlements] = await Promise.all([
    getLocation(locationId),
    getOverviewHubData(locationId),
    getLocationAudit(locationId),
    getOverviewFacts(locationId),
    getLocationReviewStats(locationId),
    getEntitlements(),
  ]);

  if (!location) {
    notFound();
  }

  const base = `/dashboard/locations/${locationId}`;
  const unreplied = hub?.unreplied ?? 0;
  const unrepliedLowStar = facts?.unrepliedLowStar ?? 0;
  const daysSinceLastPost = facts?.daysSinceLastPost ?? null;
  const signals = audit
    ? [
        ...audit.activitySignals,
        ...audit.reviewSignals,
        ...audit.visibilitySignals,
      ]
    : [];
  const completeness = audit?.completeness ?? null;
  const baseVerdicts: HubVerdict[] = [
    reviewsVerdict(unreplied),
    postsVerdict(daysSinceLastPost),
    ...(audit
      ? [
          profileVerdict(audit.completeness.importantCount),
          auditVerdict(signals),
        ]
      : []),
  ];

  // The button goes where the top finding is fixed; with none, the performance view.
  const auditHref =
    rankPriorities(signals, locationId)[0]?.href ??
    `${base}/insights?tab=performance`;

  const limit = entitlements.quotas.aiRepliesPerMonth;
  const quota = Number.isFinite(limit)
    ? { remaining: entitlements.remaining.aiRepliesPerMonth, limit }
    : null;
  const rating = parseFloat(location.averageRating ?? "");

  return (
    <div className="mx-auto w-full max-w-7xl space-y-6 px-4 py-6 sm:px-6 lg:px-10">
      <OverviewHeader
        location={location}
        coverUrl={hub?.coverUrl ?? null}
        logoUrl={hub?.logoUrl ?? null}
        profileScore={completeness?.percentage ?? null}
        mapsUri={sanitizeUrl(location.metadata?.mapsUri ?? null)}
        summary={
          <Suspense fallback={<SummarySkeleton />}>
            <SummarySlot
              performance={performance}
              baseVerdicts={baseVerdicts}
            />
          </Suspense>
        }
      />
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3">
        <ReviewsCard
          href={`${base}/reviews`}
          rating={rating > 0 ? rating : null}
          starCounts={stats?.starCounts ?? EMPTY_STARS}
          unreplied={unreplied}
          unrepliedLowStar={unrepliedLowStar}
        />
        <PostsCard
          href={`${base}/posts`}
          daysSinceLastPost={daysSinceLastPost}
          suggestion={hub?.suggestion ?? null}
        />
        {audit ? (
          <>
            <ProfileCard
              href={`${base}/profile`}
              completeness={audit.completeness}
            />
            <AuditCard
              href={auditHref}
              locationId={locationId}
              signals={signals}
              summary={audit.summary}
            />
          </>
        ) : null}
        <Suspense fallback={<PerformanceCardSkeleton />}>
          <PerformanceSlot
            performance={performance}
            facts={facts}
            signals={signals}
            locationId={locationId}
            href={`${base}/insights`}
          />
        </Suspense>
        <AssistantCard
          href={`${base}/assistant`}
          topic={pickAssistantTopic({
            unrepliedLowStar,
            unreplied,
            daysSinceLastPost,
            profileGaps: completeness?.importantCount ?? null,
          })}
          counts={{ unreplied, unrepliedLowStar }}
          quota={quota}
        />
      </div>
    </div>
  );
}

export default async function LocationDashboardPage({
  params,
}: PageProps): Promise<React.JSX.Element> {
  const { id: locationId } = await params;

  return (
    <Suspense fallback={<OverviewLoading />}>
      <OverviewDataFetcher locationId={locationId} />
    </Suspense>
  );
}
