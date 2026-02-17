"use server";

import { z } from "zod";
import { createSafeAction } from "@/lib/safe-action";
import { locations, googleAccounts } from "@/lib/db/schema";
import { eq, and, inArray } from "drizzle-orm";
import {
  getValidAccessToken,
  uploadImageToGoogle,
} from "@/lib/google/api-client";
import { revalidatePath } from "next/cache";
import { logError } from "@/lib/logger";

const uploadMediaSchema = z.object({
  file: z.instanceof(File),
  locationId: z.string().uuid("Invalid location ID"),
  category: z.enum(["PROFILE", "COVER", "ADDITIONAL"]).optional(),
});

export const uploadMediaAction = createSafeAction(
  uploadMediaSchema,
  async (input, ctx) => {
    const { user, db, supabase } = ctx;
    const { file, locationId, category } = input;

    try {
      // 1. Verify location ownership and get location data
      // First get user's google account IDs
      const userAccounts = await db
        .select({ id: googleAccounts.id })
        .from(googleAccounts)
        .where(eq(googleAccounts.profileId, user.id));

      const accountIds = userAccounts.map((a) => a.id);

      const locationResult = await db
        .select({
          id: locations.id,
          googleLocationId: locations.googleLocationId,
          accountId: locations.accountId,
        })
        .from(locations)
        .where(
          and(
            eq(locations.id, locationId),
            accountIds.length > 0
              ? inArray(locations.accountId, accountIds)
              : eq(locations.id, ""),
          ),
        )
        .limit(1);

      if (locationResult.length === 0) {
        throw new Error("Location not found or unauthorized");
      }

      const loc = locationResult[0];

      // Get account for access token
      const locationWithAccount = await db.query.locations.findFirst({
        where: eq(locations.id, locationId),
        with: { account: true },
      });

      if (!locationWithAccount?.account) {
        throw new Error("Location account not found");
      }

      // 2. Upload to Supabase Storage (Backup & Public URL Source)
      const fileExt = file.name.split(".").pop();
      const fileName = `${user.id}/${locationId}/${Date.now()}.${fileExt}`;

      const { error: uploadError } = await supabase.storage
        .from("location-media")
        .upload(fileName, file);

      if (uploadError) {
        throw new Error(`Storage Upload Failed: ${uploadError.message}`);
      }

      const {
        data: { publicUrl },
      } = supabase.storage.from("location-media").getPublicUrl(fileName);

      // 3. Get Google Access Token
      const accessToken = await getValidAccessToken(
        locationWithAccount.account,
      );
      if ((accessToken ?? "").trim() === "") {
        throw new Error("Failed to get Google Token");
      }

      // 4. Send to Google Business Profile
      const googleResponse = await fetch(
        `https://mybusiness.googleapis.com/v4/${loc.googleLocationId}/media`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${accessToken}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            mediaFormat: "PHOTO",
            locationAssociation: {
              category:
                (category ?? "").trim() !== ""
                  ? (category ?? "ADDITIONAL")
                  : "ADDITIONAL",
            },
            sourceUrl: publicUrl,
          }),
        },
      );

      const googleResult: { error?: { message?: string } } =
        await googleResponse.json();

      if (!googleResponse.ok) {
        throw new Error(
          (googleResult.error?.message ?? "").trim() !== ""
            ? (googleResult.error?.message as string)
            : "Failed to upload to Google",
        );
      }

      // 5. Update Local DB (Optimistic Update)
      if (category === "PROFILE") {
        await db
          .update(locations)
          .set({ logoUrl: publicUrl, updatedAt: new Date() })
          .where(eq(locations.id, locationId));
      } else if (category === "COVER") {
        await db
          .update(locations)
          .set({ coverUrl: publicUrl, updatedAt: new Date() })
          .where(eq(locations.id, locationId));
      }

      revalidatePath(`/dashboard/locations/${locationId}/media`);

      return { success: true, publicUrl };
    } catch (error) {
      logError("❌ [Upload Media] Failed", {
        timestamp: new Date().toISOString(),
        userId: user.id,
        locationId,
        error: error instanceof Error ? error.message : String(error),
        stack: error instanceof Error ? error.stack : undefined,
      });
      throw error;
    }
  },
);

