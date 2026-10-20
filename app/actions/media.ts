"use server";

import { z } from "zod";
import { createSafeAction, type ActionContext } from "@/lib/safe-action";
import { locations, media } from "@/lib/db/schema";
import { eq, and } from "drizzle-orm";
import {
  getValidAccessToken,
  buildResourceName,
} from "@/lib/google/api-client";
import {
  startGoogleMediaUpload,
  uploadGoogleMediaBytes,
  createGoogleMediaItem,
  deleteGoogleMedia,
  type GoogleMediaCategory,
  type GoogleCreatedMediaItem,
} from "@/lib/google/media-upload";
import { revalidatePath } from "next/cache";

// ============================================================================
// DIRECT GOOGLE MEDIA UPLOAD HELPER (Zero Supabase Storage)
// ============================================================================

interface DirectGoogleUploadInput {
  db: ActionContext["db"];
  locationId: string;
  base64Data: string;
  mimeType: "image/jpeg" | "image/png";
  category: GoogleMediaCategory;
  description?: string;
}

interface DirectGoogleUploadResult {
  createdItem: GoogleCreatedMediaItem;
  googleUrl: string | null;
  accountId: string;
}

/**
 * Shared 3-step direct Google My Business v4 upload without Supabase storage.
 */
async function uploadDirectToGoogle({
  db,
  locationId,
  base64Data,
  mimeType,
  category,
  description,
}: DirectGoogleUploadInput): Promise<DirectGoogleUploadResult> {
  // 1. Decode and validate image size (max 5 MB decoded)
  const cleanBase64 = base64Data.replace(/^data:[^;]+;base64,/, "");
  const buffer = Buffer.from(cleanBase64, "base64");
  const MAX_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

  if (buffer.length > MAX_SIZE_BYTES) {
    throw new Error("Image exceeds the maximum allowed size of 5 MB");
  }
  if (buffer.length === 0) {
    throw new Error("Invalid image data");
  }

  // 2. Get location and account relation
  const locationWithAccount = await db.query.locations.findFirst({
    where: eq(locations.id, locationId),
    with: { account: true },
  });

  if (!locationWithAccount?.account) {
    throw new Error("Location account not found");
  }

  const loc = locationWithAccount;
  const account = locationWithAccount.account;

  // 3. Build location resource name
  let locationResourceName: string;
  if (loc.googleLocationId.startsWith("accounts/")) {
    locationResourceName = loc.googleLocationId;
  } else if (account.googleAccountId) {
    locationResourceName = buildResourceName(
      account.googleAccountId,
      loc.googleLocationId,
    );
  } else {
    throw new Error(
      "Location data is incomplete. Please re-sync your locations from Google.",
    );
  }

  // 4. Get valid access token
  const accessToken = await getValidAccessToken(account);
  if (!accessToken || accessToken.trim() === "") {
    throw new Error(
      "Could not reach Google right now. Please reconnect your Google account in Settings.",
    );
  }

  // 5. Direct Google My Business v4 upload (3 steps)
  // Step (a): Start upload session
  const { resourceName } = await startGoogleMediaUpload(
    locationResourceName,
    accessToken,
  );

  // Step (b): Upload image bytes
  await uploadGoogleMediaBytes(
    resourceName,
    buffer,
    mimeType,
    accessToken,
  );

  // Step (c): Register media item
  const createdItem = await createGoogleMediaItem(
    locationResourceName,
    resourceName,
    category,
    accessToken,
    description,
  );

  // 6. Extract Google URL (matching sync-media mapping)
  const googleUrl =
    (createdItem.googleUrl ?? "").trim() !== ""
      ? (createdItem.googleUrl ?? "")
      : (createdItem.thumbnailUrl ?? "").trim() !== ""
        ? (createdItem.thumbnailUrl ?? "")
        : null;

  return {
    createdItem,
    googleUrl,
    accountId: account.id,
  };
}

// ============================================================================
// UPLOAD BRANDING PHOTO (LOGO / COVER) DIRECT TO GOOGLE
// ============================================================================

