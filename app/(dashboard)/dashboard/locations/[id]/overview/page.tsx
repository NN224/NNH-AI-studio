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
import { OverviewLoading } from "./_components/skeletons";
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

async function OverviewDataFetcher({
  locationId,
}: {
  locationId: string;
}): Promise<React.JSX.Element> {
  // Fetch all data in parallel to eliminate waterfall
  const [location, briefData, performanceData, entitlements, audit] =
    await Promise.all([
      getLocation(locationId),
      getDailyBriefData(locationId),
      getOverviewPerformance(locationId),
      getEntitlements(),
      getLocationAudit(locationId),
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

  return (
    <LocationOverviewClient
      location={location}
      briefData={briefData}
      performanceData={performanceData}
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
