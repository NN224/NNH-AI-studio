// POST /api/locations/[id]/posts/sync - Trigger posts sync from Google
import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { locations } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { inngest } from "@/lib/inngest/client";
import { createClient } from "@/lib/supabase/server";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id: locationId } = await params;

    // Verify location exists and user has access
    const location = await db.query.locations.findFirst({
      where: eq(locations.id, locationId),
      with: {
        account: true,
      },
    });

    if (!location) {
      return NextResponse.json({ error: "Location not found" }, { status: 404 });
    }

    if (!location.googleLocationId) {
      return NextResponse.json(
        { error: "Location is not synced with Google" },
        { status: 400 }
      );
    }

    // Trigger the sync event
    await inngest.send({
      name: "resource/posts.sync",
      data: {
        locationId,
      },
    });

    return NextResponse.json({
      success: true,
      message: "Sync started. Posts will be imported shortly.",
    });
  } catch (error) {
    console.error("Error triggering posts sync:", error);
    return NextResponse.json(
      { error: "Failed to start sync" },
      { status: 500 }
    );
  }
}