const uploadBrandingPhotoSchema = z.object({
  locationId: z.string().uuid("Invalid location ID"),
  kind: z.enum(["LOGO", "COVER"]),
  base64Data: z.string().min(1, "Image data is required"),
  mimeType: z.enum(["image/jpeg", "image/png"]),
});

export const uploadBrandingPhotoAction = createSafeAction(
  uploadBrandingPhotoSchema,
  async (input, ctx) => {
    const { db, helpers } = ctx;
    const { locationId, kind, base64Data, mimeType } = input;

    // 1. Verify ownership
    if (!(await helpers.verifyLocationOwnership(locationId))) {
      throw new Error("Location not found or unauthorized");
    }

    // 2. Direct upload to Google
    const { createdItem, googleUrl, accountId } = await uploadDirectToGoogle({
      db,
      locationId,
      base64Data,
      mimeType,
      category: kind,
    });

    if (googleUrl) {
      // 3. Update location logoUrl or coverUrl
      await db
        .update(locations)
        .set({
          ...(kind === "LOGO" ? { logoUrl: googleUrl } : { coverUrl: googleUrl }),
          updatedAt: new Date(),
        })
        .where(eq(locations.id, locationId));

      // 4. Upsert media row like uploadPhotoToGoogle
      await db
        .insert(media)
        .values({
          locationId,
          googleMediaId: createdItem.name,
          googleUrl,
          supabaseUrl: null,
          category: kind,
          mediaFormat: createdItem.mediaFormat ?? "PHOTO",
          description: null,
          sourceUrl: null,
        })
        .onConflictDoUpdate({
          target: media.googleMediaId,
          set: {
            googleUrl,
            supabaseUrl: null,
            category: kind,
            mediaFormat: createdItem.mediaFormat ?? "PHOTO",
            updatedAt: new Date(),
          },
        });
    } else {
      // Trigger media sync event if Google returned no URL yet
      await helpers.triggerEvent("app/sync.location_media", {
        locationId,
        accountId,
      });
    }

    // Revalidate location and subpages
    revalidatePath(`/dashboard/locations/${locationId}`);
    revalidatePath(`/dashboard/locations/${locationId}/profile`);
    revalidatePath(`/dashboard/locations/${locationId}/overview`);
    revalidatePath(`/dashboard/locations/${locationId}/audit`);
    revalidatePath(`/dashboard/locations/${locationId}/media`);

    return { url: googleUrl };
  },
);

// ============================================================================
// DIRECT GOOGLE MEDIA UPLOAD & DELETE (Zero Supabase Storage)
// ============================================================================

const uploadPhotoToGoogleSchema = z.object({
  locationId: z.string().uuid("Invalid location ID"),
  category: z.enum([
    "ADDITIONAL",
    "INTERIOR",
    "EXTERIOR",
    "FOOD_AND_DRINK",
    "MENU",
    "AT_WORK",
    "TEAMS",
  ]),
  base64Data: z.string().min(1, "Image data is required"),
  mimeType: z.enum(["image/jpeg", "image/png"]),
  description: z.string().trim().max(300).optional(),
});

/**
 * Upload a photo directly to Google My Business v4 (never into Supabase Storage)
 */
