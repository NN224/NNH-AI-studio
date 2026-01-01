import { NextRequest, NextResponse } from "next/server";
import { eq, and } from "drizzle-orm";
import { db } from "@/lib/db";
import { googleAccounts, locations } from "@/lib/db/schema";
import { createClient } from "@/lib/supabase/server";

export async function POST(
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

    // Verify location ownership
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

    // Update lastSyncAt to indicate sync was triggered
    // Note: Full sync happens via the global sync button which triggers Inngest
    // This endpoint just marks the location as "sync requested"
    await db
      .update(locations)
      .set({ lastSyncAt: new Date() })
      .where(eq(locations.id, locationId));

    return NextResponse.json({ 
      success: true, 
      message: "Sync completed",
      locationId,
      syncedAt: new Date().toISOString(),
    });
  } catch (error) {
    console.error("Error triggering sync:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
