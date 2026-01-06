/**
 * API Route: /api/notifications/preferences
 * GET - Get notification preferences
 * PUT - Update notification preferences
 */

import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getOrCreatePreferences, updatePreferences } from "@/lib/notifications";

export async function GET(request: NextRequest) {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const searchParams = request.nextUrl.searchParams;
    const locationId = searchParams.get("locationId") || undefined;

    const prefs = await getOrCreatePreferences(user.id, locationId);

    return NextResponse.json({
      success: true,
      preferences: {
        id: prefs.id,
        channels: {
          inApp: prefs.inAppEnabled,
          email: prefs.emailEnabled,
        },
        priorities: {
          urgent: prefs.urgentEnabled,
          important: prefs.importantEnabled,
          opportunity: prefs.opportunityEnabled,
          info: prefs.infoEnabled,
        },
        quietHours: {
          enabled: prefs.quietHoursEnabled,
          start: prefs.quietHoursStart,
          end: prefs.quietHoursEnd,
        },
        dailyDigest: {
          enabled: prefs.dailyDigestEnabled,
          time: prefs.dailyDigestTime,
        },
        locationId: prefs.locationId,
      },
    });
  } catch (error) {
    console.error("[API] GET /api/notifications/preferences error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

export async function PUT(request: NextRequest) {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const {
      locationId,
      inAppEnabled,
      emailEnabled,
      urgentEnabled,
      importantEnabled,
      opportunityEnabled,
      infoEnabled,
      quietHoursEnabled,
      quietHoursStart,
      quietHoursEnd,
      dailyDigestEnabled,
      dailyDigestTime,
    } = body;

    const updates: Record<string, boolean | string | undefined> = {};
    if (inAppEnabled !== undefined) updates.inAppEnabled = inAppEnabled;
    if (emailEnabled !== undefined) updates.emailEnabled = emailEnabled;
    if (urgentEnabled !== undefined) updates.urgentEnabled = urgentEnabled;
    if (importantEnabled !== undefined) updates.importantEnabled = importantEnabled;
    if (opportunityEnabled !== undefined) updates.opportunityEnabled = opportunityEnabled;
    if (infoEnabled !== undefined) updates.infoEnabled = infoEnabled;
    if (quietHoursEnabled !== undefined) updates.quietHoursEnabled = quietHoursEnabled;
    if (quietHoursStart !== undefined) updates.quietHoursStart = quietHoursStart;
    if (quietHoursEnd !== undefined) updates.quietHoursEnd = quietHoursEnd;
    if (dailyDigestEnabled !== undefined) updates.dailyDigestEnabled = dailyDigestEnabled;
    if (dailyDigestTime !== undefined) updates.dailyDigestTime = dailyDigestTime;

    const updated = await updatePreferences(user.id, updates, locationId);

    return NextResponse.json({
      success: true,
      preferences: {
        id: updated.id,
        channels: {
          inApp: updated.inAppEnabled,
          email: updated.emailEnabled,
        },
        priorities: {
          urgent: updated.urgentEnabled,
          important: updated.importantEnabled,
          opportunity: updated.opportunityEnabled,
          info: updated.infoEnabled,
        },
        quietHours: {
          enabled: updated.quietHoursEnabled,
          start: updated.quietHoursStart,
          end: updated.quietHoursEnd,
        },
        dailyDigest: {
          enabled: updated.dailyDigestEnabled,
          time: updated.dailyDigestTime,
        },
      },
      message: "Preferences updated successfully",
    });
  } catch (error) {
    console.error("[API] PUT /api/notifications/preferences error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
