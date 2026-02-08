/**
 * API Route: POST /api/autonomous/trigger
 * Manually trigger an autonomous check for a location
 */

import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { db } from "@/lib/db";
import { locations, googleAccounts } from "@/lib/db/schema";
import { eq, and } from "drizzle-orm";
import { inngest } from "@/lib/inngest/client";
import { logError } from '@/lib/logger/newrelic';

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const { locationId } = body;

    if (!locationId) {
      return NextResponse.json(
        { error: "locationId is required" },
        { status: 400 }
      );
    }

    // Verify user has access to this location
    const [result] = await db
      .select({
        location: locations,
      })
      .from(locations)
      .innerJoin(googleAccounts, eq(locations.accountId, googleAccounts.id))
      .where(
        and(
          eq(locations.id, locationId),
          eq(googleAccounts.profileId, user.id)
        )
      )
      .limit(1);

    if (!result) {
      return NextResponse.json(
        { error: "Location not found or access denied" },
        { status: 404 }
      );
    }

    const { location } = result;

    if (!location.autonomousEnabled) {
      return NextResponse.json(
        {
          error: "Autonomous mode is not enabled for this location",
          hint: "Enable autonomous mode first using the toggle_autonomous_mode tool or settings",
        },
        { status: 400 }
      );
    }

    // Trigger the autonomous check
    await inngest.send({
      name: "app/autonomous.trigger",
      data: {
        locationId,
        userId: user.id,
      },
    });

    return NextResponse.json({
      success: true,
      message: "Autonomous check triggered successfully",
      locationId,
      locationName: location.locationName,
    });
  } catch (error) {
    logError("[API] POST /api/autonomous/trigger error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
