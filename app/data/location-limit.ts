// app/data/location-limit.ts
// The plan's location cap and how much of it the account uses.

import { and, count, eq } from "drizzle-orm";
import { cache } from "react";
import { db } from "@/lib/db";
import { googleAccounts, locations, profiles } from "@/lib/db/schema";
import { getCachedAuth } from "@/lib/auth";
import {
  getMaxLocations,
  normalizePlan,
} from "@/lib/config/subscription-plans";
import {
  resolveAddLocationAction,
  resolveFullPlanAction,
  type AddLocationAction,
  type GoogleConnection,
} from "@/lib/locations/add-location-action";

export type LocationLimit = {
  max: number | null;
  /** Locations live on Google (paused ones included); others do not count. */
  connected: number;
  /** Where the single "Add location" button sends this account. */
  addAction: AddLocationAction;
  /** Where the profile picker sends the customer once the plan has no room. */
  fullAction: AddLocationAction;
};

/**
 * Get location limit and connected count for the authenticated user.
 * max = null for unlimited.
 */
export const getLocationLimit = cache(
  async (): Promise<LocationLimit | null> => {
    const { userId, isAuthenticated } = await getCachedAuth();
    if (isAuthenticated !== true || (userId ?? "").trim() === "") {
      return null;
    }
    const uid = userId as string;

    const [profile] = await db
      .select({
        subscriptionTier: profiles.subscriptionTier,
        paidLocations: profiles.paidLocations,
        stripeCustomerId: profiles.stripeCustomerId,
      })
      .from(profiles)
      .where(eq(profiles.id, uid))
      .limit(1);

    if (profile === undefined) {
      return null;
    }

    const [accountRows, [locationCount]] = await Promise.all([
      db
        .select({ status: googleAccounts.status })
        .from(googleAccounts)
        .where(eq(googleAccounts.profileId, uid)),
      db
        .select({ count: count() })
        .from(locations)
        .innerJoin(googleAccounts, eq(locations.accountId, googleAccounts.id))
        .where(
          and(
            eq(googleAccounts.profileId, uid),
            eq(locations.isLiveOnGoogle, true),
          ),
        ),
    ]);
    const google: GoogleConnection = accountRows.some(
      (a) => a.status === "connected",
    )
      ? "connected"
      : accountRows.length > 0
        ? "expired"
        : "none";

    const rawMax = getMaxLocations(
      profile.subscriptionTier,
      profile.paidLocations,
    );
    const max = Number.isFinite(rawMax) ? rawMax : null;
    const connected = locationCount?.count ?? 0;
    const plan = normalizePlan(profile.subscriptionTier);
    const hasStripeCustomer = (profile.stripeCustomerId ?? "") !== "";

    return {
      max,
      connected,
      addAction: resolveAddLocationAction({
        google,
        connected,
        max,
        plan,
        hasStripeCustomer,
      }),
      fullAction: resolveFullPlanAction({ plan, hasStripeCustomer }),
    };
  },
);
