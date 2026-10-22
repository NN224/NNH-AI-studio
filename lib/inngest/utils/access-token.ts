// lib/inngest/utils/access-token.ts
import { eq } from "drizzle-orm";
import { inngestDb as db } from "@/lib/db/inngest-db";
import { googleAccounts } from "@/lib/db/schema";
import { getValidAccessToken } from "@/lib/google/api-client";

/**
 * Load a usable Google access token for an account, refreshing it if needed.
 *
 * Call this inside the step that talks to Google and never return the token
 * from a step: step results are persisted in Inngest's state store.
 */
export async function loadAccessToken(
  accountId: string,
): Promise<string | null> {
  const [account] = await db
    .select({
      id: googleAccounts.id,
      accessToken: googleAccounts.accessToken,
      refreshToken: googleAccounts.refreshToken,
      tokenExpiresAt: googleAccounts.tokenExpiresAt,
      status: googleAccounts.status,
    })
    .from(googleAccounts)
    .where(eq(googleAccounts.id, accountId))
    .limit(1);

  if (account === undefined) {
    return null;
  }

  const token = await getValidAccessToken(account);
  return token === "" ? null : token;
}