// ============================================================================
// UPLOAD MEDIA TO GOOGLE (Base64)
// ============================================================================

type _MediaCategory =
  | "COVER"
  | "PROFILE"
  | "LOGO"
  | "EXTERIOR"
  | "INTERIOR"
  | "PRODUCT"
  | "ADDITIONAL";

const uploadMediaToGoogleSchema = z.object({
  locationId: z.string().uuid("Invalid location ID"),
  category: z.enum([
    "COVER",
    "PROFILE",
    "LOGO",
    "EXTERIOR",
    "INTERIOR",
    "PRODUCT",
    "ADDITIONAL",
  ]),
  base64Data: z.string().min(1, "Image data is required"),
});

/**
 * Upload media directly to Google Business Profile
 * Handles base64 image data and uploads to Google's API
 */
export const uploadMediaToGoogleAction = createSafeAction(
  uploadMediaToGoogleSchema,
  async (input, ctx) => {
    const { db, user: _user, helpers } = ctx;
    const { locationId, category, base64Data } = input;

    // 1. Verify ownership
    if (!(await helpers.verifyLocationOwnership(locationId))) {
      throw new Error("Location not found or unauthorized");
    }

    // 2. Get location with account relation
    const locationWithAccount = await db.query.locations.findFirst({
      where: eq(locations.id, locationId),
      with: { account: true },
    });

    if (!locationWithAccount?.account) {
      throw new Error("Location account not found");
    }

    const loc = locationWithAccount;
    const account = locationWithAccount.account;

    // 3. Validate Google resource name format
    let googleResourceName = loc.googleLocationId;

    if (!googleResourceName.startsWith("accounts/")) {
      // Try to construct full resource name
      const locationIdMatch = googleResourceName.match(/locations\/(\d+)/);
      if (locationIdMatch && account.googleAccountId) {
        googleResourceName = `accounts/${account.googleAccountId}/locations/${locationIdMatch[1]}`;
      } else {
        throw new Error(
          "Location data is incomplete. Please re-sync your locations from Google.",
        );
      }
    }

    // 4. Get valid access token
    const accessToken = await getValidAccessToken(account);
    if ((accessToken ?? "").trim() === "") {
      // Mark account as expired
      await db
        .update(googleAccounts)
        .set({ status: "expired", updatedAt: new Date() })
        .where(eq(googleAccounts.id, account.id));

      throw new Error("Google token expired. Please reconnect your account.");
    }

    // 5. Upload to Supabase Storage first (to get a public URL for Google)
    try {
      const buffer = Buffer.from(base64Data, "base64");
      const fileName = `${_user.id}/${locationId}/${crypto.randomUUID()}.jpg`;

      const { error: storageError } = await ctx.supabase.storage
        .from("location-media")
        .upload(fileName, buffer, {
          contentType: "image/jpeg",
          upsert: true,
        });

      if (storageError) {
        throw new Error(`Failed to upload to storage: ${storageError.message}`);
      }

      const {
        data: { publicUrl },
      } = ctx.supabase.storage.from("location-media").getPublicUrl(fileName);

      const resolvedPublicUrl = publicUrl ?? "";
      if (resolvedPublicUrl.trim() === "") {
        throw new Error("Failed to get public URL for uploaded file");
      }

      // 6. Upload to Google via URL
      const uploadResult = await uploadImageToGoogle(
        googleResourceName,
        accessToken as string,
        resolvedPublicUrl,
        category as "PROFILE" | "COVER" | "LOGO" | "ADDITIONAL",
      );

      if ((uploadResult.success ?? false) !== true) {
        throw new Error(
          (uploadResult.error ?? "").trim() !== ""
            ? (uploadResult.error as string)
            : "Google upload failed",
        );
      }

      // 7. Update local metadata if logo/cover
      if (
        (uploadResult.googleUrl ?? "").trim() !== "" &&
        (category === "LOGO" || category === "PROFILE" || category === "COVER")
      ) {
        const existingMetadata =
          loc.metadata !== undefined && loc.metadata !== null
            ? (loc.metadata as Record<string, unknown>)
            : {};
        const updatedMetadata = { ...existingMetadata };

        if (category === "LOGO" || category === "PROFILE") {
          updatedMetadata.logoUrl = uploadResult.googleUrl;
          updatedMetadata.supabaseLogoUrl = publicUrl;
        } else if (category === "COVER") {
          updatedMetadata.coverUrl = uploadResult.googleUrl;
          updatedMetadata.supabaseCoverUrl = publicUrl;
        }

        await db
          .update(locations)
          .set({
            metadata: updatedMetadata,
            supabaseLogoUrl:
              category === "LOGO" || category === "PROFILE"
                ? publicUrl
                : loc.supabaseLogoUrl,
            supabaseCoverUrl:
              category === "COVER" ? publicUrl : loc.supabaseCoverUrl,
            updatedAt: new Date(),
          })
          .where(eq(locations.id, locationId));
      }

      revalidatePath(`/dashboard/locations/${locationId}/media`);
      revalidatePath(`/dashboard/locations/${locationId}/profile`);

      return {
        success: true,
        url: uploadResult.googleUrl,
        category,
        message:
          "Image uploaded successfully! It may take 24-48 hours to appear publicly on Google.",
      };
    } catch (error: unknown) {
      logError("❌ [Upload Media to Google Action] Failed", {
        locationId,
        error: error instanceof Error ? error.message : String(error),
      });
      throw error;
    }
  },
);

