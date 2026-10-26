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
  }>;
}

async function PostsDataFetcher({
  locationId,
  suggestionId,
}: {
  locationId: string;
  suggestionId?: string;
}): Promise<React.JSX.Element> {
  // Fetch location and all posts data in parallel on the server
  const [
    location,
    initialPosts,
    imageChoices,
    pendingSuggestions,
    entitlements,
  ] = await Promise.all([
    getLocation(locationId),
    getLocationPosts(locationId),
    getPostImageChoices(locationId),
    getPendingSuggestions(locationId, suggestionId),
    getEntitlements(),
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
      />
    </Suspense>
  );
}
