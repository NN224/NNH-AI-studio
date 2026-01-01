import { NextRequest, NextResponse } from "next/server";
import { eq, and } from "drizzle-orm";
import { db } from "@/lib/db";
import { googleAccounts, locations } from "@/lib/db/schema";
import { createClient } from "@/lib/supabase/server";
import {
  getValidAccessToken,
  uploadLocationMedia,
  fetchLocationMedia,
  parseResourceName,
} from "@/lib/google/api-client";

type MediaCategory =
  | "COVER"
  | "PROFILE"
  | "LOGO"
  | "EXTERIOR"
  | "INTERIOR"
  | "PRODUCT"
  | "ADDITIONAL";

interface LocationMetadata {
  mapsUri?: string | null;
  placeId?: string | null;
  logoUrl?: string | null;
  coverUrl?: string | null;
}

// ==================== GET: Fetch Gallery from Google ====================

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: locationId } = await params;

    // 1. Verify user is authenticated
    const supabase = createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // 2. Fetch location with account relation
    const location = await db.query.locations.findFirst({
      where: eq(locations.id, locationId),
      with: {
        account: true,
      },
    });

    if (!location || !location.account) {
      return NextResponse.json(
        { error: "Location or Account not found" },
        { status: 404 }
      );
    }

    // 3. Verify ownership
    if (location.account.profileId !== user.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
    }

    // 4. Get valid access token
    const accessToken = await getValidAccessToken(location.account);
    if (!accessToken) {
      return NextResponse.json(
        { error: "Google Account needs reconnection" },
        { status: 401 }
      );
    }

    // 5. Build full resource name for Google API
    // Format: accounts/{accountId}/locations/{locationId}
    let fullResourceName = location.googleLocationId;

    if (!fullResourceName.startsWith("accounts/")) {
      // Extract just the location ID number
      const locationIdMatch = fullResourceName.match(/locations\/(\d+)/);
      if (locationIdMatch && location.account.googleAccountId) {
        fullResourceName = `accounts/${location.account.googleAccountId}/locations/${locationIdMatch[1]}`;
      }
    }

    // 6. Fetch media from Google API
    const mediaData = await fetchLocationMedia(
      fullResourceName,
      accessToken
    );

    // 6. Return data to frontend
    return NextResponse.json(mediaData);
  } catch (error) {
    console.error(
      "[Media GET] Failed:",
      error instanceof Error ? error.message : String(error)
    );
    return NextResponse.json({ error: "Internal Error" }, { status: 500 });
  }
}

// ==================== POST: Upload Media to Google ====================

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: locationId } = await params;
    const body = await request.json();
    const { category, base64Data } = body as {
      category: MediaCategory;
      base64Data: string;
    };

    // 1. Verify user is authenticated
    const supabase = createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
    }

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
          eq(locations.accountId, account.id) // Ownership check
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

    // 4. Get valid access token
    const accessToken = await getValidAccessToken(account);

    if (!accessToken) {
      await db
        .update(googleAccounts)
        .set({ status: "expired", updatedAt: new Date() })
        .where(eq(googleAccounts.id, account.id));

      return NextResponse.json(
        { error: "Google token expired. Please reconnect your account." },
        { status: 401 }
      );
    }

    // 5. Validate Google resource name format
    const googleResourceName = loc.googleLocationId;

    if (!googleResourceName.startsWith("accounts/")) {
      console.warn(
        `[Media Upload] googleLocationId is incomplete: "${googleResourceName}"`
      );

      const parsed = parseResourceName(googleResourceName);

      if (!parsed.locationId) {
        return NextResponse.json(
          { error: "Invalid Google location ID format" },
          { status: 500 }
        );
      }

      console.error("[Media Upload] Cannot upload: Google resource name incomplete");

      return NextResponse.json(
        {
          error:
            "Location data is incomplete. Please re-sync your locations from Google.",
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

    // 6. Upload to Google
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

    // 7. Update local metadata
    const existingMetadata = (loc.metadata as LocationMetadata) || {};
    const updatedMetadata: LocationMetadata = { ...existingMetadata };

    if (uploadResult.url) {
      if (category === "LOGO" || category === "PROFILE") {
        updatedMetadata.logoUrl = uploadResult.url;
      } else if (category === "COVER") {
        updatedMetadata.coverUrl = uploadResult.url;
      }
    }

    await db
      .update(locations)
      .set({
        metadata: updatedMetadata,
        updatedAt: new Date(),
      })
      .where(eq(locations.id, locationId));

    return NextResponse.json({
      success: true,
      url: uploadResult.url,
      category,
      message:
        "Image uploaded successfully! It may take 24-48 hours to appear publicly on Google.",
    });
  } catch (error) {
    console.error(
      "[Media Upload] Failed:",
      error instanceof Error ? error.message : String(error)
    );

    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : "Failed to upload media",
      },
      { status: 500 }
    );
  }
}
