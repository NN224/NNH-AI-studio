/**
 * API Route: POST /api/autonomous/actions/[id]/reject
 * Reject a pending agent action
 */

import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { db } from "@/lib/db";
import { agentActions, locations, googleAccounts } from "@/lib/db/schema";
import { eq, and } from "drizzle-orm";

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

    const { id: actionId } = await params;
    const body = await request.json().catch(() => ({}));
    const { reason: _reason } = body;

    // Get the action
    const [action] = await db
      .select()
      .from(agentActions)
      .where(eq(agentActions.id, actionId))
      .limit(1);

    if (!action) {
      return NextResponse.json({ error: "Action not found" }, { status: 404 });
    }

    // Verify user has access to this location
    const [location] = await db
      .select()
      .from(locations)
      .innerJoin(googleAccounts, eq(locations.accountId, googleAccounts.id))
      .where(
        and(
          eq(locations.id, action.locationId),
          eq(googleAccounts.profileId, user.id)
        )
      )
      .limit(1);

    if (!location) {
      return NextResponse.json(
        { error: "Access denied" },
        { status: 403 }
      );
    }

    if (action.status !== "pending_approval") {
      return NextResponse.json(
        { error: `Action is already ${action.status}` },
        { status: 400 }
      );
    }

    // Reject the action
    const [updated] = await db
      .update(agentActions)
      .set({
        status: "rejected" as const,
        userDecision: "reject" as const,
        updatedAt: new Date(),
      })
      .where(eq(agentActions.id, actionId))
      .returning();

    return NextResponse.json({
      success: true,
      action: {
        id: updated.id,
        type: updated.actionType,
        status: updated.status,
      },
      message: "Action rejected",
    });
  } catch (error) {
    console.error("[API] POST /api/autonomous/actions/[id]/reject error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
