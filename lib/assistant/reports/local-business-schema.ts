// lib/assistant/reports/local-business-schema.ts
// LocalBusiness JSON-LD for the owner's website, built from the synced location row. No AI call.
import { websiteWithoutTracking } from "@/lib/listings/details";
import type { SchemaMissingKey } from "./types";

/** Location row fields; jsonb columns arrive as unknown and are narrowed here. */
export interface LocalBusinessSource {
  locationName: string | null;
  description: string | null;
  websiteUrl: string | null;
  phone: string | null;
  /** "gcid:night_club" as stored by the sync ("categories/" already stripped). */
  primaryCategoryId: string | null;
  address: unknown;
  latitude: string | null;
  longitude: string | null;
  regularHours: unknown;
  coverUrl: string | null;
  logoUrl: string | null;
  socialProfiles: unknown;
  metadata: unknown;
}

interface LocalBusinessSchema {
  jsonLd: Record<string, unknown>;
  missing: SchemaMissingKey[];
}

type Json = Record<string, unknown>;

const EXACT_TYPES: Record<string, string> = {
  night_club: "NightClub",
  dance_club: "NightClub",
  disco_club: "NightClub",
  bar: "BarOrPub",
  pub: "BarOrPub",
  cocktail_bar: "BarOrPub",
  lounge: "BarOrPub",
  wine_bar: "BarOrPub",
  sports_bar: "BarOrPub",
  hookah_bar: "BarOrPub",
  restaurant: "Restaurant",
  cafe: "CafeOrCoffeeShop",
  coffee_shop: "CafeOrCoffeeShop",
  bakery: "Bakery",
  beauty_salon: "BeautySalon",
  hair_salon: "HairSalon",
  barber_shop: "HairSalon",
  nail_salon: "NailSalon",
  spa: "DaySpa",
  day_spa: "DaySpa",
  gym: "ExerciseGym",
  fitness_center: "ExerciseGym",
  hotel: "Hotel",
  dentist: "Dentist",
};

const DAYS: Record<string, string> = {
  MONDAY: "Monday",
  TUESDAY: "Tuesday",
  WEDNESDAY: "Wednesday",
  THURSDAY: "Thursday",
  FRIDAY: "Friday",
  SATURDAY: "Saturday",
  SUNDAY: "Sunday",
};

const isObject = (value: unknown): value is Json =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const text = (value: unknown): string =>
  typeof value === "string" ? value.trim() : "";

const isWebUrl = (value: string): boolean =>
  URL.canParse(value) && /^https?:$/.test(new URL(value).protocol);

