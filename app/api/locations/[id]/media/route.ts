import { NextRequest, NextResponse } from "next/server";
import { eq, and, desc, count } from "drizzle-orm";
import { db } from "@/lib/db";
import { googleAccounts, locations, media } from "@/lib/db/schema";
import { createClient } from "@/lib/supabase/server";
import { isValidUUID } from "@/lib/utils/validation";
import { logError } from "@/lib/logger";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
): Promise<NextResponse<Record<string, unknown>>> {
  try {
    const { id: locationId } = await params;
    // Validate locationId is a valid UUID
    if (isValidUUID(locationId) !== true) {
      return NextResponse.json(
        { error: "Invalid location ID format", code: "INVALID_UUID" },
        { status: 400 },
      );
    }
    const { searchParams } = new URL(request.url);

    // Pagination params
    const page = parseInt(searchParams.get("page") ?? "1", 10);
    const pageSize = parseInt(searchParams.get("pageSize") ?? "20", 10);
    const offset = (page - 1) * pageSize;

    // Filter params
    const category = searchParams.get("category"); // "COVER" | "LOGO" | "EXTERIOR" | "INTERIOR" | "PRODUCT" | "ADDITIONAL" etc.

    // Verify user is authenticated
    const supabase = await createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError !== null || user === null || user === undefined) {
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
        { error: "No Google account connected", code: "NO_GOOGLE_ACCOUNT" },
        { status: 403 },
      );
    }

    // Verify location ownership
    const location = await db
      .select({
        id: locations.id,
        logoUrl: locations.logoUrl,
        coverUrl: locations.coverUrl,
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
        { error: "Location not found", code: "LOCATION_NOT_FOUND" },
        { status: 404 },
      );
    }

    // Build query conditions
    const conditions = [eq(media.locationId, locationId)];

    // Add category filter
    if ((category ?? "").trim() !== "" && category !== "all") {
      conditions.push(eq(media.category, category as string));
    }

    // Get total count
    const [{ totalCount }] = await db
      .select({ totalCount: count() })
      .from(media)
      .where(eq(media.locationId, locationId));

    // Get filtered count
    const [{ filteredCount }] = await db
      .select({ filteredCount: count() })
      .from(media)
      .where(and(...conditions));

    // Fetch paginated media
    const mediaItems = await db
      .select({
        id: media.id,
        googleMediaId: media.googleMediaId,
        googleUrl: media.googleUrl,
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

    // Get unique categories for filtering
    const categoriesResult = await db
      .selectDistinct({ category: media.category })
      .from(media)
      .where(eq(media.locationId, locationId));

    const categories = categoriesResult
      .map((c) => c.category)
      .filter(Boolean) as string[];

    return NextResponse.json({
      mediaItems,
      totalCount: Number(totalCount),
      filteredCount: Number(filteredCount),
      categories,
      logoUrl: location[0].logoUrl,
      coverUrl: location[0].coverUrl,
      // Pagination info
      page,
      pageSize,
      hasMore: offset + mediaItems.length < Number(filteredCount),
    });
  } catch (error) {
    logError("Error fetching media:", error);
    return NextResponse.json(
      { error: "Internal server error", code: "INTERNAL_SERVER_ERROR" },
      { status: 500 },
    );
  }
}
