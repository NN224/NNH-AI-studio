// lib/assistant/reports/schema-checks.ts
// What the generated JSON-LD lacks or needs the owner to check, split into errors (Google's
// required LocalBusiness fields), warnings and notes, plus which profile details were used.
type Json = Record<string, unknown>;

/** Display order; errors, warnings and notes are each listed in this order. */
export const SCHEMA_ISSUE_KEYS = [
  "closed_permanently",
  "name_missing",
  "address_missing",
  "phone_missing",
  "phone_not_international",
  "website_missing",
  "hours_missing",
  "geo_missing",
  "geo_low_precision",
  "description_missing",
  "image_missing",
  "address_no_locality",
  "not_live",
  "closed_temporarily",
  "special_hours_on_page",
  "address_hidden",
  "generic_type",
  "name_check",
] as const;
export type SchemaIssueKey = (typeof SCHEMA_ISSUE_KEYS)[number];
export type SchemaIssueLevel = "error" | "warning" | "info";
export interface SchemaIssue {
  level: SchemaIssueLevel;
  key: SchemaIssueKey;
}

export const SCHEMA_SOURCE_FIELDS = [
  "name",
  "category",
  "address",
  "service_area",
  "phone",
  "website",
  "coordinates",
  "hours",
  "special_hours",
  "description",
  "images",
  "logo",
  "social_profiles",
  "map_link",
] as const;
export type SchemaSourceField = (typeof SCHEMA_SOURCE_FIELDS)[number];

interface SchemaCheckInput {
  jsonLd: Json;
  addressHidden: boolean;
  phoneInternational: boolean;
  isLiveOnGoogle: boolean;
  /** Google's openInfo.status as the sync stored it; null when not synced since. */
  openStatus: string | null;
}

const isObject = (value: unknown): value is Json =>
  typeof value === "object" && value !== null && !Array.isArray(value);

function present(value: unknown): boolean {
  if (typeof value === "string") return value.trim() !== "";
  if (Array.isArray(value)) return value.length > 0;
  return isObject(value);
}

function hoursEntries(jsonLd: Json): Json[] {
  const specs = jsonLd.openingHoursSpecification;
  return Array.isArray(specs) ? specs.filter(isObject) : [];
}

const hasRegularHours = (jsonLd: Json): boolean =>
  hoursEntries(jsonLd).some((spec) => spec.validFrom === undefined);
const hasSpecialHours = (jsonLd: Json): boolean =>
  hoursEntries(jsonLd).some((spec) => spec.validFrom !== undefined);

// Google asks for at least 5 decimal places.
const decimals = (value: unknown): number =>
  (String(value).split(".")[1] ?? "").length;

function lowPrecision(geo: unknown): boolean {
  if (!isObject(geo)) return false;
  return decimals(geo.latitude) < 5 || decimals(geo.longitude) < 5;
}

function levelledChecks(input: SchemaCheckInput): Array<[SchemaIssueLevel, SchemaIssueKey, boolean]> {
  const { jsonLd, addressHidden } = input;
  const has = (key: string): boolean => present(jsonLd[key]);
  return [
    ["error", "closed_permanently", input.openStatus === "CLOSED_PERMANENTLY"],
    ["error", "name_missing", !has("name")],
    ["error", "address_missing", !has("address") && !addressHidden],
    ["warning", "phone_missing", !has("telephone")],
    ["warning", "phone_not_international", has("telephone") && !input.phoneInternational],
    ["warning", "website_missing", !has("url")],
    ["warning", "hours_missing", !hasRegularHours(jsonLd)],
    ["warning", "geo_missing", !has("geo") && !addressHidden],
    ["warning", "geo_low_precision", lowPrecision(jsonLd.geo)],
    ["warning", "description_missing", !has("description")],
    ["warning", "image_missing", !has("image")],
    [
      "warning",
      "address_no_locality",
      isObject(jsonLd.address) && !present(jsonLd.address.addressLocality),
    ],
    ["warning", "not_live", !input.isLiveOnGoogle],
    ["warning", "closed_temporarily", input.openStatus === "CLOSED_TEMPORARILY"],
    ["warning", "special_hours_on_page", hasSpecialHours(jsonLd)],
    ["info", "address_hidden", addressHidden],
    ["info", "generic_type", jsonLd["@type"] === "LocalBusiness"],
    ["info", "name_check", has("name")],
  ];
}

const LEVEL_ORDER: SchemaIssueLevel[] = ["error", "warning", "info"];

export function schemaIssues(input: SchemaCheckInput): SchemaIssue[] {
  const raised = levelledChecks(input).filter(([, , applies]) => applies);
  return LEVEL_ORDER.flatMap((level) =>
    raised
      .filter(([issueLevel]) => issueLevel === level)
      .map(([, key]) => ({ level, key })),
  );
}

/** The profile details the code was built from, in display order. */
export function usedSourceFields(jsonLd: Json): SchemaSourceField[] {
  const has = (key: string): boolean => present(jsonLd[key]);
  const used: Record<SchemaSourceField, boolean> = {
    name: has("name"),
    category: true,
    address: has("address"),
    service_area: has("areaServed"),
    phone: has("telephone"),
    website: has("url"),
    coordinates: has("geo"),
    hours: hasRegularHours(jsonLd),
    special_hours: hasSpecialHours(jsonLd),
    description: has("description"),
    images: has("image"),
    logo: has("logo"),
    social_profiles: has("sameAs"),
    map_link: has("hasMap"),
  };
  return SCHEMA_SOURCE_FIELDS.filter((field) => used[field]);
}
