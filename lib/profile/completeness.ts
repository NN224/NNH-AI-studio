// lib/profile/completeness.ts
// The ONE profile completeness model: a single percentage and an ordered list of gaps,
// computed from the location's real profile data only (no reviews or posts signals).
//
// Weighting (each check earns weight x fraction; percentage = earned / applicable weight):
//   primary category 10, hours 10, description 14 (short = half), phone 8, website 8,
//   address 8 (or service area for a business with no storefront), photos 8 (1-4 = half),
//   social 6 (venue networks only; 1 = half), attributes 6, name 5, additional categories 4,
//   logo 4, cover 4, menu link 3 (only for food and drink categories).
// "important" gaps are what stops customers from finding or contacting the business;
// the rest are "suggested". Both lower the percentage; only important ones count as "needs you".
//
// shortcut: photo recency is skipped (media.created_at is our sync time, not Google's upload
// time) and unset attributes cannot be counted here (Google's catalogue is fetched in the
// editor), so attributes only check that some are set.

export type ProfileField =
  | "name"
  | "category"
  | "hours"
  | "address"
  | "phone"
  | "website"
  | "description"
  | "attributes"
  | "photos"
  | "cover"
  | "logo"
  | "social";

export type GapSeverity = "important" | "suggested";

export interface ProfileGap {
  id: string;
  severity: GapSeverity;
  /** Which part of the profile (and which editor) fixes it. */
  field: ProfileField;
  /** i18n key (profile_page namespace) of the one-line reason. */
  why: string;
}

export interface ProfileCompleteness {
  percentage: number;
  /** Important first, then suggested; heavier first inside each. */
  gaps: ProfileGap[];
  importantCount: number;
  /** Checks that are fully earned (ids). */
  done: string[];
}

interface AttributeLike {
  name: string;
  values?: readonly unknown[] | null;
  repeatedEnumValue?: { setValues?: readonly string[] | null } | null;
  uriValues?: ReadonlyArray<{ uri?: string | null }> | null;
}

export interface CompletenessInput {
  locationName: string | null;
  primaryCategory: string | null;
  primaryCategoryId: string | null;
  additionalCategories: readonly unknown[] | null;
  phone: string | null;
  websiteUrl: string | null;
  description: string | null;
  address: {
    addressLines?: readonly string[] | null;
    locality?: string | null;
  } | null;
  serviceArea: {
    businessType?: string | null;
    places?: {
      places?: readonly unknown[] | null;
      placeInfos?: readonly unknown[] | null;
    } | null;
  } | null;
  regularHours: { periods?: readonly unknown[] | null } | null;
  socialProfiles: Record<string, string | null | undefined> | null;
  attributes: readonly AttributeLike[] | null;
  hasLogo: boolean;
  hasCover: boolean;
  /** Gallery photos, excluding logo and cover. */
  photoCount: number;
}

export const VENUE_SOCIALS = [
  "instagram",
  "facebook",
  "whatsapp",
  "tiktok",
] as const;
const SOCIAL_ATTRIBUTE =
  /url_(facebook|instagram|twitter|youtube|linkedin|tiktok|pinterest|whatsapp)$/;
const MENU_CATEGORY =
  /restaurant|cafe|coffee|night_?club|lounge|bakery|pizza|grill|diner|food|shisha|hookah|(^|[^a-z])(bar|pub)([^a-z]|$)|مطعم|مقهى|ملهى|بار/i;
const DESCRIPTION_SHORT_BELOW = 250;
const PHOTOS_FULL_AT = 5;

const filled = (value: string | null | undefined): boolean =>
  (value ?? "").trim() !== "";

function isAttributeSet(a: AttributeLike): boolean {
  return (
    (a.values?.length ?? 0) > 0 ||
    (a.repeatedEnumValue?.setValues?.length ?? 0) > 0 ||
    (a.uriValues ?? []).some((u) => filled(u.uri))
  );
}

/** Attributes the owner set, not counting the social links (those have their own check). */
export function countSetAttributes(
  attributes: readonly AttributeLike[] | null,
): number {
  return (attributes ?? []).filter(
    (a) => !SOCIAL_ATTRIBUTE.test(a.name) && isAttributeSet(a),
  ).length;
}

interface Check {
  id: string;
  weight: number;
  /** 0 to 1. */
  earned: number;
  gap?: Omit<ProfileGap, "why">;
}

function placeCount(area: CompletenessInput["serviceArea"]): number {
  return (area?.places?.places ?? area?.places?.placeInfos ?? []).length;
}

function placeChecks(input: CompletenessInput): Check[] {
  const serviceOnly =
    input.serviceArea?.businessType === "CUSTOMER_LOCATION_ONLY";
  if (serviceOnly) {
    const ok = placeCount(input.serviceArea) > 0;
    return [
      {
        id: "service_area",
        weight: 8,
        earned: ok ? 1 : 0,
        gap: { id: "service_area", severity: "important", field: "address" },
      },
    ];
  }
  const ok =
    (input.address?.addressLines?.length ?? 0) > 0 ||
    filled(input.address?.locality);
  return [
    {
      id: "address",
      weight: 8,
      earned: ok ? 1 : 0,
      gap: { id: "address", severity: "important", field: "address" },
    },
  ];
}

