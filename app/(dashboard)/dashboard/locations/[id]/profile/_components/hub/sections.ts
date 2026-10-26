import type { ProfileField, ProfileGap } from "@/lib/profile/completeness";

export type SectionKey =
  | "basic-info"
  | "hours"
  | "description"
  | "location"
  | "branding"
  | "photos"
  | "social"
  | "attributes";

export const SECTION_ORDER: readonly SectionKey[] = [
  "basic-info",
  "hours",
  "description",
  "location",
  "branding",
  "photos",
  "social",
  "attributes",
];

/** Which existing editor a profile field opens. */
export const FIELD_SECTION: Readonly<Record<ProfileField, SectionKey>> = {
  name: "basic-info",
  category: "basic-info",
  phone: "basic-info",
  website: "basic-info",
  hours: "hours",
  description: "description",
  address: "location",
  cover: "branding",
  logo: "branding",
  photos: "photos",
  social: "social",
  attributes: "attributes",
};

/** Old deep links (#info, #photos, ...) still land on the matching row. */
export function sectionForHash(hash: string): SectionKey | null {
  const id = hash.replace(/^#/, "");
  if (id === "info") return "basic-info";
  return SECTION_ORDER.find((key) => key === id) ?? null;
}

/** How many open gaps each section's editor would fix. */
export function gapCounts(
  gaps: readonly ProfileGap[],
): Partial<Record<SectionKey, number>> {
  return gaps.reduce<Partial<Record<SectionKey, number>>>((acc, gap) => {
    const key = FIELD_SECTION[gap.field];
    return { ...acc, [key]: (acc[key] ?? 0) + 1 };
  }, {});
}