/** The most specific schema.org type for a Google category id; LocalBusiness otherwise. */
export function schemaTypeForCategory(categoryId: string | null): string {
  const id = text(categoryId)
    .replace(/^categories\//, "")
    .replace(/^gcid:/, "");
  if (EXACT_TYPES[id] !== undefined) return EXACT_TYPES[id];
  return id.endsWith("_restaurant") ? "Restaurant" : "LocalBusiness";
}

function postalAddress(address: unknown): Json | null {
  if (!isObject(address)) return null;
  const lines = Array.isArray(address.addressLines)
    ? address.addressLines.map(text).filter((line) => line !== "")
    : [];
  const fields: Json = {
    streetAddress: lines.join(", "),
    addressLocality: text(address.locality),
    addressRegion: text(address.administrativeArea),
    postalCode: text(address.postalCode),
    addressCountry: text(address.regionCode),
  };
  const filled = Object.entries(fields).filter(([, value]) => value !== "");
  return filled.length > 0
    ? { "@type": "PostalAddress", ...Object.fromEntries(filled) }
    : null;
}

function coordinates(
  latitude: string | null,
  longitude: string | null,
): Json | null {
  const lat = text(latitude) === "" ? NaN : Number(latitude);
  const lng = text(longitude) === "" ? NaN : Number(longitude);
  return Number.isFinite(lat) && Number.isFinite(lng)
    ? { "@type": "GeoCoordinates", latitude: lat, longitude: lng }
    : null;
}

/** Google's TimeOfDay as HH:MM; a missing field is 0, as Google omits zeros. */
function clock(time: unknown): { hours: number; minutes: number } {
  const value = isObject(time) ? time : {};
  const hours = typeof value.hours === "number" ? value.hours : 0;
  const minutes = typeof value.minutes === "number" ? value.minutes : 0;
  return { hours, minutes };
}

const pad = (n: number): string => String(n).padStart(2, "0");

function openingSpec(period: unknown): Json | null {
  if (!isObject(period)) return null;
  const day = DAYS[text(period.openDay)];
  if (day === undefined) return null;
  const open = clock(period.openTime);
  const close = clock(period.closeTime);
  const closesAtMidnight = close.hours === 0 && close.minutes === 0;
  const allDay =
    open.hours === 0 &&
    open.minutes === 0 &&
    (close.hours >= 24 ||
      (closesAtMidnight && period.closeDay !== period.openDay));
  // Past midnight stays one specification on the opening day: closes < opens means next day.
  const closes =
    allDay || close.hours >= 24
      ? "23:59"
      : `${pad(close.hours)}:${pad(close.minutes)}`;
  return {
    "@type": "OpeningHoursSpecification",
    dayOfWeek: day,
    opens: `${pad(open.hours)}:${pad(open.minutes)}`,
    closes,
  };
}

function openingHours(regularHours: unknown): Json[] {
  const periods = isObject(regularHours) ? regularHours.periods : null;
  if (!Array.isArray(periods)) return [];
  return periods.map(openingSpec).filter((spec): spec is Json => spec !== null);
}

function socialLinks(socialProfiles: unknown): string[] {
  if (!isObject(socialProfiles)) return [];
  // A WhatsApp chat link is a way to contact the business, not a profile of it.
  return Object.values(socialProfiles)
    .map(text)
    .filter(isWebUrl)
    .filter((url) => !/^https?:\/\/(wa\.me|api\.whatsapp\.com)\//i.test(url));
}

function website(value: string | null): string {
  const cleaned = websiteWithoutTracking(text(value));
  return isWebUrl(cleaned) ? cleaned : "";
}

/** JSON-LD for the website's home page, plus the recommended fields the profile lacks. */
export function buildLocalBusinessSchema(
  source: LocalBusinessSource,
): LocalBusinessSchema {
  const metadata = isObject(source.metadata) ? source.metadata : {};
  const address = postalAddress(source.address);
  const geo = coordinates(source.latitude, source.longitude);
  const hours = openingHours(source.regularHours);
  const images = [
    ...new Set([text(source.coverUrl), text(source.logoUrl)]),
  ].filter(isWebUrl);
  const sameAs = socialLinks(source.socialProfiles);
  const mapUrl = text(metadata.mapsUri);
  const fields: Record<string, unknown> = {
    name: text(source.locationName),
    description: text(source.description),
    url: website(source.websiteUrl),
    telephone: text(source.phone),
    address,
    geo,
    openingHoursSpecification: hours.length > 0 ? hours : null,
    image: images.length > 0 ? images : null,
    sameAs: sameAs.length > 0 ? sameAs : null,
    hasMap: isWebUrl(mapUrl) ? mapUrl : "",
    // No aggregateRating or review: Google treats self-serving review markup on LocalBusiness as ineligible.
  };
  const filled = Object.entries(fields).filter(
    ([, value]) => value !== "" && value !== null,
  );
  const has = (key: string): boolean => filled.some(([name]) => name === key);
  const checks: Array<[SchemaMissingKey, string]> = [
    ["address", "address"],
    ["phone", "telephone"],
    ["website", "url"],
    ["hours", "openingHoursSpecification"],
    ["geo", "geo"],
    ["description", "description"],
    ["image", "image"],
  ];
  return {
    jsonLd: {
      "@context": "https://schema.org",
      "@type": schemaTypeForCategory(source.primaryCategoryId),
      ...Object.fromEntries(filled),
    },
    missing: checks
      .filter(([, key]) => !has(key))
      .map(([missingKey]) => missingKey),
  };
}

const KEY_ORDER = [
  "@context",
  "@type",
  "name",
  "description",
  "url",
  "telephone",
  "address",
  "geo",
  "openingHoursSpecification",
  "image",
  "sameAs",
  "hasMap",
];

/** The tag to paste in <head>; "<" is escaped so no value can close the script early. */
export function jsonLdScriptTag(jsonLd: Record<string, unknown>): string {
  // Postgres jsonb does not keep key order, so the reading order is restored here.
  const ordered = Object.fromEntries(
    [...new Set([...KEY_ORDER, ...Object.keys(jsonLd)])]
      .filter((key) => key in jsonLd)
      .map((key) => [key, jsonLd[key]]),
  );
  const json = JSON.stringify(ordered, null, 2).replace(/</g, "\\u003c");
  return `<script type="application/ld+json">\n${json}\n</script>`;
}
