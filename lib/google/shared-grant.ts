import { and, eq, ne, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { googleAccounts } from "@/lib/db/schema";

/**
 * Google revokes the whole grant for a Google login, not just one token, so
 * revoking it while another NNH account still uses the same Google email would
 * silently disconnect that other account too.
 */
export async function isGoogleLoginUsedByOtherProfile(
  googleEmail: string | null | undefined,
  profileId: string,
): Promise<boolean> {
  const email = (googleEmail ?? "").trim().toLowerCase();
  if (email === "") return false;

  const rows = await db
    .select({ id: googleAccounts.id })
    .from(googleAccounts)
    .where(
      and(
        sql`lower(${googleAccounts.googleEmail}) = ${email}`,
        ne(googleAccounts.profileId, profileId),
        eq(googleAccounts.status, "connected"),
      ),
    )
    .limit(1);

  return rows.length > 0;
}
