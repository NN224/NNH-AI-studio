// app/data/settings.ts
// Data Access Layer for Location Settings and Business DNA
// Provides optimized, cached data access with proper authentication and type safety

import { db } from "@/lib/db";
import { locations, businessDna, googleAccounts } from "@/lib/db/schema";
import { eq, and } from "drizzle-orm";
import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import type { LocationSettings } from "@/lib/db/schema";

// ============================================================================
// UUID Validation
// ============================================================================

/**
 * Validates UUID format to prevent SQL injection
 * @param id - String to validate
 * @returns true if valid UUID format
 */
function isValidUUID(id: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
    id,
  );
}

// ============================================================================
// Types
// ============================================================================

/**
 * Location settings data (from locations.settings JSONB field)
 */
export type LocationSettingsData = LocationSettings | null;

/**
 * Business DNA data (from business_dna table)
 */
export type BusinessDnaData = {
  id: string;
  locationId: string;
  voiceTone: string;
  languageStyle: string;
  useEmojis: boolean;
  signature: string | null;
  businessType: string;
  keyServices: string[];
  contactPhone: string | null;
  contactEmail: string | null;
  refundPolicy: string | null;
  bookingPolicy: string | null;
  neverMention: string[];
  allowDiscountOffers: boolean;
  knowledgeBase: string | null;
  isActive: boolean;
  version: number;
  lastOptimizedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
} | null;

/**
 * Location settings result with Business DNA
 */
export type LocationSettingsResult = {
  location: {
    id: string;
    locationName: string;
    settings: LocationSettingsData;
    lastSyncAt: Date | null;
    autonomousSettings: {
      autoReplyPositive: boolean;
      autoReplyNegative: boolean;
      monitorRatings: boolean;
      createTickets: boolean;
      notifyOnAnomaly: boolean;
      maxActionsPerDay: number;
      requireApprovalFor: string[];
    } | null;
    autonomousEnabled: boolean;
  };
  dna: BusinessDnaData;
};

// ============================================================================
// Data Access Layer Functions
// ============================================================================

/**
 * Get location settings and Business DNA for a location
 *
 * Uses React cache to prevent duplicate queries within the same request.
 * Verifies ownership through the locations → google_accounts relationship.
 * Uses leftJoin to fetch Business DNA if it exists (optional relationship).
 *
 * @param locationId - UUID of the location to fetch settings for
 * @returns {Promise<LocationSettingsResult | null>} Location settings with Business DNA, or null if not found/unauthorized
 *
 * @example
 * ```tsx
 * // In a Server Component
 * const settingsData = await getLocationSettings(locationId);
 * if (!settingsData) {
 *   notFound(); // Handle 404
 * }
 * // Use settingsData.location and settingsData.dna
 * ```
 */
export const getLocationSettings = cache(
  async (locationId: string): Promise<LocationSettingsResult | null> => {
    // 0. Validate UUID format to prevent malformed queries
    if (!isValidUUID(locationId)) {
      return null;
    }

    // 1. Verify authentication
    const supabase = createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return null;
    }

    const userId = user.id;

    // 2. جلب الموقع وإعداداته مع Business DNA (إن وجد)
    // نستخدم leftJoin لجلب Business DNA المرتبط إن وجد (علاقة اختيارية)
    const data = await db
      .select({
        // Location fields
        locationId: locations.id,
        locationName: locations.locationName,
        settings: locations.settings,
        lastSyncAt: locations.lastSyncAt,
        autonomousSettings: locations.autonomousSettings,
        autonomousEnabled: locations.autonomousEnabled,
        // Business DNA fields (nullable due to leftJoin)
        dnaId: businessDna.id,
        dnaVoiceTone: businessDna.voiceTone,
        dnaLanguageStyle: businessDna.languageStyle,
        dnaUseEmojis: businessDna.useEmojis,
        dnaSignature: businessDna.signature,
        dnaBusinessType: businessDna.businessType,
        dnaKeyServices: businessDna.keyServices,
        dnaContactPhone: businessDna.contactPhone,
        dnaContactEmail: businessDna.contactEmail,
        dnaRefundPolicy: businessDna.refundPolicy,
        dnaBookingPolicy: businessDna.bookingPolicy,
        dnaNeverMention: businessDna.neverMention,
        dnaAllowDiscountOffers: businessDna.allowDiscountOffers,
        dnaKnowledgeBase: businessDna.knowledgeBase,
        dnaIsActive: businessDna.isActive,
        dnaVersion: businessDna.version,
        dnaLastOptimizedAt: businessDna.lastOptimizedAt,
        dnaCreatedAt: businessDna.createdAt,
        dnaUpdatedAt: businessDna.updatedAt,
      })
      .from(locations)
      .leftJoin(businessDna, eq(locations.id, businessDna.locationId))
      .innerJoin(googleAccounts, eq(locations.accountId, googleAccounts.id))
      .where(
        and(eq(locations.id, locationId), eq(googleAccounts.profileId, userId)),
      )
      .limit(1);

    if (data.length === 0) {
      return null; // Not found or unauthorized
    }

    const result = data[0];

    // 3. Format DNA data (null if not exists due to leftJoin)
    const dnaData: BusinessDnaData = result.dnaId
      ? {
          id: result.dnaId,
          locationId: result.locationId,
          voiceTone: result.dnaVoiceTone ?? "friendly",
          languageStyle: result.dnaLanguageStyle ?? "modern",
          useEmojis: result.dnaUseEmojis ?? true,
          signature: result.dnaSignature,
          businessType: result.dnaBusinessType ?? "",
          keyServices: (result.dnaKeyServices as string[]) || [],
          contactPhone: result.dnaContactPhone,
          contactEmail: result.dnaContactEmail,
          refundPolicy: result.dnaRefundPolicy,
          bookingPolicy: result.dnaBookingPolicy,
          neverMention: (result.dnaNeverMention as string[]) || [],
          allowDiscountOffers: result.dnaAllowDiscountOffers ?? false,
          knowledgeBase: result.dnaKnowledgeBase,
          isActive: result.dnaIsActive ?? true,
          version: result.dnaVersion ?? 1,
          lastOptimizedAt: result.dnaLastOptimizedAt,
          createdAt: result.dnaCreatedAt!,
          updatedAt: result.dnaUpdatedAt!,
        }
      : null;

    // 4. Return formatted result
    return {
      location: {
        id: result.locationId,
        locationName: result.locationName,
        settings: result.settings as LocationSettingsData,
        lastSyncAt: result.lastSyncAt,
        autonomousSettings: result.autonomousSettings as {
          autoReplyPositive: boolean;
          autoReplyNegative: boolean;
          monitorRatings: boolean;
          createTickets: boolean;
          notifyOnAnomaly: boolean;
          maxActionsPerDay: number;
          requireApprovalFor: string[];
        } | null,
        autonomousEnabled: result.autonomousEnabled,
      },
      dna: dnaData,
    };
  },
);
