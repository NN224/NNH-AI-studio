import { NextRequest, NextResponse } from "next/server";
import { eq, and } from "drizzle-orm";
import { db } from "@/lib/db";
import { googleAccounts, locations, businessDna } from "@/lib/db/schema";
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

    // Verify location ownership
    const location = await db
      .select({ id: locations.id })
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

    // Fetch Brand DNA for this location
    const dna = await db
      .select()
      .from(businessDna)
      .where(eq(businessDna.locationId, locationId))
      .limit(1);

    if (dna.length === 0) {
      return NextResponse.json({ error: "Brand DNA not found" }, { status: 404 });
    }

    return NextResponse.json(dna[0]);
  } catch (error) {
    console.error("Error fetching brand DNA:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function POST(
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

    // Verify location ownership
    const location = await db
      .select({ id: locations.id })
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

    // Check if DNA already exists
    const existingDna = await db
      .select({ id: businessDna.id })
      .from(businessDna)
      .where(eq(businessDna.locationId, locationId))
      .limit(1);

    if (existingDna.length > 0) {
      return NextResponse.json({ error: "Brand DNA already exists. Use PUT to update." }, { status: 409 });
    }

    // Create new Brand DNA
    const created = await db
      .insert(businessDna)
      .values({
        locationId,
        voiceTone: body.voiceTone || "friendly",
        languageStyle: body.languageStyle || "modern",
        useEmojis: body.useEmojis ?? true,
        signature: body.signature,
        businessType: body.businessType,
        keyServices: body.keyServices || [],
        contactPhone: body.contactPhone,
        contactEmail: body.contactEmail,
        refundPolicy: body.refundPolicy,
        bookingPolicy: body.bookingPolicy,
        neverMention: body.neverMention || [],
        allowDiscountOffers: body.allowDiscountOffers ?? false,
        knowledgeBase: body.knowledgeBase,
      })
      .returning();

    return NextResponse.json(created[0], { status: 201 });
  } catch (error) {
    console.error("Error creating brand DNA:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function PUT(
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

    // Verify location ownership
    const location = await db
      .select({ id: locations.id })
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

    // Build update object with only provided fields
    const updateData: Record<string, unknown> = {
      updatedAt: new Date(),
    };

    // Only update fields that are explicitly provided
    if (body.voiceTone !== undefined) updateData.voiceTone = body.voiceTone;
    if (body.languageStyle !== undefined) updateData.languageStyle = body.languageStyle;
    if (body.useEmojis !== undefined) updateData.useEmojis = body.useEmojis;
    if (body.signature !== undefined) updateData.signature = body.signature;
    if (body.businessType !== undefined) updateData.businessType = body.businessType;
    if (body.keyServices !== undefined) updateData.keyServices = body.keyServices;
    if (body.contactPhone !== undefined) updateData.contactPhone = body.contactPhone;
    if (body.contactEmail !== undefined) updateData.contactEmail = body.contactEmail;
    if (body.refundPolicy !== undefined) updateData.refundPolicy = body.refundPolicy;
    if (body.bookingPolicy !== undefined) updateData.bookingPolicy = body.bookingPolicy;
    if (body.neverMention !== undefined) updateData.neverMention = body.neverMention;
    if (body.allowDiscountOffers !== undefined) updateData.allowDiscountOffers = body.allowDiscountOffers;
    if (body.knowledgeBase !== undefined) updateData.knowledgeBase = body.knowledgeBase;

    // Update Brand DNA
    const updated = await db
      .update(businessDna)
      .set(updateData)
      .where(eq(businessDna.locationId, locationId))
      .returning();

    if (updated.length === 0) {
      return NextResponse.json({ error: "Brand DNA not found" }, { status: 404 });
    }

    return NextResponse.json(updated[0]);
  } catch (error) {
    console.error("Error updating brand DNA:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
