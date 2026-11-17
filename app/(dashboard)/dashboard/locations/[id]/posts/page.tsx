import { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getLocation } from "@/app/data/locations";
import {
  getLocationPosts,
  getPostImageChoices,
  getPendingSuggestions,
} from "@/app/data/posts";
import { getEntitlements } from "@/app/data/subscription";
import { getAssistantReport } from "@/app/data/assistant-reports";
import { PostsClient } from "./posts-client";
import PostsLoading from "./loading";

export const metadata: Metadata = {
  title: "Posts | NNH AI Studio",
  description: "Create and publish Google Business Profile posts",
};

interface PostsPageProps {
  params: Promise<{
    id: string;
  }>;
  searchParams: Promise<{
    suggestion?: string;
    /** A saved posting plan and the index of one of its posts (from "Review and post"). */
    plan?: string;
    item?: string;
  }>;
}

/** The text of one post of the user's own saved posting plan, or null. */
async function planItemText(
  locationId: string,
  planId: string | undefined,
  item: string | undefined,
): Promise<string | null> {
  if (planId === undefined || item === undefined) return null;
  const report = await getAssistantReport(locationId, planId);
  if (report?.body.kind !== "posting_plan") return null;
  return report.body.content.items[Number(item)]?.text ?? null;
}

async function PostsDataFetcher({
  locationId,
  suggestionId,
  planId,
  planItem,
}: {
  locationId: string;
  suggestionId?: string;
  planId?: string;
  planItem?: string;
}): Promise<React.JSX.Element> {
  // Fetch location and all posts data in parallel on the server
  const [
    location,
    initialPosts,
    imageChoices,
    pendingSuggestions,
    entitlements,
    planText,
  ] = await Promise.all([
    getLocation(locationId),
    getLocationPosts(locationId),
    getPostImageChoices(locationId),
    getPendingSuggestions(locationId, suggestionId),
    getEntitlements(),
    planItemText(locationId, planId, planItem),
  ]);

  if (!location) {
    notFound();
  }

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 lg:px-10">
      <PostsClient
        locationId={locationId}
        businessName={location.locationName ?? ""}
        websiteUrl={location.websiteUrl}
        initialPosts={initialPosts}
        imageChoices={imageChoices}
        pendingSuggestions={pendingSuggestions}
        initialSuggestionId={suggestionId ?? null}
        initialText={planText}
        aiWritesRemaining={entitlements.remaining.aiPostWritesPerMonth}
        aiWritesLimit={entitlements.quotas.aiPostWritesPerMonth}
        postsRemaining={entitlements.remaining.postsPerMonth}
        postsLimit={entitlements.quotas.postsPerMonth}
      />
    </div>
  );
}

export default async function PostsPage({
  params,
  searchParams,
}: PostsPageProps): Promise<React.JSX.Element> {
  const { id: locationId } = await params;
  const resolvedSearchParams = await searchParams;

  return (
    <Suspense fallback={<PostsLoading />}>
      <PostsDataFetcher
        locationId={locationId}
        suggestionId={resolvedSearchParams.suggestion}
        planId={resolvedSearchParams.plan}
        planItem={resolvedSearchParams.item}
      />
    </Suspense>
  );
}
