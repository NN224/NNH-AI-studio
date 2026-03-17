import { getLocation } from "@/app/data/locations";
import {
  getDailyBriefData,
  getOverviewPerformance,
  type DailyBriefData,
} from "@/app/data/overview";
import { notFound } from "next/navigation";
import { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { LocationOverviewClient } from "./overview-client";
import { OverviewHeader } from "./_components/overview-header";
import { createClient } from "@/lib/supabase/server";
import { Suspense } from "react";
import { OverviewLoading } from "./_components/skeletons";
import type { PendingAction } from "@/components/agent/pending-approvals-banner";
import type { PlanId } from "@/lib/config/subscription-plans";
import { isDraftAwaitingApproval } from "@/lib/reviews/overview-review-drafts";

// Constants for review actions
const TRUNCATION_LENGTH = 100;
const STAR_LOW_THRESHOLD = 2;
const STAR_HIGH_THRESHOLD = 4;

function buildPendingReviewActions(
  briefData: DailyBriefData | null,
  anonymousLabel: string,
): PendingAction[] {
  return (
    briefData?.reviewDrafts
      .filter((draft) => isDraftAwaitingApproval(draft.status))
      .map((draft) => {
        const review = draft.review;
        const reviewerName = review?.reviewerName?.trim();
        const hasReviewerName =
          reviewerName !== undefined && reviewerName !== "";
        const displayReviewerName = hasReviewerName
          ? reviewerName
          : anonymousLabel;
        const draftReplyText = draft.draftReply ?? "";
        const description =
          draftReplyText.length > TRUNCATION_LENGTH
            ? `${draftReplyText.slice(0, TRUNCATION_LENGTH)}…`
            : draftReplyText;
        let priority: PendingAction["priority"] = "medium";
        if (
          review?.starRating !== null &&
          review?.starRating !== undefined &&
          review.starRating <= STAR_LOW_THRESHOLD
        ) {
          priority = "high";
        } else if (
          review?.starRating !== null &&
          review?.starRating !== undefined &&
          review.starRating >= STAR_HIGH_THRESHOLD
        ) {
          priority = "low";
        }
        return {
          id: draft.id,
          type: "review_reply",
          title: displayReviewerName,
          description,
          createdAt: draft.createdAt,
          priority,
        };
      }) ?? []
  );
}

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
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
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
  const supabaseClient = await createClient();
  const {
    data: { user },
  } = await supabaseClient.auth.getUser();

  // Fetch all data in parallel to eliminate waterfall
  const [location, briefData, performanceData, tDailyBrief, profileData] =
    await Promise.all([
      getLocation(locationId),
      getDailyBriefData(locationId),
      getOverviewPerformance(locationId),
      getTranslations("daily_brief"),
      // Fetch subscription tier in parallel (not sequentially)
      user
        ? supabaseClient
            .from("profiles")
            .select("subscription_tier")
            .eq("id", user.id)
            .single()
            .then((res) => res.data)
        : Promise.resolve(null),
    ]);

  if (!location) {
    notFound();
  }

  // Determine subscription tier from parallel-fetched data
  const subscriptionTier: PlanId =
    (profileData?.subscription_tier as PlanId) || "free";
  const isFreeTier = subscriptionTier === "free";

  const pendingReviewActions = buildPendingReviewActions(
    briefData,
    tDailyBrief("anonymous_reviewer"),
  );
  const headerSlot = (
    <OverviewHeader
      locationId={location.id}
      pendingReviewActions={pendingReviewActions}
    />
  );

  return (
    <LocationOverviewClient
      headerSlot={headerSlot}
      location={location}
      briefData={briefData}
      performanceData={performanceData}
      isFreeTier={isFreeTier}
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
