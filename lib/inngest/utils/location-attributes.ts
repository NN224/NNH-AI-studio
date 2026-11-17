// lib/inngest/utils/location-attributes.ts
// Attributes and social links fetch for sync-locations, kept out of that
// oversized file.
import type { LocationAttribute } from "@/lib/db/schema";
import { ATTRIBUTE_TO_PLATFORM } from "@/lib/google/social-attributes";
import { googleFetch } from "@/lib/google/google-fetch";

interface FetchedAttributes {
  /** null when the fetch failed (429/500/throw): keep what is saved. */
  fetchedAttributes: LocationAttribute[] | null;
  socialProfiles: Record<string, string> | null;
  attributesSyncedAt: Date | null;
}

interface SyncLogger {
  info: (msg: string) => void;
  warn: (msg: string) => void;
}

function socialProfilesFrom(
  attributes: readonly unknown[],
): Record<string, string> | null {
  const profiles: Record<string, string> = {};
  for (const attr of attributes) {
    // Attribute ID from the name (e.g. "locations/123/attributes/url_facebook")
    const nameParts = ((attr as { name?: string }).name ?? "").split("/");
    const attrId = nameParts[nameParts.length - 1];
    const platformId: string | undefined = ATTRIBUTE_TO_PLATFORM[attrId];
    const uri = (attr as { uriValues?: Array<{ uri?: string }> }).uriValues?.[0]
      ?.uri;
    if (platformId !== undefined && uri !== undefined && uri !== "") {
      profiles[platformId] = uri;
    }
  }
  return Object.keys(profiles).length > 0 ? profiles : null;
}

/** Fetches a location's attributes and the social links among them. */
export async function fetchLocationAttributes(
  googleLocationId: string,
  title: string | null | undefined,
  accessToken: string,
  logger: SyncLogger,
): Promise<FetchedAttributes> {
  const failed = {
    fetchedAttributes: null,
    socialProfiles: null,
    attributesSyncedAt: null,
  };
  try {
    const attributesUrl = `https://mybusinessbusinessinformation.googleapis.com/v1/${googleLocationId}/attributes`;
    const attrResponse = await googleFetch(attributesUrl, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    if (!attrResponse.ok) return failed;

    const attrData = (await attrResponse.json()) as { attributes?: unknown[] };
    const attributes = Array.isArray(attrData.attributes)
      ? attrData.attributes
      : [];
    const socialProfiles = socialProfilesFrom(attributes);
    if (socialProfiles !== null) {
      logger.info(
        `Fetched ${Object.keys(socialProfiles).length} social profiles for ${title}`,
      );
    }
    return {
      fetchedAttributes: attributes as LocationAttribute[],
      socialProfiles,
      attributesSyncedAt: new Date(),
    };
  } catch (socialError) {
    logger.warn(
      `Failed to fetch social profiles for ${googleLocationId}: ${socialError}`,
    );
    return failed;
  }
}
