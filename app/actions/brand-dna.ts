// app/actions/brand-dna.ts
"use server";

import { z } from "zod";
import { eq } from "drizzle-orm";
import { businessDna } from "@/lib/db/schema";
import { createSafeAction } from "@/lib/safe-action";
import { recordDnaVersion, type DnaChanges } from "./dna-versions";

// ============================================================================
// Zod Schemas
// ============================================================================

// Must match DB enums exactly
const voiceToneEnum = z.enum([
  "formal",
  "casual",
  "friendly",
  "witty",
  "empathetic",
]);
const languageStyleEnum = z.enum(["modern", "traditional", "direct"]);

const createBrandDnaSchema = z.object({
  locationId: z.string().uuid("Invalid location ID"),
  voiceTone: voiceToneEnum.default("friendly"),
  languageStyle: languageStyleEnum.default("modern"),
  useEmojis: z.boolean().default(true),
  signature: z.string().optional(),
  businessType: z.string().min(1, "Business type is required"),
  keyServices: z.array(z.string()).default([]),
  contactPhone: z.string().optional(),
  contactEmail: z.string().email().optional().or(z.literal("")),
  refundPolicy: z.string().optional(),
  bookingPolicy: z.string().optional(),
  neverMention: z.array(z.string()).default([]),
  allowDiscountOffers: z.boolean().default(false),
  knowledgeBase: z.string().optional(),
});

const updateBrandDnaSchema = z.object({
  locationId: z.string().uuid("Invalid location ID"),
  voiceTone: voiceToneEnum.optional(),
  languageStyle: languageStyleEnum.optional(),
  useEmojis: z.boolean().optional(),
  signature: z.string().optional(),
  businessType: z.string().optional(),
  keyServices: z.array(z.string()).optional(),
  contactPhone: z.string().optional(),
  contactEmail: z.string().email().optional().or(z.literal("")),
  refundPolicy: z.string().optional(),
  bookingPolicy: z.string().optional(),
  neverMention: z.array(z.string()).optional(),
  allowDiscountOffers: z.boolean().optional(),
  knowledgeBase: z.string().optional(),
});

// ============================================================================
// Safe Actions (Mutations Only)
// ============================================================================
// NOTE: All read operations (getBrandDnaAction) have been moved to DAL (app/data/settings.ts)
// Use getLocationSettings() from DAL in Server Components instead
//
// Remaining mutations:
// - createBrandDnaAction: Create new Brand DNA for a location
// - updateBrandDnaAction: Update existing Brand DNA (partial updates)
// - saveBrandDnaAction: Upsert Brand DNA (create or update with version history)
// ============================================================================

/**
 * Create Brand DNA for a location
 */
export const createBrandDnaAction = createSafeAction(
  createBrandDnaSchema,
  async (input, ctx) => {
    const { db, helpers } = ctx;

    // Verify location ownership
    const isOwner = await helpers.verifyLocationOwnership(input.locationId);
    if ((isOwner ?? false) !== true) {
      throw new Error(
        "Location not found or you don't have permission to access it",
      );
    }

    // Check if DNA already exists
    const [existingDna] = await db
      .select({ id: businessDna.id })
      .from(businessDna)
      .where(eq(businessDna.locationId, input.locationId))
      .limit(1);

    if (existingDna !== undefined && existingDna !== null) {
      throw new Error("Brand DNA already exists. Use update action instead.");
    }

    // Create new Brand DNA
    const [created] = await db
      .insert(businessDna)
      .values({
        locationId: input.locationId,
        voiceTone: input.voiceTone,
        languageStyle: input.languageStyle,
        useEmojis: input.useEmojis,
        signature: input.signature,
        businessType: input.businessType,
        keyServices: input.keyServices,
        contactPhone: input.contactPhone,
        contactEmail:
          (input.contactEmail ?? "").trim() !== "" ? input.contactEmail : null,
        refundPolicy: input.refundPolicy,
        bookingPolicy: input.bookingPolicy,
        neverMention: input.neverMention,
        allowDiscountOffers: input.allowDiscountOffers,
        knowledgeBase: input.knowledgeBase,
      })
      .returning();

    return { dna: created };
  },
);

/**
 * Update Brand DNA for a location
 */
