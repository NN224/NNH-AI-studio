import { getLocation } from "@/app/data/locations";
import { getDailyBriefData, getOverviewPerformance } from "@/app/data/overview";
import { getLocationAudit } from "@/app/data/audit";
import { rankPriorities } from "@/lib/audit/priorities";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { LocationOverviewClient } from "./overview-client";
import { getCachedAuth } from "@/lib/auth";
import { getEntitlements } from "@/app/data/subscription";
import { Suspense } from "react";
import { OverviewLoading, SearchTermsSkeleton } from "./_components/skeletons";
import { HowYoureDoing } from "./_components/how-youre-doing";
import { SearchTermsCard } from "./_components/search-terms-card";
import { getOverviewFacts } from "@/app/data/overview-reasons";
import { getSearchTermsMatch } from "@/app/data/search-terms-match";
import { explainMetrics } from "@/lib/overview/explain-metrics";
import { getDescriptionGap } from "@/lib/overview/description-gap";
import { AiDescriptionFix } from "./_components/ai-description-fix";
import { nextWeeklyBriefDate } from "@/lib/services/brief-schedule";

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

// Own Suspense boundary: the terms come from Google and must not hold up the page.
async function SearchTermsSlot({
  locationId,
}: {
  locationId: string;
}): Promise<React.JSX.Element> {
  const terms = await getSearchTermsMatch(locationId);
  return <SearchTermsCard locationId={locationId} terms={terms} />;
}

async function OverviewDataFetcher({
  locationId,
}: {
  locationId: string;
}): Promise<React.JSX.Element> {
  // Fetch all data in parallel to eliminate waterfall
  const [location, briefData, performanceData, entitlements, audit, facts] =
    await Promise.all([
      getLocation(locationId),
      getDailyBriefData(locationId),
      getOverviewPerformance(locationId),
      getEntitlements(),
      getLocationAudit(locationId),
      getOverviewFacts(locationId),
    ]);

  if (!location) {
    notFound();
  }

  const auditSignals = audit
    ? [
        ...audit.activitySignals,
        ...audit.reviewSignals,
        ...audit.visibilitySignals,
      ]
    : [];
  const priorities = rankPriorities(auditSignals, locationId);
  const reviewUrl =
    (audit as typeof audit & { reviewUrl?: string | null })?.reviewUrl ?? null;
  const auditIssueCount = priorities.length;

  const canUseDailyBrief = entitlements.features.dailyBrief;
  const isWeeklyBrief = Boolean(
    (entitlements.features as { weeklyBrief?: boolean }).weeklyBrief,
  );
  const briefMode: "daily" | "weekly" | "none" = canUseDailyBrief
    ? "daily"
    : isWeeklyBrief
      ? "weekly"
      : "none";

  const remainingReplies = entitlements.remaining.aiRepliesPerMonth;
  const replyQuota = entitlements.quotas.aiRepliesPerMonth;
  const nextBriefAt =
    briefMode === "weekly"
      ? nextWeeklyBriefDate(new Date()).toISOString()
      : undefined;

  const metrics = explainMetrics(
    performanceData?.comparison ?? null,
    facts,
    auditSignals,
    locationId,
  );
  const descriptionGap = audit
    ? getDescriptionGap(audit.profileScore.improvements)
    : null;
  const descriptionFix = descriptionGap ? (
    <AiDescriptionFix
      locationId={locationId}
      length={descriptionGap.length}
      canUseAi={entitlements.features.descriptionOptimizer}
    />
  ) : null;
  const aside = (
    <>
      <HowYoureDoing metrics={metrics} locationId={locationId} />
      <Suspense fallback={<SearchTermsSkeleton />}>
        <SearchTermsSlot locationId={locationId} />
      </Suspense>
    </>
  );

  return (
    <LocationOverviewClient
      location={location}
      briefData={briefData}
      profileScore={audit?.profileScore.percentage ?? null}
      aside={aside}
      descriptionFix={descriptionFix}
      canUseDailyBrief={canUseDailyBrief}
      briefMode={briefMode}
      remainingReplies={remainingReplies}
      replyQuota={replyQuota}
      nextBriefAt={nextBriefAt}
      priorities={priorities}
      reviewUrl={reviewUrl}
      auditIssueCount={auditIssueCount}
    />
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