export const uploadPhotoToGoogle = createSafeAction(
  uploadPhotoToGoogleSchema,
  async (input, ctx) => {
    const { db, helpers } = ctx;
    const { locationId, category, base64Data, mimeType, description } =
      input;

    // 1. Verify ownership
    if (!(await helpers.verifyLocationOwnership(locationId))) {
      throw new Error("Location not found or unauthorized");
    }

    // 2. Direct upload to Google
    const { createdItem, googleUrl, accountId } = await uploadDirectToGoogle({
      db,
      locationId,
      base64Data,
      mimeType,
      category,
      description,
    });

    // Google can still be processing the photo; it is live on the profile
    // and the next media sync stores it, so trigger sync and return.
    if (!googleUrl) {
      await helpers.triggerEvent("app/sync.location_media", {
        locationId,
        accountId,
      });
      revalidatePath(`/dashboard/locations/${locationId}/media`);
      revalidatePath(`/dashboard/locations/${locationId}/overview`);
      revalidatePath(`/dashboard/locations/${locationId}/audit`);
      revalidatePath(`/dashboard/locations/${locationId}/profile`);
      return { success: true, media: null };
    }

    // 3. Insert into media table with null supabaseUrl
    const [insertedMedia] = await db
      .insert(media)
      .values({
        locationId,
        googleMediaId: createdItem.name,
        googleUrl,
        supabaseUrl: null,
        category,
        mediaFormat: createdItem.mediaFormat ?? "PHOTO",
        description:
          description !== undefined && description !== "" ? description : null,
        sourceUrl: null,
      })
      .onConflictDoUpdate({
        target: media.googleMediaId,
        set: {
          googleUrl,
          supabaseUrl: null,
          category,
          mediaFormat: createdItem.mediaFormat ?? "PHOTO",
          updatedAt: new Date(),
        },
      })
      .returning();

    revalidatePath(`/dashboard/locations/${locationId}/media`);
    revalidatePath(`/dashboard/locations/${locationId}/overview`);
    revalidatePath(`/dashboard/locations/${locationId}/audit`);
    revalidatePath(`/dashboard/locations/${locationId}/profile`);

    return {
      success: true,
      media: insertedMedia,
    };
  },
);

const deletePhotoSchema = z.object({
  locationId: z.string().uuid("Invalid location ID"),
  mediaId: z.string().uuid("Invalid media ID"),
});

/**
 * Delete a photo from Google then remove its row from the database
 */
export const deletePhoto = createSafeAction(
  deletePhotoSchema,
  async (input, ctx) => {
    const { db, helpers } = ctx;
    const { locationId, mediaId } = input;

    // 1. Verify ownership
    if (!(await helpers.verifyLocationOwnership(locationId))) {
      throw new Error("Location not found or unauthorized");
    }

    // 2. Find media row
    const [mediaItem] = await db
      .select()
      .from(media)
      .where(and(eq(media.id, mediaId), eq(media.locationId, locationId)))
      .limit(1);

    if (!mediaItem) {
      throw new Error("Photo not found");
    }

    // 3. Get Google account and access token
    const locationWithAccount = await db.query.locations.findFirst({
      where: eq(locations.id, locationId),
      with: { account: true },
    });

    if (!locationWithAccount?.account) {
      throw new Error(
        "Your Google connection expired. Reconnect Google in Settings to delete this photo.",
      );
    }

    const accessToken = await getValidAccessToken(locationWithAccount.account);
    if (!accessToken || accessToken.trim() === "") {
      throw new Error(
        "Your Google connection expired. Reconnect Google in Settings to delete this photo.",
      );
    }

    // 4. Delete on Google My Business
    await deleteGoogleMedia(mediaItem.googleMediaId, accessToken);

    // 5. Delete row from media table
    await db
      .delete(media)
      .where(and(eq(media.id, mediaId), eq(media.locationId, locationId)));

    // 6. If deleted photo's URL equals logoUrl or coverUrl, set that column to null
    const updates: { logoUrl?: null; coverUrl?: null; updatedAt: Date } = {
      updatedAt: new Date(),
    };
    let shouldUpdateLocation = false;

    if (
      mediaItem.googleUrl &&
      locationWithAccount.logoUrl === mediaItem.googleUrl
    ) {
      updates.logoUrl = null;
      shouldUpdateLocation = true;
    }
    if (
      mediaItem.googleUrl &&
      locationWithAccount.coverUrl === mediaItem.googleUrl
    ) {
      updates.coverUrl = null;
      shouldUpdateLocation = true;
    }

    if (shouldUpdateLocation) {
      await db
        .update(locations)
        .set(updates)
        .where(eq(locations.id, locationId));
    }

    revalidatePath(`/dashboard/locations/${locationId}/media`);
    revalidatePath(`/dashboard/locations/${locationId}/overview`);
    revalidatePath(`/dashboard/locations/${locationId}/audit`);
    revalidatePath(`/dashboard/locations/${locationId}/profile`);

    return {
      success: true,
      deletedId: mediaId,
    };
  },
);
