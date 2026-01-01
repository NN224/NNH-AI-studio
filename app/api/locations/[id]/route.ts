import { NextRequest, NextResponse } from "next/server";
import { eq, and } from "drizzle-orm";
import { db } from "@/lib/db";
import { googleAccounts, locations } from "@/lib/db/schema";
import { createClient } from "@/lib/supabase/server";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: locationId } = await params;

    // Verify user is authenticated
    const supabase = createClient();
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
      return NextResponse.json({ error: "No Google account connected" }, { status: 403 });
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
          eq(locations.accountId, googleAccount[0].id)
        )
      )
      .limit(1);

    if (location.length === 0) {
      return NextResponse.json({ error: "Location not found" }, { status: 404 });
    }

    return NextResponse.json(location[0]);
  } catch (error) {
    console.error("Error fetching location:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: locationId } = await params;

    // Verify user is authenticated
    const supabase = createClient();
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
      return NextResponse.json({ error: "No Google account connected" }, { status: 403 });
    }

    // Verify location ownership before deleting
    const location = await db
      .select({ id: locations.id })
      .from(locations)
      .where(
        and(
          eq(locations.id, locationId),
          eq(locations.accountId, googleAccount[0].id)
        )
      )
      .limit(1);

    if (location.length === 0) {
      return NextResponse.json({ error: "Location not found" }, { status: 404 });
    }

    // Delete the location
    await db
      .delete(locations)
      .where(eq(locations.id, locationId));

    return NextResponse.json({ success: true, message: "Location removed" });
  } catch (error) {
    console.error("Error deleting location:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
