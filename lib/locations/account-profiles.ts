// lib/locations/account-profiles.ts
// Live list of the Google profiles one connected account manages, for the
// profile picker and its import action. Never cached: see listAccountProfiles.
import { eq, inArray } from "drizzle-orm";
import { db } from "@/lib/db";
import { googleAccounts, locations } from "@/lib/db/schema";
import { getValidAccessToken } from "@/lib/google/api-client";
import {
  googleErrorStatus,
  listBusinessLocations,
  PICKER_READ_MASK,
} from "@/lib/google/business-locations";
import { logger } from "@/lib/logger";
import {
  toPickerProfile,
  type PickerProfile,
} from "@/lib/locations/profile-picker";

interface PickerAccount {
  id: string;
  accessToken: string;
  refreshToken: string;
  tokenExpiresAt: Date | null;
  status: "connected" | "disconnected" | "expired";
}

/** reconnect: Google refused the token; failed: anything else, try again. */
export type AccountProfiles =
  | { ok: true; profiles: PickerProfile[] }
  | { ok: false; error: "reconnect" | "failed" };

/** Which NNH profile has a location row for each Google id. */
async function ownersOf(
  googleLocationIds: readonly string[],
): Promise<Map<string, string>> {
  if (googleLocationIds.length === 0) return new Map();
  const rows = await db
    .select({
      googleLocationId: locations.googleLocationId,
      profileId: googleAccounts.profileId,
    })
    .from(locations)
    .innerJoin(googleAccounts, eq(locations.accountId, googleAccounts.id))
    .where(inArray(locations.googleLocationId, [...googleLocationIds]));
  return new Map(rows.map((r) => [r.googleLocationId, r.profileId]));
}

/**
 * Calls Google live (one request per 100 profiles) every time: the picker's
 * states and the import's re-check must reflect Google and the database now,
 * and the picker is opened rarely. A failing account returns an error for
 * that account only.
 */
export async function listAccountProfiles(
  account: PickerAccount,
  profileId: string,
): Promise<AccountProfiles> {
  const token = await getValidAccessToken(account);
  if (token === null || token === "") return { ok: false, error: "reconnect" };

  try {
    const { locations: listed } = await listBusinessLocations(
      token,
      PICKER_READ_MASK,
    );
    const named = listed.filter((loc) => (loc.name ?? "") !== "");
    const owners = await ownersOf(named.map((loc) => loc.name as string));
    return {
      ok: true,
      profiles: named.map((loc) =>
        toPickerProfile(loc, owners.get(loc.name as string), profileId),
      ),
    };
  } catch (error) {
    const status = googleErrorStatus(error);
    logger.warn({
      action: "profile_picker_list_failed",
      accountId: account.id,
      status,
      error: error instanceof Error ? error.message : String(error),
    });
    return {
      ok: false,
      error: status === 401 || status === 403 ? "reconnect" : "failed",
    };
  }
}

/** The connected Google accounts of a profile, with what the listing needs. */
export async function loadPickerAccounts(
  profileId: string,
): Promise<Array<PickerAccount & { email: string }>> {
  const rows = await db
    .select({
      id: googleAccounts.id,
      email: googleAccounts.googleEmail,
      accessToken: googleAccounts.accessToken,
      refreshToken: googleAccounts.refreshToken,
      tokenExpiresAt: googleAccounts.tokenExpiresAt,
      status: googleAccounts.status,
    })
    .from(googleAccounts)
    .where(eq(googleAccounts.profileId, profileId));
  return rows.filter((row) => row.status === "connected");
}
