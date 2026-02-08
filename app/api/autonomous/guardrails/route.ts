/**
 * API Routes: /api/autonomous/guardrails
 * GET - Get guardrails for a location
 * PUT - Update guardrails for a location
 */

import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { db } from "@/lib/db";
import { agentGuardrails, locations, googleAccounts } from "@/lib/db/schema";
import { eq, and } from "drizzle-orm";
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

    // Get guardrails
    const guardrails = await db
      .select()
      .from(agentGuardrails)
      .where(eq(agentGuardrails.locationId, locationId));

    return NextResponse.json({
      success: true,
      guardrails: guardrails.map((g) => ({
        id: g.id,
        actionType: g.actionType,
        ruleType: g.ruleType,
        conditions: g.conditions,
        isActive: g.isActive,
      })),
    });
  } catch (error) {
    logError("[API] GET /api/autonomous/guardrails error:", error);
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
    const { locationId, actionType, ruleType, conditions } = body;

    if (!locationId || !actionType || !ruleType) {
      return NextResponse.json(
        { error: "locationId, actionType, and ruleType are required" },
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

    // Check for existing guardrail
    const [existing] = await db
      .select()
      .from(agentGuardrails)
      .where(
        and(
          eq(agentGuardrails.locationId, locationId),
          eq(agentGuardrails.actionType, actionType),
        ),
      )
      .limit(1);

    let guardrail;
    if (existing) {
      // Update existing
      [guardrail] = await db
        .update(agentGuardrails)
        .set({
          ruleType,
          conditions: conditions || {},
          updatedAt: new Date(),
        })
        .where(eq(agentGuardrails.id, existing.id))
        .returning();
    } else {
      // Create new
      [guardrail] = await db
        .insert(agentGuardrails)
        .values({
          locationId,
          actionType,
          ruleType,
          conditions: conditions || {},
          isActive: true,
        })
        .returning();
    }

    return NextResponse.json({
      success: true,
      guardrail: {
        id: guardrail.id,
        actionType: guardrail.actionType,
        ruleType: guardrail.ruleType,
        conditions: guardrail.conditions,
      },
      message: `Guardrail ${existing ? "updated" : "created"} successfully`,
    });
  } catch (error) {
    logError("[API] PUT /api/autonomous/guardrails error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 },
    );
  }
}
