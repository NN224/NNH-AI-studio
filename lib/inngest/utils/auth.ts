// lib/inngest/utils/auth.ts
import { eq } from "drizzle-orm";
import { inngestDb as db } from "@/lib/db/inngest-db";
import { googleAccounts } from "@/lib/db/schema";
import { getOAuth2Client } from "@/lib/google/auth";
import { logError, logInfo, logWarn } from "@/lib/logger";

/**
 * Check if an error indicates that the Google OAuth grant has been revoked or expired permanently.
 */
export function isRevokedGrantError(error: unknown): boolean {
  if (
    (error as { response?: { data?: { error?: unknown } } })?.response?.data
      ?.error === "invalid_grant"
  ) {
    return true;
  }
  if (error instanceof Error && error.message.includes("invalid_grant")) {
    return true;
  }
  return false;
}

/**
 * Refresh access token if expired
 * Updates the token in the database automatically
 * Marks account as expired only if grant is revoked ('invalid_grant')
 */
async function refreshAccessToken(
  accountId: string,
  refreshToken: string,
): Promise<string | null> {
  try {
    const oauth2Client = getOAuth2Client();
    oauth2Client.setCredentials({ refresh_token: refreshToken });

    const { credentials } = await oauth2Client.refreshAccessToken();

    if (
      (credentials.access_token ?? "") === "" ||
      credentials.access_token === null ||
      credentials.access_token === undefined
    ) {
      logWarn(
        `[Auth] Token refresh returned no access token for account ${accountId}; leaving status unchanged, next sync will retry`,
      );
      return null;
    }

    // Update token in database
    await db
      .update(googleAccounts)
      .set({
        accessToken: credentials.access_token,
        tokenExpiresAt:
          credentials.expiry_date !== null &&
          credentials.expiry_date !== undefined &&
          !Number.isNaN(Number(credentials.expiry_date))
            ? new Date(credentials.expiry_date)
            : null,
        updatedAt: new Date(),
      })
      .where(eq(googleAccounts.id, accountId));

    logInfo(`[Auth] Successfully refreshed token for account ${accountId}`);
    return credentials.access_token;
  } catch (error) {
    const errorMessage =
      error instanceof Error ? error.message : "Unknown error";
    const httpStatus = (error as { response?: { status?: number } })?.response
      ?.status;

    if (isRevokedGrantError(error)) {
      const errorDetails = JSON.stringify(error, null, 2);

      logError(
        `[Auth] Failed to refresh Google OAuth token for account ${accountId}:`,
        {
          error: errorMessage,
          details: errorDetails,
        },
      );

      // Mark account as expired so user knows to reconnect
      await markAccountAsExpired(accountId, errorMessage);

      return null;
    }

    const statusInfo =
      httpStatus !== undefined && httpStatus !== null
        ? ` (status ${httpStatus})`
        : "";
    logWarn(
      `[Auth] Temporary token refresh failure for account ${accountId}${statusInfo}: ${errorMessage}; leaving status unchanged, next sync will retry`,
    );

    return null;
  }
}

/**
 * Mark account as expired when token refresh fails
 */
async function markAccountAsExpired(
  accountId: string,
  reason: string,
): Promise<void> {
  try {
    await db
      .update(googleAccounts)
      .set({
        status: "expired",
        updatedAt: new Date(),
      })
      .where(eq(googleAccounts.id, accountId));

    logWarn(`[Auth] Marked account ${accountId} as expired. Reason: ${reason}`);
  } catch (dbError) {
    logError(`[Auth] Failed to mark account as expired:`, dbError);
  }
}

/**
 * Get valid access token, refreshing if necessary
 * Uses a 5-minute buffer to preemptively refresh expiring tokens
 */
export async function getValidAccessToken(account: {
  id: string;
  accessToken: string;
  refreshToken: string;
  tokenExpiresAt: Date | string | null;
}): Promise<string | null> {
  const now = new Date();
  const bufferMs = 5 * 60 * 1000; // 5 minute buffer

  // Convert tokenExpiresAt to Date if it's a string (from DB)
  let expiresAt: Date | null = null;
  if (
    account.tokenExpiresAt !== null &&
    account.tokenExpiresAt !== undefined &&
    account.tokenExpiresAt !== ""
  ) {
    expiresAt =
      account.tokenExpiresAt instanceof Date
        ? account.tokenExpiresAt
        : new Date(account.tokenExpiresAt);
  }

  // Check if token is expired or about to expire
  if (
    expiresAt !== null &&
    expiresAt !== undefined &&
    expiresAt.getTime() - bufferMs < now.getTime()
  ) {
    return refreshAccessToken(account.id, account.refreshToken);
  }

  return account.accessToken;
}
