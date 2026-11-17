// lib/google/disconnect-account.ts
// Disconnects one or all Google accounts of a profile: revokes the grant with
// Google where safe, then marks the rows disconnected and clears their tokens.
import { and, eq, type SQL } from "drizzle-orm";
import { db } from "@/lib/db";
import { googleAccounts } from "@/lib/db/schema";
import { getOAuth2Client } from "@/lib/google/auth";
import { isDemoAccessToken } from "@/lib/google/demo-responses";
import { isGoogleLoginUsedByOtherProfile } from "@/lib/google/shared-grant";
import { logger } from "@/lib/logger";

interface RevocableAccount {
  id: string;
  googleEmail: string;
  accessToken: string;
  refreshToken: string;
}

/** A revoke Google refuses (token already invalid) must not block the disconnect. */
async function revokeGrant(
  account: RevocableAccount,
  profileId: string,
): Promise<void> {
  if (await isGoogleLoginUsedByOtherProfile(account.googleEmail, profileId)) {
    return;
  }
  const token = account.refreshToken || account.accessToken;
  if (!token || token.trim() === "" || isDemoAccessToken(token)) return;
  try {
    await getOAuth2Client().revokeToken(token);
  } catch (err: unknown) {
    logger.warn({
      action: "disconnect_google_revoke_warning",
      userId: profileId,
      accountId: account.id,
      error: err instanceof Error ? err.message : String(err),
    });
  }
}

/**
 * Disconnects the profile's account `accountId`, or every account of the
 * profile when it is omitted. Returns how many accounts were disconnected;
 * 0 for an id the profile does not own (nothing is changed then).
 */
export async function disconnectGoogleAccounts(
  profileId: string,
  accountId?: string,
): Promise<number> {
  const scope: SQL =
    accountId === undefined
      ? eq(googleAccounts.profileId, profileId)
      : (and(
          eq(googleAccounts.profileId, profileId),
          eq(googleAccounts.id, accountId),
        ) as SQL);

  const accounts = await db
    .select({
      id: googleAccounts.id,
      googleEmail: googleAccounts.googleEmail,
      accessToken: googleAccounts.accessToken,
      refreshToken: googleAccounts.refreshToken,
    })
    .from(googleAccounts)
    .where(scope);
  if (accounts.length === 0) return 0;

  for (const account of accounts) {
    await revokeGrant(account, profileId);
  }

  // accessToken and refreshToken are NOT NULL, so they are emptied.
  await db
    .update(googleAccounts)
    .set({
      status: "disconnected",
      accessToken: "",
      refreshToken: "",
      tokenExpiresAt: null,
      updatedAt: new Date(),
    })
    .where(scope);
  return accounts.length;
}
