import { Metadata } from "next";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { locations } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { PostsClient } from "./posts-client";

export const metadata: Metadata = {
  title: "Posts | NNH AI Studio",
  description: "Create and manage Google Business Profile posts",
};

interface PostsPageProps {
  params: Promise<{
    id: string;
  }>;
}

export default async function PostsPage({ params }: PostsPageProps) {
  const { id } = await params;

  const location = await db.query.locations.findFirst({
    where: eq(locations.id, id),
    columns: {
      id: true,
      locationName: true,
      googleLocationId: true,
    },
    with: {
      account: {
        columns: {
          googleAccountId: true,
        },
      },
    },
  });

  if (!location) {
    return notFound();
  }

  return (
    <div className="p-6 space-y-6 max-w-6xl mx-auto">
      {/* Posts Content - Header is inside PostsClient now */}
      <PostsClient location={{
        id: location.id,
        locationName: location.locationName,
        googleLocationId: location.googleLocationId,
        googleAccountId: location.account?.googleAccountId || null,
      }} />
    </div>
  );
}
