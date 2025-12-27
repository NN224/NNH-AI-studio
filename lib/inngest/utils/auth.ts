// lib/inngest/utils/auth.ts
import { eq } from "drizzle-orm";
import { inngestDb as db } from "@/lib/db/inngest-db";
import { googleAccounts } from "@/lib/db/schema";
import { getOAuth2Client } from "@/lib/google/auth";

/**
 * Refresh access token if expired
 * Updates the token in the database automatically
 */
export async function refreshAccessToken(
  accountId: string,
  refreshToken: string
): Promise<string | null> {
  try {
    const oauth2Client = getOAuth2Client();
    oauth2Client.setCredentials({ refresh_token: refreshToken });

    const { credentials } = await oauth2Client.refreshAccessToken();

    if (!credentials.access_token) {
      return null;
    }

    // Update token in database
    await db
      .update(googleAccounts)
      .set({
        accessToken: credentials.access_token,
        tokenExpiresAt: credentials.expiry_date
          ? new Date(credentials.expiry_date)
          : null,
        updatedAt: new Date(),
      })
      .where(eq(googleAccounts.id, accountId));

    return credentials.access_token;
  } catch (error) {
    console.error("Failed to refresh token:", error);
    return null;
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
  if (account.tokenExpiresAt) {
    expiresAt = account.tokenExpiresAt instanceof Date 
      ? account.tokenExpiresAt 
      : new Date(account.tokenExpiresAt);
  }

  // Check if token is expired or about to expire
  if (expiresAt && expiresAt.getTime() - bufferMs < now.getTime()) {
    return refreshAccessToken(account.id, account.refreshToken);
  }

  return account.accessToken;
}
