/**
 * API Route: PATCH /api/notifications/[id]/read
 * Mark a specific notification as read
 */

import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { markAsRead } from "@/lib/notifications";
import { db } from "@/lib/db";
import { notifications } from "@/lib/db/schema";
import { eq, and } from "drizzle-orm";
import { logError } from "@/lib/logger";

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
): Promise<NextResponse> {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (user === null || user === undefined) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;

    // Verify user owns this notification
    const [notification] = await db
      .select()
      .from(notifications)
      .where(
        and(eq(notifications.id, id), eq(notifications.profileId, user.id)),
      )
      .limit(1);

    if (notification === undefined || notification === null) {
      return NextResponse.json(
        { error: "Notification not found" },
        { status: 404 },
      );
    }

    await markAsRead(id);

    return NextResponse.json({
      success: true,
      message: "Notification marked as read",
    });
  } catch (error) {
    logError("[API] PATCH /api/notifications/[id]/read error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 },
    );
  }
}
