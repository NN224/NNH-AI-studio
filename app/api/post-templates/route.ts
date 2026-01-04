// app/api/post-templates/route.ts
import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { db } from "@/lib/db";
import { postTemplates } from "@/lib/db/schema";
import { eq, and, or, isNull, desc } from "drizzle-orm";

/**
 * GET /api/post-templates
 * Fetch all templates for the current user
 * Query params:
 *   - locationId: Optional, filter by location
 */
export async function GET(request: NextRequest) {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const locationId = searchParams.get("locationId");

    // Fetch templates belonging to user (global or location-specific)
    const whereConditions = locationId
      ? and(
          eq(postTemplates.profileId, user.id),
          or(
            eq(postTemplates.locationId, locationId),
            isNull(postTemplates.locationId)
          )
        )
      : eq(postTemplates.profileId, user.id);

    const templates = await db
      .select()
      .from(postTemplates)
      .where(whereConditions)
      .orderBy(desc(postTemplates.usageCount), desc(postTemplates.createdAt));

    return NextResponse.json({ templates });
  } catch (error) {
    console.error("Error fetching templates:", error);
    return NextResponse.json(
      { error: "Failed to fetch templates" },
      { status: 500 }
    );
  }
}

/**
 * POST /api/post-templates
 * Create a new template
 */
export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const {
      name,
      description,
      icon = "📝",
      locationId,
      topicType,
      summary,
      ctaType,
      ctaUrl,
      eventTitle,
      eventDuration,
      offerCouponCode,
      offerTerms,
      offerRedeemUrl,
      aiTone,
    } = body;

    if (!name || !topicType) {
      return NextResponse.json(
        { error: "Name and topic type are required" },
        { status: 400 }
      );
    }

    const [template] = await db
      .insert(postTemplates)
      .values({
        profileId: user.id,
        locationId: locationId || null,
        name,
        description,
        icon,
        topicType,
        summary,
        ctaType,
        ctaUrl,
        eventTitle,
        eventDuration,
        offerCouponCode,
        offerTerms,
        offerRedeemUrl,
        aiTone,
      })
      .returning();

    return NextResponse.json({ template }, { status: 201 });
  } catch (error) {
    console.error("Error creating template:", error);
    return NextResponse.json(
      { error: "Failed to create template" },
      { status: 500 }
    );
  }
}
