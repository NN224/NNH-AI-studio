// lib/inngest/utils/demo-accounts.ts
// Which of a user's Google accounts a sync may reach Google for.
import { and, eq, inArray } from "drizzle-orm";
import { inngestDb as db } from "@/lib/db/inngest-db";
import { locations } from "@/lib/db/schema";

interface SyncAccount {
  status: "connected" | "disconnected" | "expired";
  isDemo: boolean;
}

/**
 * Connected accounts split into real ones (synced from Google) and demo ones
 * (google_accounts.is_demo: never sent to Google). Others are left out.
 */
export function partitionSyncAccounts<T extends SyncAccount>(
  accounts: readonly T[],
): { real: T[]; demo: T[] } {
  const connected = accounts.filter((a) => a.status === "connected");
  return {
    real: connected.filter((a) => !a.isDemo),
    demo: connected.filter((a) => a.isDemo),
  };
}

/**
 * A demo account's "sync": flags its live locations as syncing, then as synced
 * now. No other column changes and Google is never called.
 */
export async function setDemoLocationsSyncing(
  demoAccountIds: readonly string[],
  syncing: boolean,
): Promise<void> {
  if (demoAccountIds.length === 0) return;
  const now = new Date();
  await db
    .update(locations)
    .set(
      syncing
        ? { isSyncing: true, updatedAt: now }
        : { isSyncing: false, lastSyncAt: now, updatedAt: now },
    )
    .where(
      and(
        inArray(locations.accountId, [...demoAccountIds]),
        eq(locations.isLiveOnGoogle, true),
      ),
    );
}
