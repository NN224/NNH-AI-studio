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

    // Update Brand DNA
    const updated = await db
      .update(businessDna)
      .set({
        voiceTone: body.voiceTone,
        languageStyle: body.languageStyle,
        useEmojis: body.useEmojis,
        businessType: body.businessType,
        keyServices: body.keyServices,
        contactPhone: body.contactPhone,
        contactEmail: body.contactEmail,
        refundPolicy: body.refundPolicy,
        bookingPolicy: body.bookingPolicy,
        neverMention: body.neverMention,
        allowDiscountOffers: body.allowDiscountOffers,
        knowledgeBase: body.knowledgeBase,
        updatedAt: new Date(),
      })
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
