// lib/google/connected-account.ts
// Saves a Google account after OAuth and starts its first location sync.
import { and, eq } from "drizzle-orm";
import { googleAccounts } from "@/lib/db/schema";
import { logger } from "@/lib/logger";
import type { ActionContext } from "@/lib/safe-action";

interface ConnectedGoogleAccount {
  googleAccountId: string;
  googleEmail: string;
  accessToken: string;
  refreshToken: string;
  tokenExpiresAt: Date | null;
}

/**
 * Reconnects the same Google login when the profile already has it,
 * otherwise adds it. Either way the account is marked "never synced"
 * (lastLocationsSyncAt null) until sync-locations fetches its locations, so
 * the locations page and the cooldown treat it as pending. Returns its id.
 */
async function saveConnectedGoogleAccount(
  db: ActionContext["db"],
  profileId: string,
  account: ConnectedGoogleAccount,
): Promise<string> {
  const existing = await db
    .select({ id: googleAccounts.id })
    .from(googleAccounts)
    .where(
      and(
        eq(googleAccounts.profileId, profileId),
        eq(googleAccounts.googleAccountId, account.googleAccountId),
      ),
    )
    .limit(1);

  if (existing.length > 0) {
    await db
      .update(googleAccounts)
      .set({
        ...account,
        status: "connected",
        lastLocationsSyncAt: null,
        updatedAt: new Date(),
      })
      .where(eq(googleAccounts.id, existing[0].id));
    return existing[0].id;
  }

  const inserted = await db
    .insert(googleAccounts)
    .values({ ...account, profileId, status: "connected" })
    .returning({ id: googleAccounts.id });
  return inserted[0].id;
}

/**
 * Saves the account, then asks Inngest to fetch its locations (importing the
 * account's only profile, if it has exactly one). A failed
 * dispatch never fails the connect: the cooldown exemption for never-synced
 * accounts lets "Sync all" start it, and the hourly cron picks it up.
 */
export async function connectGoogleAccountAndSync(
  ctx: Pick<ActionContext, "db" | "helpers" | "user" | "requestId">,
  account: ConnectedGoogleAccount,
): Promise<void> {
  const accountId = await saveConnectedGoogleAccount(
    ctx.db,
    ctx.user.id,
    account,
  );
  try {
    // A single-venue owner gets their only profile without meeting the picker.
    await ctx.helpers.triggerEvent("app/sync.account_locations", {
      accountId,
      autoImportIfSingle: true,
    });
  } catch (error) {
    logger.error({
      action: "google_callback_sync_dispatch_failed",
      userId: ctx.user.id,
      accountId,
      requestId: ctx.requestId,
      error: error instanceof Error ? error.message : String(error),
    });
  }
}
