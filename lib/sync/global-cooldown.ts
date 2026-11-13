import { and, desc, eq, isNotNull } from "drizzle-orm";
import { getEntitlementsForProfile } from "@/app/data/subscription";
import { googleAccounts, locations } from "@/lib/db/schema";
import { UserFacingError } from "@/lib/errors";
import type { ActionContext } from "@/lib/safe-action";
import {
  checkSyncCooldown,
  formatCooldownWait,
  hasNeverSyncedAccount,
} from "@/lib/sync/cooldown";

type SyncDb = ActionContext["db"];

/**
 * Throws a user-facing error while the account-wide sync cooldown is active.
 * Based on the most recent lastSyncAt across the user's locations; skipped
 * while a connected Google account has never been synced.
 */
export async function assertGlobalSyncCooldown(
  database: SyncDb,
  userId: string,
): Promise<void> {
  const [entitlements, accounts, latestSyncRows] = await Promise.all([
    getEntitlementsForProfile(userId),
    database
      .select({
        status: googleAccounts.status,
        lastLocationsSyncAt: googleAccounts.lastLocationsSyncAt,
      })
      .from(googleAccounts)
      .where(eq(googleAccounts.profileId, userId)),
    database
      .select({ lastSyncAt: locations.lastSyncAt })
      .from(locations)
      .innerJoin(googleAccounts, eq(locations.accountId, googleAccounts.id))
      .where(
        and(
          eq(googleAccounts.profileId, userId),
          isNotNull(locations.lastSyncAt),
        ),
      )
      .orderBy(desc(locations.lastSyncAt))
      .limit(1),
  ]);

  if (hasNeverSyncedAccount(accounts)) return;

  const latestLastSyncAt = latestSyncRows[0]?.lastSyncAt ?? null;
  const cooldown = checkSyncCooldown(latestLastSyncAt, entitlements.plan);

  if (!cooldown.allowed) {
    throw new UserFacingError(formatCooldownWait(cooldown.remainingMinutes));
  }
}
