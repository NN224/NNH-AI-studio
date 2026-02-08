import { Metadata } from "next";
import { notFound } from "next/navigation";
import { getLocationPosts } from "@/app/data/posts"; // Import from DAL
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

export default async function PostsPage({
  params,
}: PostsPageProps): Promise<React.JSX.Element> {
  const { id: locationId } = await params;

  // 1. جلب بيانات الموقع (مع التحقق من الملكية عبر DAL في getLocationPosts)
  const location = await db.query.locations.findFirst({
    where: eq(locations.id, locationId),
    columns: {
      id: true,
      locationName: true,
      googleLocationId: true,
      accountId: true,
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

  // 2. ✅ جلب المنشورات الأولية (Hydration) - DAL يتضمن التحقق من الملكية
  const initialPosts = await getLocationPosts({
    locationId,
    page: 1,
    limit: 20,
  });

  return (
    <div className="p-6 space-y-6 max-w-6xl mx-auto">
      <PostsClient
        location={{
          id: location.id,
          locationName: location.locationName,
          googleLocationId: location.googleLocationId,
          googleAccountId: location.account?.googleAccountId || null,
        }}
        initialData={initialPosts || null} // مرر البيانات هنا (null إذا فشل التحقق من الملكية)
      />
    </div>
  );
}
