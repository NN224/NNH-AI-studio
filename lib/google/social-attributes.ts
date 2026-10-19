/**
 * Google Business Profile Social Attributes Mapping and Patch Builder
 *
 * Handles conversion between internal social profile records and Google's
 * Business Information Attributes API (url_facebook, url_instagram, etc.).
 */

export const SOCIAL_ATTRIBUTE_IDS = {
  facebook: "url_facebook",
  instagram: "url_instagram",
  linkedin: "url_linkedin",
  twitter: "url_twitter",
  youtube: "url_youtube",
  tiktok: "url_tiktok",
  pinterest: "url_pinterest",
  whatsapp: "url_whatsapp",
} as const;

export type SupportedSocialPlatform = keyof typeof SOCIAL_ATTRIBUTE_IDS;

/**
 * Inverse mapping of Google Business Profile attribute IDs to internal platform keys.
 */
export const ATTRIBUTE_TO_PLATFORM: Readonly<
  Record<string, SupportedSocialPlatform>
> = Object.freeze(
  Object.fromEntries(
    Object.entries(SOCIAL_ATTRIBUTE_IDS).map(([platform, attrId]) => [
      attrId,
      platform as SupportedSocialPlatform,
    ]),
  ),
);

export interface SocialAttributeItem {
  name: string;
  uriValues: Array<{ uri: string }>;
}

export interface SocialAttributesBody {
  name: string;
  attributes: SocialAttributeItem[];
}

export interface SocialAttributesPatch {
  attributeMask: string;
  body: SocialAttributesBody;
}

/**
 * Validates whether a given string is a valid HTTP or HTTPS URL.
 */
function isValidHttpUrl(urlString: string): boolean {
  try {
    const url = new URL(urlString);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

/**
 * Builds the attributeMask and request body for PATCHing social profile attributes to Google.
 *
 * - The attributeMask contains only supported platforms present as keys in the input, so a
 *   key with an empty value is cleared on Google. Platforms the category may not support
 *   are never sent, which would otherwise fail the whole PATCH.
 * - The body contains only platforms with non-empty, valid http(s) URLs (trimmed; accepting https://wa.me/... for whatsapp).
 * - Unknown platform keys are ignored.
 */
export function buildSocialAttributesPatch(
  googleLocationId: string,
  socialProfiles: Record<string, string | null | undefined> | null | undefined,
): SocialAttributesPatch {
  const attributeMask = Object.entries(SOCIAL_ATTRIBUTE_IDS)
    .filter(
      ([platform]) =>
        socialProfiles !== null &&
        socialProfiles !== undefined &&
        Object.prototype.hasOwnProperty.call(socialProfiles, platform),
    )
    .map(([, attrId]) => `attributes/${attrId}`)
    .join(",");

  const attributes: SocialAttributeItem[] = [];

  for (const [platform, attrId] of Object.entries(SOCIAL_ATTRIBUTE_IDS)) {
    const rawUrl = socialProfiles?.[platform];
    if (typeof rawUrl !== "string") continue;

    const trimmedUrl = rawUrl.trim();
    if (!trimmedUrl) continue;

    if (!isValidHttpUrl(trimmedUrl)) continue;

    attributes.push({
      name: `attributes/${attrId}`,
      uriValues: [{ uri: trimmedUrl }],
    });
  }

  return {
    attributeMask,
    body: {
      name: `${googleLocationId}/attributes`,
      attributes,
    },
  };
}
