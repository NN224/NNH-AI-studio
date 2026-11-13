import { eq } from "drizzle-orm";
import { googleAccounts } from "@/lib/db/schema";
import type { ActionContext } from "@/lib/safe-action";

interface FirstSyncState {
  /** Connected Google accounts whose first full location sync has not finished. */
  pendingAccounts: number;
  /** Profiles the connected, synced accounts hold that the customer has not imported. */
  unimportedCount: number;
}

/** What onboarding waits for: every connected account fetched once from Google. */
export async function loadFirstSyncState(
  database: ActionContext["db"],
  profileId: string,
): Promise<FirstSyncState> {
  const accounts = await database
    .select({
      status: googleAccounts.status,
      lastLocationsSyncAt: googleAccounts.lastLocationsSyncAt,
      unimported: googleAccounts.lastSyncUnimportedCount,
    })
    .from(googleAccounts)
    .where(eq(googleAccounts.profileId, profileId));
  const connected = accounts.filter((a) => a.status === "connected");
  return {
    pendingAccounts: connected.filter((a) => a.lastLocationsSyncAt === null)
      .length,
    unimportedCount: connected
      .filter((a) => a.lastLocationsSyncAt !== null)
      .reduce((sum, a) => sum + (a.unimported ?? 0), 0),
  };
}
