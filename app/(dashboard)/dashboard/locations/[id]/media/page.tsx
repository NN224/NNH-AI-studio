import { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { db } from "@/lib/db";
import { locations, googleAccounts, profiles, media } from "@/lib/db/schema";
import {
  eq,
  and,
  desc,
  isNotNull,
  ne,
  or,
  isNull,
  notInArray,
} from "drizzle-orm";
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

  // 2. Enforce ownership chain & get google account connection status
  const [location, accountRows] = await Promise.all([
    db
      .select({
        id: locations.id,
        locationName: locations.locationName,
      })
      .from(locations)
      .innerJoin(googleAccounts, eq(locations.accountId, googleAccounts.id))
      .innerJoin(profiles, eq(googleAccounts.profileId, profiles.id))
      .where(and(eq(locations.id, locationId), eq(profiles.id, userId)))
      .limit(1)
      .then((rows) => rows[0] ?? null),
    db
      .select({ status: googleAccounts.status })
      .from(googleAccounts)
      .innerJoin(locations, eq(locations.accountId, googleAccounts.id))
      .where(eq(locations.id, locationId))
      .limit(1),
  ]);

  if (!location) {
    notFound();
  }

  const googleStatus = accountRows[0]?.status ?? "disconnected";
  const isGoogleExpired = googleStatus !== "connected";

  // 3. Load up to 200 media rows with non-null googleUrl, newest first, excluding LOGO, COVER, PROFILE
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
        or(
          isNull(media.category),
          notInArray(media.category, ["LOGO", "COVER", "PROFILE"]),
        ),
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
      isGoogleExpired={isGoogleExpired}
    />
  );
}
