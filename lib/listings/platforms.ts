// lib/listings/platforms.ts
// The platforms beyond Google a venue can be listed on (Listings tab). Pure: no I/O.

export const LISTING_PLATFORM_IDS = [
  "apple",
  "bing",
  "facebook",
  "instagram",
  "tripadvisor",
  "foursquare",
  "twogis",
  "fresha",
] as const;

export type ListingPlatformId = (typeof LISTING_PLATFORM_IDS)[number];

export interface ListingPlatform {
  id: ListingPlatformId;
  name: string;
  /** The platform's own logo in public/platforms. */
  logo: string;
  /** A full app icon fills the tile; a bare mark sits centred in it. */
  logoFillsTile: boolean;
  url: string;
  /** Message key under `listings.why`. */
  whyKey: ListingPlatformId;
  /** The URL is a help article (the flow lives in a mobile app), not an add page. */
  isGuide: boolean;
  /** Shown only for these business types; null = every type. */
  onlyFor: readonly string[] | null;
}

// 2GIS and Fresha publish app icons (PNG); the others are single-colour marks (SVG).
const APP_ICON_IDS: ReadonlySet<ListingPlatformId> = new Set([
  "twogis",
  "fresha",
]);

const platform = (
  id: ListingPlatformId,
  name: string,
  url: string,
  extra: Partial<Pick<ListingPlatform, "isGuide" | "onlyFor">> = {},
): ListingPlatform => ({
  id,
  name,
  logo: `/platforms/${id}.${APP_ICON_IDS.has(id) ? "png" : "svg"}`,
  logoFillsTile: APP_ICON_IDS.has(id),
  url,
  whyKey: id,
  isGuide: extra.isGuide ?? false,
  onlyFor: extra.onlyFor ?? null,
});

export const LISTING_PLATFORMS: readonly ListingPlatform[] = [
  platform("apple", "Apple Business", "https://business.apple.com/signup"),
  platform("bing", "Bing Places", "https://www.bing.com/forbusiness/"),
  // Meta's own guide: the direct create-page URL does not open for every account.
  platform(
    "facebook",
    "Facebook",
    "https://www.facebook.com/business/help/473994396650734",
    { isGuide: true },
  ),
  platform(
    "instagram",
    "Instagram",
    "https://www.facebook.com/business/help/502981923235522",
    { isGuide: true },
  ),
  platform("tripadvisor", "Tripadvisor", "https://www.tripadvisor.com/Owners"),
  platform("foursquare", "Foursquare", "https://business.foursquare.com/"),
  platform("twogis", "2GIS", "https://account.2gis.com/"),
  // Salon types come from decideBusinessType (lib/business-dna/business-type.ts).
  platform("fresha", "Fresha", "https://www.fresha.com/for-business", {
    onlyFor: ["beauty_salon"],
  }),
];

/** The platforms for a location's business type (from decideBusinessType). */
export function platformsFor(
  businessType: string | null,
): readonly ListingPlatform[] {
  return LISTING_PLATFORMS.filter(
    (p) =>
      p.onlyFor === null ||
      (businessType !== null && p.onlyFor.includes(businessType)),
  );
}

interface ListingProgress {
  done: number;
  total: number;
}

export function listingProgress(
  platforms: readonly ListingPlatform[],
  doneIds: readonly string[],
): ListingProgress {
  const done = new Set(doneIds);
  return {
    done: platforms.filter((p) => done.has(p.id)).length,
    total: platforms.length,
  };
}

type NormalizedListingUrl =
  | { ok: true; url: string | null }
  | { ok: false; error: "invalid_url" };

/** A trimmed http(s) link, null for empty input; anything else is rejected. */
export function normalizeListingUrl(
  input: string | null | undefined,
): NormalizedListingUrl {
  const trimmed = (input ?? "").trim();
  if (trimmed === "") return { ok: true, url: null };
  if (!URL.canParse(trimmed)) return { ok: false, error: "invalid_url" };
  const { protocol } = new URL(trimmed);
  return protocol === "https:" || protocol === "http:"
    ? { ok: true, url: trimmed }
    : { ok: false, error: "invalid_url" };
}
