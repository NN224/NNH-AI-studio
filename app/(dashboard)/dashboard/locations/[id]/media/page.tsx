import { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { db } from "@/lib/db";
import { locations, googleAccounts, profiles, media } from "@/lib/db/schema";
import { eq, and, desc, isNotNull, ne } from "drizzle-orm";
import { getCachedAuth } from "@/lib/auth";
import { MediaClient } from "./media-client";
import type { MediaRow } from "./_components/types";

export const metadata: Metadata = {
  title: "Media & Photos | NNH AI Studio",
  description: "Manage photos for your Google Business Profile",
};

interface MediaPageProps {
  params: Promise<{
    id: string;
  }>;
}

export default async function MediaPage({
  params,
}: MediaPageProps): Promise<React.JSX.Element> {
  const { id: locationId } = await params;

  // 1. Enforce authentication
  const { userId, isAuthenticated } = await getCachedAuth();
  if (!isAuthenticated || userId === null) {
    redirect("/sign-in");
  }

  // 2. Enforce ownership chain: profiles → google_accounts → locations
  const location = await db
    .select({
      id: locations.id,
      locationName: locations.locationName,
    })
    .from(locations)
    .innerJoin(googleAccounts, eq(locations.accountId, googleAccounts.id))
    .innerJoin(profiles, eq(googleAccounts.profileId, profiles.id))
    .where(and(eq(locations.id, locationId), eq(profiles.id, userId)))
    .limit(1)
    .then((rows) => rows[0] ?? null);

  if (!location) {
    notFound();
  }

  // 3. Load up to 200 media rows with non-null googleUrl, newest first (display columns only)
  const mediaRows = await db
    .select({
      id: media.id,
      googleMediaId: media.googleMediaId,
      googleUrl: media.googleUrl,
      category: media.category,
      mediaFormat: media.mediaFormat,
      description: media.description,
      createdAt: media.createdAt,
    })
    .from(media)
    .where(
      and(
        eq(media.locationId, locationId),
        isNotNull(media.googleUrl),
        ne(media.googleUrl, ""),
      ),
    )
    .orderBy(desc(media.createdAt))
    .limit(200);

  const initialMedia: MediaRow[] = mediaRows.map((row) => ({
    id: row.id,
    googleMediaId: row.googleMediaId,
    googleUrl: row.googleUrl,
    category: row.category,
    mediaFormat: row.mediaFormat,
    description: row.description,
    createdAt: row.createdAt.toISOString(),
  }));

  return (
    <MediaClient
      locationId={location.id}
      locationName={location.locationName}
      initialMedia={initialMedia}
    />
  );
}
