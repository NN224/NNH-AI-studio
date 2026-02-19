/**
 * API Route: /api/notifications
 * GET - Get notifications for the current user
 * POST - Mark all as read (with body { action: "mark_all_read", locationId })
 */

import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getNotifications, markAllAsRead } from "@/lib/notifications";
import { logError } from "@/lib/logger";

export async function GET(
  request: NextRequest,
): Promise<NextResponse<Record<string, unknown>>> {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (user === null || user === undefined) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const searchParams = request.nextUrl.searchParams;
    const locationId = searchParams.get("locationId") ?? undefined;
    const unreadOnly = searchParams.get("unreadOnly") === "true";
    const limit = parseInt(searchParams.get("limit") ?? "50", 10);
    const offset = parseInt(searchParams.get("offset") ?? "0", 10);

    const { notifications, unreadCount } = await getNotifications(user.id, {
      unreadOnly,
      locationId,
      limit,
      offset,
    });

    return NextResponse.json({
      success: true,
      notifications: notifications.map((n) => ({
        id: n.id,
        title: n.title,
        body: n.body,
        priority: n.priority,
        category: n.category,
        actionUrl: n.actionUrl,
        isRead: n.isRead,
        readAt: n.readAt,
        createdAt: n.createdAt,
        locationId: n.locationId,
      })),
      unreadCount,
      total: notifications.length,
    });
  } catch (error) {
    logError("[API] GET /api/notifications error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 },
    );
  }
}

export async function POST(
  request: NextRequest,
): Promise<NextResponse<Record<string, unknown>>> {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (user === null || user === undefined) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const { action, locationId } = body;

    if (action === "mark_all_read") {
      await markAllAsRead(user.id, locationId);
      return NextResponse.json({
        success: true,
        message: "All notifications marked as read",
      });
    }

    return NextResponse.json({ error: "Invalid action" }, { status: 400 });
  } catch (error) {
    logError("[API] POST /api/notifications error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 },
    );
  }
}
