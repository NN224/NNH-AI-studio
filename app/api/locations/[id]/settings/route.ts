import { NextRequest, NextResponse } from "next/server";
import { eq, and } from "drizzle-orm";
import { db } from "@/lib/db";
import { googleAccounts, locations, type LocationSettings } from "@/lib/db/schema";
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

    // Fetch location settings
    const location = await db
      .select({ settings: locations.settings })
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

    return NextResponse.json(location[0].settings || getDefaultSettings());
  } catch (error) {
    console.error("Error fetching settings:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: locationId } = await params;
    const body = await request.json();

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

    // Get current settings
    const location = await db
      .select({ settings: locations.settings })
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

    // Merge with existing settings
    const currentSettings = location[0].settings || getDefaultSettings();
    const updatedSettings: LocationSettings = {
      ...currentSettings,
      autoReply: {
        ...currentSettings.autoReply,
        ...body.autoReply,
        rules: {
          ...currentSettings.autoReply?.rules,
          ...body.autoReply?.rules,
        },
      },
    };

    // Update settings
    await db
      .update(locations)
      .set({
        settings: updatedSettings,
        updatedAt: new Date(),
      })
      .where(eq(locations.id, locationId));

    return NextResponse.json(updatedSettings);
  } catch (error) {
    console.error("Error updating settings:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

function getDefaultSettings(): LocationSettings {
  return {
    autoReply: {
      enabled: false,
      rules: {
        fiveStar: { action: "auto", tone: "friendly", delay: "immediate" },
        fourStar: { action: "auto", tone: "professional", delay: "1h" },
        threeStar: { action: "manual", notify: true },
        negative: { action: "manual", notifyEmail: true, notify: true },
      },
    },
  };
}
