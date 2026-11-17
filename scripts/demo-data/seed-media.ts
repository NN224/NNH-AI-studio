// scripts/demo-data/seed-media.ts
// The demo venues' photos: read from scripts/demo-assets/<slug>/, stored in the location-media
// bucket under {locationId}/ like lib/supabase/media-storage.ts, and recorded as media rows.
import { readFile } from "node:fs/promises";
import path from "node:path";
import type { SupabaseClient } from "@supabase/supabase-js";
import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { locations, media } from "@/lib/db/schema";
import { STORAGE_CACHE_CONTROL_SECONDS } from "@/lib/constants";
import { compressDisplayImage } from "@/lib/media/compress-image";
import { mediaGoogleId } from "./seed-rows";
import type { VenueFixture } from "./types";

const BUCKET = "location-media";
const ASSETS = path.join(process.cwd(), "scripts", "demo-assets");
const EXT: Record<string, string> = {
  "image/png": "png",
  "image/webp": "webp",
};

interface VenuePhotos {
  uploaded: number;
  missing: string[];
  gallery: Map<number, string>;
}

/** Uploads one asset and returns its public URL, or null when the file is missing. */
async function uploadOne(
  supabase: SupabaseClient,
  v: VenueFixture,
  locationId: string,
  key: string,
): Promise<string | null> {
  let original: Buffer;
  try {
    original = await readFile(path.join(ASSETS, v.slug, `${key}.jpg`));
  } catch {
    return null;
  }
  const image = await compressDisplayImage(original, "image/jpeg");
  const file = `${locationId}/${/^\d$/.test(key) ? `gallery-${key}` : key}.${EXT[image.contentType] ?? "jpg"}`;
  const { error } = await supabase.storage
    .from(BUCKET)
    .upload(file, image.buffer, {
      contentType: image.contentType,
      upsert: true,
      cacheControl: STORAGE_CACHE_CONTROL_SECONDS,
    });
  if (error)
    throw new Error(`Uploading ${v.slug}/${key}.jpg failed: ${error.message}`);
  return supabase.storage.from(BUCKET).getPublicUrl(file).data.publicUrl;
}

async function insertMediaRow(
  v: VenueFixture,
  locationId: string,
  key: string,
  url: string,
  category: string,
): Promise<void> {
  await db.insert(media).values({
    locationId,
    googleMediaId: mediaGoogleId(v, key),
    googleUrl: url,
    supabaseUrl: url,
    category,
    mediaFormat: "PHOTO",
  });
}

/** Logo, cover and gallery 1..6; a missing file is skipped and reported. */
export async function uploadVenuePhotos(
  supabase: SupabaseClient,
  v: VenueFixture,
  locationId: string,
): Promise<VenuePhotos> {
  const keys = ["logo", "cover", "1", "2", "3", "4", "5", "6"];
  const missing: string[] = [];
  const gallery = new Map<number, string>();
  const brand: Record<string, string> = {};
  for (const key of keys) {
    const url = await uploadOne(supabase, v, locationId, key);
    if (url === null) {
      missing.push(`${v.slug}/${key}.jpg`);
      continue;
    }
    const n = Number(key);
    const category = Number.isNaN(n)
      ? key.toUpperCase()
      : (v.galleryCategories[n - 1] ?? "ADDITIONAL");
    await insertMediaRow(v, locationId, key, url, category);
    if (Number.isNaN(n)) brand[key] = url;
    else gallery.set(n, url);
  }
  const logo = brand.logo ?? null;
  const cover = brand.cover ?? null;
  const [row] = await db
    .select({ metadata: locations.metadata })
    .from(locations)
    .where(eq(locations.id, locationId));
  await db
    .update(locations)
    .set({
      logoUrl: logo,
      coverUrl: cover,
      supabaseLogoUrl: logo,
      supabaseCoverUrl: cover,
      metadata: {
        ...(row?.metadata as Record<string, unknown> | null),
        logoUrl: logo,
        coverUrl: cover,
      },
    })
    .where(eq(locations.id, locationId));
  return { uploaded: keys.length - missing.length, missing, gallery };
}

/** Deletes the stored photos of the given (old demo) locations. */
export async function removeStoredPhotos(
  supabase: SupabaseClient,
  locationIds: readonly string[],
): Promise<void> {
  for (const id of locationIds) {
    const { data } = await supabase.storage
      .from(BUCKET)
      .list(id, { limit: 100 });
    const files = (data ?? []).map((f) => `${id}/${f.name}`);
    if (files.length > 0) await supabase.storage.from(BUCKET).remove(files);
  }
}
