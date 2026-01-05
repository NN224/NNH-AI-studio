"use server";

import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { createSafeAction } from "@/lib/safe-action";
import { locations } from "@/lib/db/schema";
import { eq, and, sql } from "drizzle-orm";
import { getValidAccessToken } from "@/lib/google/api-client";
import { revalidatePath } from "next/cache";

const uploadMediaSchema = z.object({
  file: z.instanceof(File),
  locationId: z.string().uuid("Invalid location ID"),
  category: z.enum(["PROFILE", "COVER", "ADDITIONAL"]).optional(),
});

export const uploadMediaAction = createSafeAction(
  uploadMediaSchema,
  async (input, ctx) => {
    const { user, db } = ctx;
    const { file, locationId, category } = input;
    const startTime = Date.now();

    console.log("\n✏️ [Upload Media] Starting", {
      timestamp: new Date().toISOString(),
      userId: user.id,
      locationId,
      category: category || "ADDITIONAL",
    });

    try {
      const supabase = createClient();

      // 1. Verify location ownership and get location data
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
            sql`${locations.accountId} IN (
              SELECT id FROM google_accounts WHERE profile_id = ${user.id}
            )`
          )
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
      const accessToken = await getValidAccessToken(locationWithAccount.account);
      if (!accessToken) {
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
              category: category || "ADDITIONAL",
            },
            sourceUrl: publicUrl,
          }),
        }
      );

      const googleResult: { error?: { message?: string } } =
        await googleResponse.json();

      if (!googleResponse.ok) {
        throw new Error(
          googleResult.error?.message || "Failed to upload to Google"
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

      const duration = Date.now() - startTime;
      console.log("✅ [Upload Media] Success", {
        userId: user.id,
        locationId,
        duration: `${duration}ms`,
      });

      return { success: true, publicUrl };
    } catch (error) {
      const duration = Date.now() - startTime;
      console.error("❌ [Upload Media] Failed", {
        timestamp: new Date().toISOString(),
        userId: user.id,
        locationId,
        duration: `${duration}ms`,
        error: error instanceof Error ? error.message : String(error),
        stack: error instanceof Error ? error.stack : undefined,
      });
      throw error;
    }
  }
);
