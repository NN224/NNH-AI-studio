"use server";

import { createClient } from "@/lib/supabase/server";
import { db } from "@/lib/db";
import { locations } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { getValidAccessToken } from "@/lib/google/api-client";
import { revalidatePath } from "next/cache";

type MediaCategory = "PROFILE" | "COVER" | "ADDITIONAL";

interface UploadResult {
  success?: boolean;
  publicUrl?: string;
  error?: string;
}

export async function uploadMediaAction(formData: FormData): Promise<UploadResult> {
  const supabase = createClient();

  // 1. Auth Check
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Unauthorized" };

  const file = formData.get("file") as File | null;
  const locationId = formData.get("locationId") as string | null;
  const category = formData.get("category") as MediaCategory | null;

  if (!file || !locationId) {
    return { error: "Missing required fields" };
  }

  try {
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

    // 3. Prepare Google Upload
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

    const googleResult = await googleResponse.json();

    if (!googleResponse.ok) {
      console.error("[uploadMediaAction] Google Upload Error:", googleResult);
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

    return { success: true, publicUrl };
  } catch (error) {
    console.error("[uploadMediaAction] Error:", error);
    return {
      error: error instanceof Error ? error.message : "Upload failed",
    };
  }
}