// ==================== GET MEDIA ACTION ====================

import { media } from "@/lib/db/schema";
import { desc, count } from "drizzle-orm";

const getMediaSchema = z.object({
  locationId: z.string().uuid("Invalid location ID"),
  page: z.number().int().positive().default(1),
  pageSize: z.number().int().min(1).max(100).default(20),
  category: z.string().optional(),
});

/**
 * Get media for a location with pagination
 */
export const getMediaAction = createSafeAction(
  getMediaSchema,
  async (input, ctx) => {
    const { db, helpers } = ctx;
    const { locationId, page, pageSize, category } = input;
    const offset = (page - 1) * pageSize;

    // Verify ownership
    const isOwner = await helpers.verifyLocationOwnership(locationId);
    if (!isOwner) {
      throw new Error("Location not found or access denied");
    }

    // Get location for logo/cover URLs (prefer Supabase URLs)
    const [location] = await db
      .select({
        logoUrl: locations.logoUrl,
        coverUrl: locations.coverUrl,
        supabaseLogoUrl: locations.supabaseLogoUrl,
        supabaseCoverUrl: locations.supabaseCoverUrl,
      })
      .from(locations)
      .where(eq(locations.id, locationId))
      .limit(1);

    // Build conditions
    const conditions = [eq(media.locationId, locationId)];
    if ((category ?? "").trim() !== "" && category !== "all") {
      conditions.push(eq(media.category, category as string));
    }

    // Get counts
    const [{ totalCount }] = await db
      .select({ totalCount: count() })
      .from(media)
      .where(eq(media.locationId, locationId));

    const [{ filteredCount }] = await db
      .select({ filteredCount: count() })
      .from(media)
      .where(and(...conditions));

    // Fetch paginated media (include supabaseUrl for fallback)
    const mediaItems = await db
      .select({
        id: media.id,
        googleMediaId: media.googleMediaId,
        googleUrl: media.googleUrl,
        supabaseUrl: media.supabaseUrl,
        category: media.category,
        mediaFormat: media.mediaFormat,
        description: media.description,
        createdAt: media.createdAt,
      })
      .from(media)
      .where(and(...conditions))
      .orderBy(desc(media.createdAt))
      .limit(pageSize)
      .offset(offset);

    // Get unique categories
    const categoriesResult = await db
      .selectDistinct({ category: media.category })
      .from(media)
      .where(eq(media.locationId, locationId));

    const categories = categoriesResult
      .map((c) => c.category)
      .filter(Boolean) as string[];

    return {
      mediaItems,
      totalCount: Number(totalCount),
      filteredCount: Number(filteredCount),
      categories,
      // Prefer Supabase URLs (cached, no rate limiting) over Google CDN URLs
      logoUrl: location?.supabaseLogoUrl ?? location?.logoUrl ?? null,
      coverUrl: location?.supabaseCoverUrl ?? location?.coverUrl ?? null,
      page,
      pageSize,
      hasMore: offset + mediaItems.length < Number(filteredCount),
    };
  },
);
