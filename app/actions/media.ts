"use server";

import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { createSafeAction } from "@/lib/safe-action";
import { locations } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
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

    const supabase = createClient();

    // 1. Upload to Supabase Storage (Backup & Public URL Source)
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

    // 2. Prepare Google Upload
    const loc = await db.query.locations.findFirst({
      where: eq(locations.id, locationId),
      with: { account: true },
    });

    if (!loc || !loc.account) {
      throw new Error("Location not found");
    }

    const accessToken = await getValidAccessToken(loc.account);
    if (!accessToken) {
      throw new Error("Failed to get Google Token");
    }

    // 3. Send to Google Business Profile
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

    const googleResult = await googleResponse.json();

    if (!googleResponse.ok) {
      throw new Error(
        googleResult.error?.message || "Failed to upload to Google"
      );
    }

    // 4. Update Local DB (Optimistic Update)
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
  }
);