function descriptionCheck(description: string | null): Check {
  const length = (description ?? "").trim().length;
  if (length === 0) {
    return {
      id: "description",
      weight: 14,
      earned: 0,
      gap: { id: "description", severity: "important", field: "description" },
    };
  }
  if (length < DESCRIPTION_SHORT_BELOW) {
    return {
      id: "description",
      weight: 14,
      earned: 0.5,
      gap: {
        id: "description_short",
        severity: "suggested",
        field: "description",
      },
    };
  }
  return { id: "description", weight: 14, earned: 1 };
}

function stepped(count: number, full: number): number {
  return count >= full ? 1 : count > 0 ? 0.5 : 0;
}

function mediaChecks(input: CompletenessInput): Check[] {
  const photos = stepped(input.photoCount, PHOTOS_FULL_AT);
  return [
    {
      id: "logo",
      weight: 4,
      earned: input.hasLogo ? 1 : 0,
      gap: { id: "logo", severity: "suggested", field: "logo" },
    },
    {
      id: "cover",
      weight: 4,
      earned: input.hasCover ? 1 : 0,
      gap: { id: "cover", severity: "suggested", field: "cover" },
    },
    {
      id: "photos",
      weight: 8,
      earned: photos,
      gap: {
        id: photos === 0 ? "photos" : "photos_few",
        severity: photos === 0 ? "important" : "suggested",
        field: "photos",
      },
    },
  ];
}

function buildChecks(input: CompletenessInput): Check[] {
  const social = VENUE_SOCIALS.filter((k) =>
    filled(input.socialProfiles?.[k]),
  ).length;
  const menuSet = (input.attributes ?? []).some(
    (a) => a.name.endsWith("url_menu") && isAttributeSet(a),
  );
  const wantsMenu = MENU_CATEGORY.test(
    `${input.primaryCategoryId ?? ""} ${input.primaryCategory ?? ""}`,
  );
  const simple = (
    id: string,
    weight: number,
    ok: boolean,
    severity: GapSeverity,
    field: ProfileField,
  ): Check => ({
    id,
    weight,
    earned: ok ? 1 : 0,
    gap: { id, severity, field },
  });
  return [
    { id: "name", weight: 5, earned: filled(input.locationName) ? 1 : 0 },
    simple(
      "primary_category",
      10,
      filled(input.primaryCategory),
      "important",
      "category",
    ),
    simple(
      "additional_categories",
      4,
      (input.additionalCategories?.length ?? 0) > 0,
      "suggested",
      "category",
    ),
    simple("phone", 8, filled(input.phone), "important", "phone"),
    simple("website", 8, filled(input.websiteUrl), "important", "website"),
    ...(wantsMenu
      ? [simple("menu_link", 3, menuSet, "suggested", "attributes")]
      : []),
    simple(
      "hours",
      10,
      (input.regularHours?.periods?.length ?? 0) > 0,
      "important",
      "hours",
    ),
    descriptionCheck(input.description),
    ...placeChecks(input),
    ...mediaChecks(input),
    {
      id: "social",
      weight: 6,
      earned: stepped(social, 2),
      gap: { id: "social", severity: "suggested", field: "social" },
    },
    simple(
      "attributes",
      6,
      countSetAttributes(input.attributes) > 0,
      "suggested",
      "attributes",
    ),
  ];
}

export function computeCompleteness(
  input: CompletenessInput,
): ProfileCompleteness {
  const checks = buildChecks(input);
  const total = checks.reduce((sum, c) => sum + c.weight, 0);
  const earned = checks.reduce((sum, c) => sum + c.weight * c.earned, 0);
  const open = checks.filter((c) => c.earned < 1 && c.gap !== undefined);
  const rank = (c: Check): number => (c.gap?.severity === "important" ? 0 : 1);
  const gaps = [...open]
    .sort((a, b) => rank(a) - rank(b) || b.weight - a.weight)
    .map((c) => ({
      ...(c.gap as Omit<ProfileGap, "why">),
      why: `gaps.${c.gap?.id}.why`,
    }));
  return {
    percentage: Math.round((earned / total) * 100),
    gaps,
    importantCount: gaps.filter((g) => g.severity === "important").length,
    done: checks.filter((c) => c.earned >= 1).map((c) => c.id),
  };
}

export interface MediaFacts {
  logoUrl: string | null;
  coverUrl: string | null;
  /** Gallery photos, excluding logo, cover and profile images. */
  photoCount: number;
}

/** The location columns the model reads; the list, detail and chat loaders all satisfy it. */
type CompletenessRow = Omit<
  CompletenessInput,
  "hasLogo" | "hasCover" | "photoCount" | "socialProfiles"
> & {
  socialProfiles: object | null;
  logoUrl: string | null;
  coverUrl: string | null;
  metadata: { logoUrl?: string | null; coverUrl?: string | null } | null;
};

/** Same fallback as the Overview cover: a synced media row first, then the location columns. */
export function completenessOf(
  row: CompletenessRow,
  facts: MediaFacts,
): ProfileCompleteness {
  const has = (...urls: Array<string | null | undefined>): boolean =>
    urls.some((u) => filled(u));
  return computeCompleteness({
    ...row,
    socialProfiles: row.socialProfiles as CompletenessInput["socialProfiles"],
    hasLogo: has(facts.logoUrl, row.logoUrl, row.metadata?.logoUrl),
    hasCover: has(facts.coverUrl, row.coverUrl, row.metadata?.coverUrl),
    photoCount: facts.photoCount,
  });
}
