// app/actions/brand-dna.ts
"use server";

import { z } from "zod";
import { eq, desc } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { businessDna, dnaVersions } from "@/lib/db/schema";
import { createSafeAction } from "@/lib/safe-action";
import { BRAND_DNA_LIMITS } from "@/lib/brand-dna/limits";

// ============================================================================
// Internal Types (moved from dna-versions.ts)
// ============================================================================

type VoiceTone = "formal" | "casual" | "friendly" | "witty" | "empathetic";
type LanguageStyle = "modern" | "traditional" | "direct";

type DnaChanges = {
  voiceTone?: VoiceTone;
  languageStyle?: LanguageStyle;
  useEmojis?: boolean;
  signature?: string | null;
  businessType?: string;
  keyServices?: string[];
  contactPhone?: string | null;
  contactEmail?: string | null;
  refundPolicy?: string | null;
  bookingPolicy?: string | null;
  neverMention?: string[];
  allowDiscountOffers?: boolean;
  knowledgeBase?: string | null;
};

// ============================================================================
// Internal Helper (moved from dna-versions.ts)
// ============================================================================

/**
 * Record a DNA Version Snapshot
 * Called internally when DNA is updated
 */
async function recordDnaVersion(
  db: Parameters<Parameters<typeof createSafeAction>[1]>[1]["db"],
  dnaId: string,
  userId: string,
  currentSnapshot: DnaChanges,
  reason?: string,
): Promise<number> {
  // Get the latest version number
  const [latestVersion] = await db
    .select({ version: dnaVersions.version })
    .from(dnaVersions)
    .where(eq(dnaVersions.dnaId, dnaId))
    .orderBy(desc(dnaVersions.version))
    .limit(1);

  const nextVersion = (latestVersion?.version ?? 0) + 1;

  // Insert version record
  await db.insert(dnaVersions).values({
    dnaId,
    changedBy: userId,
    changes: currentSnapshot,
    version: nextVersion,
    reason: reason ?? "Manual update",
  });

  return nextVersion;
}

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
  signature: z
    .string()
    .max(
      BRAND_DNA_LIMITS.signature,
      `Signature cannot exceed ${BRAND_DNA_LIMITS.signature} characters`,
    )
    .optional(),
  businessType: z
    .string()
    .min(1, "Business type is required")
    .max(
      BRAND_DNA_LIMITS.businessType,
      `Business type cannot exceed ${BRAND_DNA_LIMITS.businessType} characters`,
    ),
  keyServices: z
    .array(
      z
        .string()
        .max(
          BRAND_DNA_LIMITS.keyServices.maxItemLength,
          `Key service cannot exceed ${BRAND_DNA_LIMITS.keyServices.maxItemLength} characters`,
        ),
    )
    .max(
      BRAND_DNA_LIMITS.keyServices.maxItems,
      `Cannot exceed ${BRAND_DNA_LIMITS.keyServices.maxItems} key services`,
    )
    .default([]),
  contactPhone: z
    .string()
    .max(
      BRAND_DNA_LIMITS.contactPhone,
      `Phone cannot exceed ${BRAND_DNA_LIMITS.contactPhone} characters`,
    )
    .optional(),
  contactEmail: z
    .string()
    .max(
      BRAND_DNA_LIMITS.contactEmail,
      `Email cannot exceed ${BRAND_DNA_LIMITS.contactEmail} characters`,
    )
    .email()
    .optional()
    .or(z.literal("")),
  refundPolicy: z
    .string()
    .max(
      BRAND_DNA_LIMITS.refundPolicy,
      `Refund policy cannot exceed ${BRAND_DNA_LIMITS.refundPolicy} characters`,
    )
    .optional(),
  bookingPolicy: z
    .string()
    .max(
      BRAND_DNA_LIMITS.bookingPolicy,
      `Booking policy cannot exceed ${BRAND_DNA_LIMITS.bookingPolicy} characters`,
    )
    .optional(),
  neverMention: z
    .array(
      z
        .string()
        .max(
          BRAND_DNA_LIMITS.neverMention.maxItemLength,
          `Forbidden topic cannot exceed ${BRAND_DNA_LIMITS.neverMention.maxItemLength} characters`,
        ),
    )
    .max(
      BRAND_DNA_LIMITS.neverMention.maxItems,
      `Cannot exceed ${BRAND_DNA_LIMITS.neverMention.maxItems} forbidden topics`,
    )
    .default([]),
  allowDiscountOffers: z.boolean().default(false),
  knowledgeBase: z
    .string()
    .max(
      BRAND_DNA_LIMITS.knowledgeBase,
      `Knowledge base cannot exceed ${BRAND_DNA_LIMITS.knowledgeBase} characters`,
    )
    .optional(),
});

// ============================================================================
// Safe Actions (Mutations Only)
// ============================================================================
// NOTE: All read operations (getBrandDnaAction) have been moved to DAL (app/data/settings.ts)
// Use getLocationSettings() from DAL in Server Components instead
//
// Remaining mutations:
// - saveBrandDnaAction: Upsert Brand DNA (create or update with version history)
// ============================================================================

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
    const now = new Date();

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
          version: versionNumber,
          customizedAt: now,
          updatedAt: now,
        })
        .where(eq(businessDna.locationId, input.locationId))
        .returning();
    } else {
      // Create new (no version history needed for first creation)
      versionNumber = 1;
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
          version: 1,
          customizedAt: now,
        })
        .returning();
    }

    revalidatePath(`/dashboard/locations/${input.locationId}/settings`);
    revalidatePath(`/dashboard/locations/${input.locationId}`);
    revalidatePath("/overview");

    return {
      dna,
      isNew: existingDna === undefined || existingDna === null,
      versionNumber,
    };
  },
);
