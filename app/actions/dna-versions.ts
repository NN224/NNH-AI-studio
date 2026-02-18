// app/actions/dna-versions.ts
"use server";

import { z } from "zod";
import { eq, desc, and, sql } from "drizzle-orm";
import { businessDna, dnaVersions } from "@/lib/db/schema";
import { createSafeAction } from "@/lib/safe-action";

// ============================================================================
// Zod Schemas
// ============================================================================

const getVersionHistorySchema = z.object({
  locationId: z.string().uuid("Invalid location ID"),
  limit: z.number().min(1).max(50).default(10),
});

const restoreVersionSchema = z.object({
  locationId: z.string().uuid("Invalid location ID"),
  versionId: z.string().uuid("Invalid version ID"),
});

// ============================================================================
// Types
// ============================================================================

// Match DB enum types exactly
type VoiceTone = "formal" | "casual" | "friendly" | "witty" | "empathetic";
type LanguageStyle = "modern" | "traditional" | "direct";

export type DnaChanges = {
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

export type DnaVersion = {
  id: string;
  dnaId: string;
  changedBy: string | null;
  changes: DnaChanges;
  version: number;
  reason: string | null;
  createdAt: Date;
};

// ============================================================================
// Safe Actions
// ============================================================================

/**
 * Get Version History for a Location's DNA
 * Returns paginated list of version changes
 */
export const getDnaVersionHistoryAction = createSafeAction(
  getVersionHistorySchema,
  async (input, ctx) => {
    const { db, helpers } = ctx;
    const { locationId, limit } = input;

    // Verify location ownership
    const isOwner = await helpers.verifyLocationOwnership(locationId);
    if (!isOwner) {
      throw new Error(
        "Location not found or you don't have permission to access it",
      );
    }

    // Get DNA ID for this location
    const [dna] = await db
      .select({ id: businessDna.id })
      .from(businessDna)
      .where(eq(businessDna.locationId, locationId))
      .limit(1);

    if (dna === undefined || dna === null) {
      return { versions: [], total: 0, hasHistory: false };
    }

    // Get version history
    const versions = await db
      .select()
      .from(dnaVersions)
      .where(eq(dnaVersions.dnaId, dna.id))
      .orderBy(desc(dnaVersions.version))
      .limit(limit);

    // Get total count
    const [countResult] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(dnaVersions)
      .where(eq(dnaVersions.dnaId, dna.id));

    return {
      versions: versions as DnaVersion[],
      total: countResult?.count ?? 0,
      hasHistory: versions.length > 0,
    };
  },
);

/**
 * Restore a Previous DNA Version
 * Creates a new version entry and updates the DNA to match the selected version
 */
export const restoreDnaVersionAction = createSafeAction(
  restoreVersionSchema,
  async (input, ctx) => {
    const { db, helpers, user } = ctx;
    const { locationId, versionId } = input;

    // Verify location ownership
    const isOwner = await helpers.verifyLocationOwnership(locationId);
    if (!isOwner) {
      throw new Error(
        "Location not found or you don't have permission to access it",
      );
    }

    // Get current DNA
    const [currentDna] = await db
      .select()
      .from(businessDna)
      .where(eq(businessDna.locationId, locationId))
      .limit(1);

    if (currentDna === undefined || currentDna === null) {
      throw new Error("Brand DNA not found for this location");
    }

    // Get the version to restore
    const [targetVersion] = await db
      .select()
      .from(dnaVersions)
      .where(
        and(
          eq(dnaVersions.id, versionId),
          eq(dnaVersions.dnaId, currentDna.id),
        ),
      )
      .limit(1);

    if (targetVersion === undefined || targetVersion === null) {
      throw new Error("Version not found or does not belong to this DNA");
    }

    const versionChanges = targetVersion.changes as DnaChanges;

    // Get the latest version number
    const [latestVersion] = await db
      .select({ version: dnaVersions.version })
      .from(dnaVersions)
      .where(eq(dnaVersions.dnaId, currentDna.id))
      .orderBy(desc(dnaVersions.version))
      .limit(1);

    const nextVersion = (latestVersion?.version ?? 0) + 1;

    // Snapshot current state before restoring
    const currentSnapshot: DnaChanges = {
      voiceTone: currentDna.voiceTone ?? undefined,
      languageStyle: currentDna.languageStyle ?? undefined,
      useEmojis: currentDna.useEmojis ?? undefined,
      signature: currentDna.signature,
      businessType: currentDna.businessType ?? undefined,
      keyServices: currentDna.keyServices ?? undefined,
      contactPhone: currentDna.contactPhone,
      contactEmail: currentDna.contactEmail,
      refundPolicy: currentDna.refundPolicy,
      bookingPolicy: currentDna.bookingPolicy,
      neverMention: currentDna.neverMention ?? undefined,
      allowDiscountOffers: currentDna.allowDiscountOffers ?? undefined,
      knowledgeBase: currentDna.knowledgeBase,
    };

    // Create new version entry for the restore action
    await db.insert(dnaVersions).values({
      dnaId: currentDna.id,
      changedBy: user.id,
      changes: currentSnapshot,
      version: nextVersion,
      reason: `Restored from version ${targetVersion.version}`,
    });

    // Apply the restored version to current DNA
    // Use type assertions for enum fields since they come from JSONB
    const [updatedDna] = await db
      .update(businessDna)
      .set({
        voiceTone: (versionChanges.voiceTone ??
          currentDna.voiceTone) as typeof currentDna.voiceTone,
        languageStyle: (versionChanges.languageStyle ??
          currentDna.languageStyle) as typeof currentDna.languageStyle,
        useEmojis: versionChanges.useEmojis ?? currentDna.useEmojis,
        signature: versionChanges.signature ?? currentDna.signature,
        businessType: versionChanges.businessType ?? currentDna.businessType,
        keyServices: versionChanges.keyServices ?? currentDna.keyServices,
        contactPhone: versionChanges.contactPhone ?? currentDna.contactPhone,
        contactEmail: versionChanges.contactEmail ?? currentDna.contactEmail,
        refundPolicy: versionChanges.refundPolicy ?? currentDna.refundPolicy,
        bookingPolicy: versionChanges.bookingPolicy ?? currentDna.bookingPolicy,
        neverMention: versionChanges.neverMention ?? currentDna.neverMention,
        allowDiscountOffers:
          versionChanges.allowDiscountOffers ?? currentDna.allowDiscountOffers,
        knowledgeBase: versionChanges.knowledgeBase ?? currentDna.knowledgeBase,
        updatedAt: new Date(),
      })
      .where(eq(businessDna.id, currentDna.id))
      .returning();

    return {
      dna: updatedDna,
      restoredFromVersion: targetVersion.version,
      newVersion: nextVersion,
    };
  },
);

// ============================================================================
// Internal Helper (exported for use in brand-dna.ts)
// ============================================================================

/**
 * Record a DNA Version Snapshot
 * Called internally when DNA is updated
 */
export async function recordDnaVersion(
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
