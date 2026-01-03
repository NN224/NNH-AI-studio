import { Metadata } from "next";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { locations } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { PostsClient } from "./posts-client";
import { Button } from "@/components/ui/button";
import { Newspaper, Plus } from "lucide-react";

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
      googleAccountId: true,
    },
  });

  if (!location) {
    return notFound();
  }

  return (
    <div className="p-6 space-y-6 max-w-6xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-lg bg-primary/10 text-primary">
            <Newspaper className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-lg font-semibold text-white">Google Posts</h2>
            <p className="text-sm text-zinc-500">
              Share updates, offers & events with customers
            </p>
          </div>
        </div>

        <Button className="gap-2">
          <Plus className="h-4 w-4" />
          Create Post
        </Button>
      </div>

      {/* Posts Content */}
      <PostsClient location={location} />
    </div>
  );
}
