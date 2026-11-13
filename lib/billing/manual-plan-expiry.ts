import { and, isNull, lt } from "drizzle-orm";
import { inngestDb as db } from "@/lib/db/inngest-db";
import { profiles } from "@/lib/db/schema";
import { rebalancePausedLocations } from "@/lib/locations/pause";

/**
 * Return every ended owner-granted plan to Free and re-apply the Free location
 * cap. Stripe customers are left alone: their plan follows Stripe.
 */
export async function expireManualPlans(now: Date): Promise<string[]> {
  const expired = await db
    .update(profiles)
    .set({
      subscriptionTier: "free",
      paidLocations: 0,
      manualPlanUntil: null,
      updatedAt: now,
    })
    .where(
      and(
        lt(profiles.manualPlanUntil, now),
        isNull(profiles.stripeSubscriptionId),
      ),
    )
    .returning({ id: profiles.id });

  const ids = expired.map((row) => row.id);
  for (const id of ids) {
    await rebalancePausedLocations(id);
  }
  return ids;
}
