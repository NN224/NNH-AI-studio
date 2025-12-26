import { NextRequest, NextResponse } from "next/server";
import { eq, and } from "drizzle-orm";
import { db } from "@/lib/db";
import { googleAccounts, locations } from "@/lib/db/schema";
import { createClient } from "@/lib/supabase/server";
import {
  getValidAccessToken,
  uploadLocationMedia,
  buildResourceName,
  parseResourceName,
} from "@/lib/google/api-client";

type MediaCategory = "COVER" | "PROFILE" | "LOGO" | "EXTERIOR" | "INTERIOR" | "PRODUCT" | "ADDITIONAL";

interface LocationMetadata {
  mapsUri?: string | null;
  placeId?: string | null;
  logoUrl?: string | null;
  coverUrl?: string | null;
}

/**
 * POST /api/google/locations/[id]/media
 * Upload media (logo, cover, etc.) to Google Business Profile
 *
 * CRITICAL FIX: Properly constructs Google resource name as "accounts/{accountId}/locations/{locationId}"
 */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const startTime = Date.now();

  try {
    const { id: locationId } = await params;
    const body = await request.json();
    const { category, base64Data, mediaFormat } = body as {
      category: MediaCategory;
      base64Data: string;
      mediaFormat: "PHOTO";
    };

    console.log(`\n📸 [Media Upload] Starting`, {
      timestamp: new Date().toISOString(),
      locationId,
      category,
      mediaFormat,
    });

    // 1. Verify user is authenticated
    const supabase = createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        { error: "Not authenticated" },
        { status: 401 }
      );
    }

    console.log(`📸 [Media Upload] User authenticated:`, {
      userId: user.id,
      email: user.email,
    });

    // 2. Get user's Google account
    const googleAccount = await db
      .select()
      .from(googleAccounts)
      .where(eq(googleAccounts.profileId, user.id))
      .limit(1);

    if (googleAccount.length === 0) {
      return NextResponse.json(
        { error: "No Google account connected" },
        { status: 403 }
      );
    }

    const account = googleAccount[0];

    console.log(`📸 [Media Upload] Google account found:`, {
      accountId: account.id,
      status: account.status,
    });

    // 3. Get the location with ownership verification
    const locationData = await db
      .select({
        id: locations.id,
        googleLocationId: locations.googleLocationId,
        locationName: locations.locationName,
        accountId: locations.accountId,
        metadata: locations.metadata,
      })
      .from(locations)
      .where(
        and(
          eq(locations.id, locationId),
          eq(locations.accountId, account.id) // ✅ Ownership check
        )
      )
      .limit(1);

    if (locationData.length === 0) {
      return NextResponse.json(
        { error: "Location not found or unauthorized" },
        { status: 404 }
      );
    }

    const loc = locationData[0];

    console.log(`📸 [Media Upload] Location found:`, {
      locationId: loc.id,
      locationName: loc.locationName,
      googleLocationId: loc.googleLocationId,
    });

    // 4. Get valid access token
    const accessToken = await getValidAccessToken(account);

    if (!accessToken) {
      // Mark account as expired
      await db
        .update(googleAccounts)
        .set({ status: "expired", updatedAt: new Date() })
        .where(eq(googleAccounts.id, account.id));

      return NextResponse.json(
        { error: "Google token expired. Please reconnect your account." },
        { status: 401 }
      );
    }

    // 5. ✅ CRITICAL FIX: Build the correct Google resource name
    // The googleLocationId might be stored in different formats:
    // - Full: "accounts/123/locations/456" ✅ CORRECT
    // - Partial: "locations/456" ❌ MISSING accounts prefix
    // - Legacy: Just the ID "456" ❌ MISSING both prefixes

    let googleResourceName = loc.googleLocationId;

    // Check if we need to reconstruct the resource name
    if (!googleResourceName.startsWith("accounts/")) {
      console.warn(`⚠️ [Media Upload] googleLocationId is incomplete: "${googleResourceName}"`);
      console.warn(`   Attempting to reconstruct using account information...`);

      // Parse what we have
      const parsed = parseResourceName(googleResourceName);

      if (!parsed.locationId) {
        return NextResponse.json(
          { error: "Invalid Google location ID format" },
          { status: 500 }
        );
      }

      // We need the Google account ID (not our internal database ID)
      // The account.id is our internal ID, but we need the actual Google account ID
      // This might be stored in the googleAccounts table

      // For now, if googleLocationId doesn't have accounts prefix, we can't proceed safely
      // The user needs to re-sync locations from Google to get the correct format
      console.error(`❌ [Media Upload] Cannot upload: Google resource name incomplete`);
      console.error(`   Expected: "accounts/{accountId}/locations/{locationId}"`);
      console.error(`   Found: "${googleResourceName}"`);
      console.error(`   Solution: Re-sync locations from Google to fix this issue`);

      return NextResponse.json(
        {
          error: "Location data is incomplete. Please re-sync your locations from Google.",
          details: {
            issue: "Missing Google account ID in location resource name",
            currentValue: googleResourceName,
            expectedFormat: "accounts/{accountId}/locations/{locationId}",
            solution: "Go to Locations page and click 'Sync Locations'",
          },
        },
        { status: 500 }
      );
    }

    console.log(`📸 [Media Upload] Using Google resource name: ${googleResourceName}`);

    // 6. Upload to Google using the API client helper
    const uploadResult = await uploadLocationMedia(
      googleResourceName,
      category,
      base64Data,
      accessToken
    );

    if (!uploadResult.success) {
      return NextResponse.json(
        { error: uploadResult.error || "Upload failed" },
        { status: 500 }
      );
    }

    // 7. Update local metadata with the new image URL
    const existingMetadata = (loc.metadata as LocationMetadata) || {};
    const updatedMetadata: LocationMetadata = {
      ...existingMetadata,
    };

    if (uploadResult.url) {
      if (category === "LOGO" || category === "PROFILE") {
        updatedMetadata.logoUrl = uploadResult.url;
      } else if (category === "COVER") {
        updatedMetadata.coverUrl = uploadResult.url;
      }
    }

    // Update database with new metadata
    await db
      .update(locations)
      .set({
        metadata: updatedMetadata,
        updatedAt: new Date(),
      })
      .where(eq(locations.id, locationId));

    const duration = Date.now() - startTime;
    console.log("✅ [Media Upload] Success", {
      userId: user.id,
      locationId,
      category,
      duration: `${duration}ms`,
      updatedField: category === "COVER" ? "coverUrl" : "logoUrl",
    });

    return NextResponse.json({
      success: true,
      url: uploadResult.url,
      category,
      message: "Image uploaded successfully! It may take 24-48 hours to appear publicly on Google.",
    });
  } catch (error) {
    const duration = Date.now() - startTime;
    console.error("❌ [Media Upload] Failed", {
      timestamp: new Date().toISOString(),
      duration: `${duration}ms`,
      error: error instanceof Error ? error.message : String(error),
      stack: error instanceof Error ? error.stack : undefined,
    });

    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : "Failed to upload media",
      },
      { status: 500 }
    );
  }
}
