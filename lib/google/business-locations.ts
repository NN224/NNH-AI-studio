// lib/google/business-locations.ts
// The one Google call that says which profiles a connected account manages,
// shared by sync-locations and the profile picker so both see the same list.
import { google } from "googleapis";
import type { GaxiosError } from "gaxios";
import { getOAuth2Client } from "@/lib/google/auth";
import type { GoogleLocation } from "@/lib/google/api-client";
import { isDemoAccessToken } from "@/lib/google/demo-responses";

/** Everything sync-locations stores for a location. */
export const SYNC_READ_MASK =
  "name,storeCode,title,storefrontAddress,categories,serviceArea,latlng,metadata,phoneNumbers,websiteUri,regularHours,specialHours,profile,openInfo";
/** What the profile picker shows. */
export const PICKER_READ_MASK =
  "name,title,storefrontAddress,categories,metadata";

const PAGE_SIZE = 100;
const PAGE_DELAY_MS = 500;

export interface BusinessLocations {
  /** The business account read (the first of accounts.list); null = none. */
  accountName: string | null;
  locations: GoogleLocation[];
}

/**
 * Every location of the account's first Google business account, all pages.
 * Location groups and further business accounts are not read yet. Google
 * errors are thrown as they come; each caller maps them (googleErrorStatus).
 */
export async function listBusinessLocations(
  accessToken: string,
  readMask: string,
): Promise<BusinessLocations> {
  // The demo account has no Google account to list (sync-locations skips it).
  if (isDemoAccessToken(accessToken))
    return { accountName: null, locations: [] };
  const auth = getOAuth2Client();
  auth.setCredentials({ access_token: accessToken });

  const accountsResponse = await google
    .mybusinessaccountmanagement({ version: "v1", auth })
    .accounts.list();
  const accountName = accountsResponse.data.accounts?.[0]?.name ?? "";
  if (accountName === "") return { accountName: null, locations: [] };

  const info = google.mybusinessbusinessinformation({ version: "v1", auth });
  const all: GoogleLocation[] = [];
  let pageToken: string | undefined;
  do {
    const response = await info.accounts.locations.list({
      parent: accountName,
      pageSize: PAGE_SIZE,
      pageToken,
      readMask,
    });
    const data = response.data as {
      locations?: GoogleLocation[];
      nextPageToken?: string | null;
    };
    all.push(...(data.locations ?? []));
    pageToken =
      (data.nextPageToken ?? "") !== ""
        ? (data.nextPageToken ?? undefined)
        : undefined;
    if (pageToken !== undefined) {
      await new Promise((resolve) => setTimeout(resolve, PAGE_DELAY_MS));
    }
  } while (pageToken !== undefined);

  return { accountName, locations: all };
}

/** HTTP status of a Google client error, or undefined (network, unknown). */
export function googleErrorStatus(error: unknown): number | undefined {
  return (error as GaxiosError | null)?.response?.status;
}
