// lib/inngest/utils/location-plan.ts
// Plan cap for sync-locations, kept out of that oversized file.
import { and, count, eq } from "drizzle-orm";
import { NonRetriableError } from "inngest";
import { inngestDb as db } from "@/lib/db/inngest-db";
import { googleAccounts, locations, profiles } from "@/lib/db/schema";
import {
  getMaxLocations,
  getPlanConfig,
  type PlanId,
} from "@/lib/config/subscription-plans";

export type UserPlanInfo = {
  planId: PlanId;
  planName: string;
  /** Live locations across all the owner's Google accounts, paused ones included. */
  currentLocationCount: number;
  /** null = unlimited (Infinity does not survive step JSON serialization) */
  maxLocations: number | null;
  canAddMore: boolean;
};

/**
 * Load the owner's plan and current location count to enforce the location
 * cap during sync. Locations not live on Google do not count.
 */
export async function loadUserPlanInfo(
  profileId: string,
  accountId: string,
): Promise<UserPlanInfo> {
  const [profile] = await db
    .select({
      subscriptionTier: profiles.subscriptionTier,
      paidLocations: profiles.paidLocations,
    })
    .from(profiles)
    .where(eq(profiles.id, profileId))
    .limit(1);

  if (profile === undefined) {
    throw new NonRetriableError(
      `User profile not found for account: ${accountId}`,
    );
  }

  const planId = profile.subscriptionTier as PlanId;
  const max = getMaxLocations(planId, profile.paidLocations);

  const [locationCount] = await db
    .select({ count: count() })
    .from(locations)
    .innerJoin(googleAccounts, eq(locations.accountId, googleAccounts.id))
    .where(
      and(
        eq(googleAccounts.profileId, profileId),
        eq(locations.isLiveOnGoogle, true),
      ),
    );
  const totalLocations = locationCount?.count ?? 0;

  return {
    planId,
    planName: getPlanConfig(planId).name,
    currentLocationCount: totalLocations,
    maxLocations: Number.isFinite(max) ? max : null,
    canAddMore: totalLocations < max,
  };
}

/**
 * Whether a location Google returned may be inserted. A location that is not
 * live never counts toward the cap, so it is always imported (the locations
 * page shows it as needing verification); live ones inserted earlier in the
 * same run count on top of the existing ones.
 */
export function canInsertLocation(
  plan: Pick<UserPlanInfo, "currentLocationCount" | "maxLocations">,
  liveInsertedThisRun: number,
  isLive: boolean,
): boolean {
  if (!isLive || plan.maxLocations === null) return true;
  return (
    plan.currentLocationCount + liveInsertedThisRun + 1 <= plan.maxLocations
  );
}

type NewLocationImport = "insert" | "not_chosen" | "over_limit";

/**
 * Whether a location Google returned with no row yet is inserted in this run.
 * Only what the customer chose in the profile picker is imported, or, at
 * connect, the account's only location. The plan cap still applies to both;
 * a location that is not live never counts toward it.
 */
export function decideNewLocationImport(input: {
  googleLocationId: string;
  importGoogleLocationIds: readonly string[] | undefined;
  autoImportIfSingle: boolean;
  /** Every location Google returned for the account in this run. */
  googleLocationCount: number;
  isLive: boolean;
  plan: Pick<UserPlanInfo, "currentLocationCount" | "maxLocations">;
  liveInsertedThisRun: number;
}): NewLocationImport {
  const chosen =
    input.importGoogleLocationIds?.includes(input.googleLocationId) === true;
  const onlyOne = input.autoImportIfSingle && input.googleLocationCount === 1;
  if (!chosen && !onlyOne) return "not_chosen";
  return canInsertLocation(input.plan, input.liveInsertedThisRun, input.isLive)
    ? "insert"
    : "over_limit";
}
