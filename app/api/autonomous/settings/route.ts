/**
 * API Routes: /api/autonomous/settings
 * GET - Get autonomous settings for a location
 * PUT - Update autonomous settings for a location
 */

import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { db } from "@/lib/db";
import { locations, googleAccounts } from "@/lib/db/schema";
import { eq, and } from "drizzle-orm";
import {
  DEFAULT_AUTONOMOUS_SETTINGS,
  type AutonomousSettings,
} from "@/lib/ai/autonomous";
import { logError } from '@/lib/logger/newrelic';

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const searchParams = request.nextUrl.searchParams;
    const locationId = searchParams.get("locationId");

    if (!locationId) {
      return NextResponse.json(
        { error: "locationId is required" },
        { status: 400 },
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
          eq(googleAccounts.profileId, user.id),
        ),
      )
      .limit(1);

    if (!result) {
      return NextResponse.json(
        { error: "Location not found or access denied" },
        { status: 404 },
      );
    }

    const { location } = result;
    const settings =
      (location.autonomousSettings as AutonomousSettings) ||
      DEFAULT_AUTONOMOUS_SETTINGS;

    return NextResponse.json({
      success: true,
      enabled: location.autonomousEnabled,
      settings,
    });
  } catch (error) {
    logError("[API] GET /api/autonomous/settings error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 },
    );
  }
}

export async function PUT(request: NextRequest) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const { locationId, enabled, settings } = body;

    if (!locationId) {
      return NextResponse.json(
        { error: "locationId is required" },
        { status: 400 },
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
          eq(googleAccounts.profileId, user.id),
        ),
      )
      .limit(1);

    if (!result) {
      return NextResponse.json(
        { error: "Location not found or access denied" },
        { status: 404 },
      );
    }

    const { location } = result;
    const currentSettings =
      (location.autonomousSettings as AutonomousSettings) ||
      DEFAULT_AUTONOMOUS_SETTINGS;
    const newSettings = settings
      ? { ...currentSettings, ...settings }
      : currentSettings;

    // Update location
    await db
      .update(locations)
      .set({
        autonomousEnabled:
          enabled !== undefined ? enabled : location.autonomousEnabled,
        autonomousSettings: newSettings,
        updatedAt: new Date(),
      })
      .where(eq(locations.id, locationId));

    const isEnabled =
      enabled !== undefined ? enabled : location.autonomousEnabled;

    return NextResponse.json({
      success: true,
      enabled: isEnabled,
      settings: newSettings,
      message: isEnabled
        ? "Autonomous agent is active"
        : "Autonomous agent is disabled",
    });
  } catch (error) {
    logError("[API] PUT /api/autonomous/settings error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 },
    );
  }
}
