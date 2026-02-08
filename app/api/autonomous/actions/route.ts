/**
 * API Route: GET /api/autonomous/actions
 * Get pending agent actions for a location
 */

import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { db } from "@/lib/db";
import { agentActions, locations, googleAccounts } from "@/lib/db/schema";
import { eq, and, desc } from "drizzle-orm";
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
    const status = searchParams.get("status") || "pending_approval";

    if (!locationId) {
      return NextResponse.json(
        { error: "locationId is required" },
        { status: 400 },
      );
    }

    // Verify user has access to this location
    const [location] = await db
      .select()
      .from(locations)
      .innerJoin(googleAccounts, eq(locations.accountId, googleAccounts.id))
      .where(
        and(
          eq(locations.id, locationId),
          eq(googleAccounts.profileId, user.id),
        ),
      )
      .limit(1);

    if (!location) {
      return NextResponse.json(
        { error: "Location not found or access denied" },
        { status: 404 },
      );
    }

    // Get actions
    const actions = await db
      .select()
      .from(agentActions)
      .where(
        and(
          eq(agentActions.locationId, locationId),
          eq(
            agentActions.status,
            status as
              | "pending_approval"
              | "approved"
              | "rejected"
              | "executed"
              | "failed",
          ),
        ),
      )
      .orderBy(desc(agentActions.createdAt))
      .limit(50);

    return NextResponse.json({
      success: true,
      actions: actions.map((action) => ({
        id: action.id,
        type: action.actionType,
        data: action.actionData,
        reasoning: action.reasoning,
        confidence: action.confidenceScore,
        status: action.status,
        requiresApproval: action.requiresApproval,
        createdAt: action.createdAt,
        executedAt: action.executedAt,
      })),
      total: actions.length,
    });
  } catch (error) {
    logError("[API] GET /api/autonomous/actions error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 },
    );
  }
}
