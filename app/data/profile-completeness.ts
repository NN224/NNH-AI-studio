// app/data/profile-completeness.ts
// Data Access Layer for the one profile completeness number (lib/profile/completeness.ts):
// loads what the model needs beyond the location row (photos, logo, cover, attributes).

import {
  and,
  count,
  desc,
  eq,
  inArray,
  isNotNull,
  isNull,
  ne,
  notInArray,
  or,
} from "drizzle-orm";
import { cache } from "react";
import { db } from "@/lib/db";
import { locations, media } from "@/lib/db/schema";
import { getLocation, type LocationDetail } from "@/app/data/locations";
import {
  completenessOf,
  type MediaFacts,
  type ProfileCompleteness,
} from "@/lib/profile/completeness";

export async function loadMediaFacts(locationId: string): Promise<MediaFacts> {
  const [brandRows, countRows] = await Promise.all([
    db
      .select({
        category: media.category,
        supabaseUrl: media.supabaseUrl,
        googleUrl: media.googleUrl,
      })
      .from(media)
      .where(
        and(
          eq(media.locationId, locationId),
          inArray(media.category, ["LOGO", "COVER"]),
          ne(media.googleUrl, ""),
        ),
      )
      .orderBy(desc(media.createdAt))
      .limit(10),
    db
      .select({ n: count() })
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
      ),
  ]);
  const pick = (category: string): string | null => {
    const r = brandRows.find((b) => b.category === category);
    return r === undefined ? null : (r.supabaseUrl ?? r.googleUrl);
  };
  return {
    logoUrl: pick("LOGO"),
    coverUrl: pick("COVER"),
    photoCount: Number(countRows[0]?.n ?? 0),
  };
}

interface ProfileCompletenessData {
  completeness: ProfileCompleteness;
  facts: MediaFacts;
  location: LocationDetail;
}

/** Null when the location is not the signed-in user's. */
export const getProfileCompleteness = cache(
  async (locationId: string): Promise<ProfileCompletenessData | null> => {
    const location = await getLocation(locationId);
    if (location === null) return null;
    const [facts, attrRows] = await Promise.all([
      loadMediaFacts(locationId),
      db
        .select({ attributes: locations.attributes })
        .from(locations)
        .where(eq(locations.id, locationId))
        .limit(1),
    ]);
    const completeness = completenessOf(
      { ...location, attributes: attrRows[0]?.attributes ?? null },
      facts,
    );
    return { completeness, facts, location };
  },
);
