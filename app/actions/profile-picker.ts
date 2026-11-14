"use server";

import { z } from "zod";
import { and, eq, inArray } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { removedLocations } from "@/lib/db/schema";
import { createSafeAction } from "@/lib/safe-action";
import { UserFacingError } from "@/lib/errors";
import { getLocationLimit } from "@/app/data/location-limit";
import type { AddLocationAction } from "@/lib/locations/add-location-action";
import {
  listAccountProfiles,
  loadPickerAccounts,
  type AccountProfiles,
} from "@/lib/locations/account-profiles";
import {
  roomLeft,
  validateImportSelection,
  type PickerProfile,
} from "@/lib/locations/profile-picker";

export interface PickerAccountSection {
  id: string;
  email: string;
  result: AccountProfiles;
}

export interface ProfilePickerData {
  accounts: PickerAccountSection[];
  /** Live locations the plan still has room for; null = unlimited. */
  room: number | null;
  fullAction: AddLocationAction;
}

async function loadRoom(): Promise<{
  room: number | null;
  fullAction: AddLocationAction;
}> {
  const limit = await getLocationLimit();
  if (limit === null) throw new UserFacingError("Unauthorized");
  return {
    room: roomLeft(limit.max, limit.connected),
    fullAction: limit.fullAction,
  };
}

/** Every connected Google account of the customer, listed live from Google. */
export const listGoogleProfilesAction = createSafeAction(
  z.void(),
  async (_input, ctx): Promise<ProfilePickerData> => {
    const [owned, room] = await Promise.all([
      loadPickerAccounts(ctx.user.id),
      loadRoom(),
    ]);
    const accounts = await Promise.all(
      owned.map(async (account) => ({
        id: account.id,
        email: account.email,
        result: await listAccountProfiles(account, ctx.user.id),
      })),
    );
    return { accounts, ...room };
  },
);

const importSchema = z.object({
  selections: z
    .array(
      z.object({
        accountId: z.string().uuid(),
        googleLocationIds: z.array(z.string().min(1).max(200)).min(1).max(500),
      }),
    )
    .min(1)
    .max(20),
});

const IMPORT_ERRORS = {
  empty: "Choose at least one profile to import.",
  account_not_owned: "Google account not found",
  account_unavailable:
    "We could not reach one of your Google accounts. Try again in a moment.",
  not_available:
    "One of the chosen profiles can no longer be imported. Reopen the list and try again.",
  over_limit:
    "Your plan does not have room for all the chosen profiles. Choose fewer, or add locations to your plan.",
} as const;

/** A live listing of each chosen account; null for one not connected or failing. */
async function freshListings(
  profileId: string,
  accountIds: readonly string[],
): Promise<Map<string, readonly PickerProfile[] | null>> {
  const connected = await loadPickerAccounts(profileId);
  const chosen = connected.filter((a) => accountIds.includes(a.id));
  return new Map(
    await Promise.all(
      chosen.map(async (account) => {
        const result = await listAccountProfiles(account, profileId);
        return [account.id, result.ok ? result.profiles : null] as const;
      }),
    ),
  );
}

/**
 * Imports the chosen profiles: re-checks each against a fresh listing, then
 * asks each account's location sync to insert exactly those.
 */
export const importGoogleProfilesAction = createSafeAction(
  importSchema,
  async (
    input,
    ctx,
  ): Promise<{ importing: number; alreadyImported: number }> => {
    const accountIds = input.selections.map((s) => s.accountId);
    const ownership = await Promise.all(
      accountIds.map((id) => ctx.helpers.verifyAccountOwnership(id)),
    );
    if (ownership.includes(false)) {
      throw new UserFacingError(IMPORT_ERRORS.account_not_owned);
    }

    const [listings, { room }] = await Promise.all([
      freshListings(ctx.user.id, accountIds),
      loadRoom(),
    ]);
    const verdict = validateImportSelection({
      selections: input.selections,
      ownedAccountIds: new Set(accountIds),
      listings,
      room,
    });
    if (!verdict.ok) throw new UserFacingError(IMPORT_ERRORS[verdict.error]);

    const { alreadyImported } = verdict;
    const chosenIds = verdict.byAccount.flatMap((s) => s.googleLocationIds);
    if (chosenIds.length === 0) {
      revalidatePath("/dashboard/locations");
      return { importing: 0, alreadyImported };
    }
    // A chosen profile the customer removed earlier is wanted again.
    await ctx.db
      .delete(removedLocations)
      .where(
        and(
          eq(removedLocations.profileId, ctx.user.id),
          inArray(removedLocations.googleLocationId, chosenIds),
        ),
      );
    await Promise.all(
      verdict.byAccount.map((s) =>
        ctx.helpers.triggerEvent("app/sync.account_locations", {
          accountId: s.accountId,
          importGoogleLocationIds: s.googleLocationIds,
        }),
      ),
    );

    revalidatePath("/dashboard/locations");
    return { importing: chosenIds.length, alreadyImported };
  },
);