export const updateBrandDnaAction = createSafeAction(
  updateBrandDnaSchema,
  async (input, ctx) => {
    const { db, helpers } = ctx;
    const { locationId, ...updateData } = input;

    // Verify location ownership
    const isOwner = await helpers.verifyLocationOwnership(locationId);
    if ((isOwner ?? false) !== true) {
      throw new Error(
        "Location not found or you don't have permission to access it",
      );
    }

    // Build update object with only provided fields
    const updateFields: Record<string, unknown> = {
      updatedAt: new Date(),
    };

    if (updateData.voiceTone !== undefined)
      updateFields.voiceTone = updateData.voiceTone;
    if (updateData.languageStyle !== undefined)
      updateFields.languageStyle = updateData.languageStyle;
    if (updateData.useEmojis !== undefined)
      updateFields.useEmojis = updateData.useEmojis;
    if (updateData.signature !== undefined)
      updateFields.signature = updateData.signature;
    if (updateData.businessType !== undefined)
      updateFields.businessType = updateData.businessType;
    if (updateData.keyServices !== undefined)
      updateFields.keyServices = updateData.keyServices;
    if (updateData.contactPhone !== undefined)
      updateFields.contactPhone = updateData.contactPhone;
    if (updateData.contactEmail !== undefined)
      updateFields.contactEmail =
        (updateData.contactEmail ?? "").trim() !== ""
          ? updateData.contactEmail
          : null;
    if (updateData.refundPolicy !== undefined)
      updateFields.refundPolicy = updateData.refundPolicy;
    if (updateData.bookingPolicy !== undefined)
      updateFields.bookingPolicy = updateData.bookingPolicy;
    if (updateData.neverMention !== undefined)
      updateFields.neverMention = updateData.neverMention;
    if (updateData.allowDiscountOffers !== undefined)
      updateFields.allowDiscountOffers = updateData.allowDiscountOffers;
    if (updateData.knowledgeBase !== undefined)
      updateFields.knowledgeBase = updateData.knowledgeBase;

    // Update Brand DNA
    const [updated] = await db
      .update(businessDna)
      .set(updateFields)
      .where(eq(businessDna.locationId, locationId))
      .returning();

    if (updated === undefined || updated === null) {
      throw new Error("Brand DNA not found. Create it first.");
    }

    return { dna: updated };
  },
);

/**
 * Upsert Brand DNA - Create or Update in a single action
 * This is the recommended action for the editor component
 *
 * IMPORTANT: When updating, this action records version history
 * to allow rollback to previous configurations.
 */
export const saveBrandDnaAction = createSafeAction(
  createBrandDnaSchema,
  async (input, ctx) => {
    const { db, helpers, user } = ctx;

    // Verify location ownership
    const isOwner = await helpers.verifyLocationOwnership(input.locationId);
    if ((isOwner ?? false) !== true) {
      throw new Error(
        "Location not found or you don't have permission to access it",
      );
    }

    // Check if DNA already exists - fetch full data for version snapshot
    const [existingDna] = await db
      .select()
      .from(businessDna)
      .where(eq(businessDna.locationId, input.locationId))
      .limit(1);

    let dna;
    let versionNumber: number | undefined;

    if (existingDna !== undefined && existingDna !== null) {
      // Snapshot current state before updating (for version history)
      const currentSnapshot: DnaChanges = {
        voiceTone: existingDna.voiceTone ?? undefined,
        languageStyle: existingDna.languageStyle ?? undefined,
        useEmojis: existingDna.useEmojis ?? undefined,
        signature: existingDna.signature,
        businessType: existingDna.businessType ?? undefined,
        keyServices: existingDna.keyServices ?? undefined,
        contactPhone: existingDna.contactPhone,
        contactEmail: existingDna.contactEmail,
        refundPolicy: existingDna.refundPolicy,
        bookingPolicy: existingDna.bookingPolicy,
        neverMention: existingDna.neverMention ?? undefined,
        allowDiscountOffers: existingDna.allowDiscountOffers ?? undefined,
        knowledgeBase: existingDna.knowledgeBase,
      };

      // Record version history
      versionNumber = await recordDnaVersion(
        db,
        existingDna.id,
        user.id,
        currentSnapshot,
      );

      // Update existing
      [dna] = await db
        .update(businessDna)
        .set({
          voiceTone: input.voiceTone,
          languageStyle: input.languageStyle,
          useEmojis: input.useEmojis,
          signature: input.signature,
          businessType: input.businessType,
          keyServices: input.keyServices,
          contactPhone: input.contactPhone,
          contactEmail:
            (input.contactEmail ?? "").trim() !== ""
              ? input.contactEmail
              : null,
          refundPolicy: input.refundPolicy,
          bookingPolicy: input.bookingPolicy,
          neverMention: input.neverMention,
          allowDiscountOffers: input.allowDiscountOffers,
          knowledgeBase: input.knowledgeBase,
          updatedAt: new Date(),
        })
        .where(eq(businessDna.locationId, input.locationId))
        .returning();
    } else {
      // Create new (no version history needed for first creation)
      [dna] = await db
        .insert(businessDna)
        .values({
          locationId: input.locationId,
          voiceTone: input.voiceTone,
          languageStyle: input.languageStyle,
          useEmojis: input.useEmojis,
          signature: input.signature,
          businessType: input.businessType,
          keyServices: input.keyServices,
          contactPhone: input.contactPhone,
          contactEmail:
            (input.contactEmail ?? "").trim() !== ""
              ? input.contactEmail
              : null,
          refundPolicy: input.refundPolicy,
          bookingPolicy: input.bookingPolicy,
          neverMention: input.neverMention,
          allowDiscountOffers: input.allowDiscountOffers,
          knowledgeBase: input.knowledgeBase,
        })
        .returning();
    }

    return {
      dna,
      isNew: existingDna === undefined || existingDna === null,
      versionNumber,
    };
  },
);
