import { NextRequest, NextResponse } from "next/server";
import { eq, and } from "drizzle-orm";
import { db } from "@/lib/db";
import { googleAccounts, locations } from "@/lib/db/schema";
import { createClient } from "@/lib/supabase/server";
import { isValidUUID } from "@/lib/utils/validation";
import { logError } from "@/lib/logger";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
): Promise<NextResponse> {
  try {
    const { id: locationId } = await params;

    if (!isValidUUID(locationId)) {
      return NextResponse.json(
        { error: "Invalid location ID", code: "INVALID_PARAM" },
        { status: 400 },
      );
    }

    // Verify user is authenticated
    const supabase = await createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
    }

    // Get user's Google account
    const googleAccount = await db
      .select({ id: googleAccounts.id })
      .from(googleAccounts)
      .where(eq(googleAccounts.profileId, user.id))
      .limit(1);

    if (googleAccount.length === 0) {
      return NextResponse.json(
        { error: "No Google account connected" },
        { status: 403 },
      );
    }

    // Fetch the location with ownership check
    const location = await db
      .select({
        id: locations.id,
        locationName: locations.locationName,
        primaryCategory: locations.primaryCategory,
        primaryCategoryId: locations.primaryCategoryId,
        additionalCategories: locations.additionalCategories,
        serviceArea: locations.serviceArea,
        address: locations.address,
        phone: locations.phone,
        websiteUrl: locations.websiteUrl,
        regularHours: locations.regularHours,
        specialHours: locations.specialHours,
        description: locations.description,
        socialProfiles: locations.socialProfiles,
        metadata: locations.metadata,
        averageRating: locations.averageRating,
        totalReviewCount: locations.totalReviewCount,
        settings: locations.settings,
        lastSyncAt: locations.lastSyncAt,
        accountId: locations.accountId,
        latitude: locations.latitude,
        longitude: locations.longitude,
      })
      .from(locations)
      .where(
        and(
          eq(locations.id, locationId),
          eq(locations.accountId, googleAccount[0].id),
        ),
      )
      .limit(1);

    if (location.length === 0) {
      return NextResponse.json(
        { error: "Location not found" },
        { status: 404 },
      );
    }

    return NextResponse.json(location[0]);
  } catch (error) {
    logError("Error fetching location:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 },
    );
  }
}

// DELETE method has been moved to app/actions/locations.ts as deleteLocationAction
// Use deleteLocationAction instead of this API route
