import { Metadata } from "next";
import { notFound } from "next/navigation";
import { getLocationPosts } from "@/app/data/posts";
import { getLocation } from "@/app/data/locations";
import { PostsClient } from "./posts-client";
import { Suspense } from "react";
import PostsLoading from "./loading";

export const metadata: Metadata = {
  title: "Posts | NNH AI Studio",
  description: "Create and manage Google Business Profile posts",
};

interface PostsPageProps {
  params: Promise<{
    id: string;
  }>;
}

async function PostsDataFetcher({
  locationId,
}: {
  locationId: string;
}): Promise<React.JSX.Element> {
  // Fetch location and posts in parallel (both use cached auth)
  const [location, initialPosts] = await Promise.all([
    getLocation(locationId),
    getLocationPosts({ locationId, page: 1, limit: 20 }),
  ]);

  if (!location) {
    return notFound();
  }

  return (
    <div className="p-6 space-y-6 max-w-6xl mx-auto">
      <PostsClient
        location={{
          id: location.id,
          locationName: location.locationName,
          googleLocationId: location.googleLocationId,
          googleAccountId: null,
          timezone: location.settings?.timezone ?? null,
        }}
        initialData={initialPosts || null}
      />
    </div>
  );
}

export default async function PostsPage({
  params,
}: PostsPageProps): Promise<React.JSX.Element> {
  const { id: locationId } = await params;

  return (
    <Suspense fallback={<PostsLoading />}>
      <PostsDataFetcher locationId={locationId} />
    </Suspense>
  );
}
