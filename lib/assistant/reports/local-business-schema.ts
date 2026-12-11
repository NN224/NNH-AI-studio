// lib/assistant/reports/local-business-schema.ts
// LocalBusiness JSON-LD for the owner's website, built from the synced location row. No AI call.
import { websiteWithoutTracking } from "@/lib/listings/details";
import { openingHoursSpecs, specialHoursSpecs } from "./schema-hours";
import { schemaTypes } from "./schema-type";
import { internationalPhone } from "./schema-phone";
import { schemaIssues, usedSourceFields } from "./schema-checks";
import type { SchemaReportContent } from "./types";

/** Location row fields; jsonb columns arrive as unknown and are narrowed here. */
export interface LocalBusinessSource {
  locationName: string | null;
  description: string | null;
  websiteUrl: string | null;
  phone: string | null;
  /** "gcid:night_club" as stored by the sync ("categories/" already stripped). */
  primaryCategoryId: string | null;
  additionalCategoryIds: string[];
  address: unknown;
  serviceArea: unknown;
  latitude: string | null;
  longitude: string | null;
  regularHours: unknown;
  specialHours: unknown;
  coverUrl: string | null;
  logoUrl: string | null;
  socialProfiles: unknown;
  metadata: unknown;
  isLiveOnGoogle: boolean;
  lastSyncAt: Date | null;
}

type Json = Record<string, unknown>;

// The sync writes this when Google returns no title; it is not a name.
const NAME_PLACEHOLDER = "Unnamed Location";

const isObject = (value: unknown): value is Json =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const text = (value: unknown): string =>
  typeof value === "string" ? value.trim() : "";

const isWebUrl = (value: string): boolean =>
  URL.canParse(value) && /^https?:$/.test(new URL(value).protocol);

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

/** Google's service-area business with the address hidden from customers. */
const isAddressHidden = (serviceArea: unknown): boolean =>
  isObject(serviceArea) && serviceArea.businessType === "CUSTOMER_LOCATION_ONLY";

function areaServed(serviceArea: unknown): string[] {
  const places = isObject(serviceArea) ? serviceArea.places : null;
  const infos = isObject(places) ? places.placeInfos : null;
  return Array.isArray(infos)
    ? infos.map((info) => text(isObject(info) ? info.placeName : null)).filter(Boolean)
    : [];
}

function socialLinks(socialProfiles: unknown): string[] {
  if (!isObject(socialProfiles)) return [];
  // A WhatsApp chat link is a way to contact the business, not a profile of it.
  return Object.values(socialProfiles)
    .map(text)
    .filter(isWebUrl)
    .filter((url) => !/^https?:\/\/(wa\.me|api\.whatsapp\.com)\//i.test(url));
}

/** The site address as a full URL; a bare domain keeps its trailing slash, like the site's canonical. */
function website(value: string | null): string {
  const cleaned = websiteWithoutTracking(text(value));
  return isWebUrl(cleaned) ? new URL(cleaned).href : "";
}

function regionCode(address: unknown, serviceArea: unknown): string | null {
  const fromAddress = isObject(address) ? text(address.regionCode) : "";
  const fromArea = isObject(serviceArea) ? text(serviceArea.regionCode) : "";
  return fromAddress || fromArea || null;
}

const openStatus = (metadata: unknown): string | null =>
  isObject(metadata) && typeof metadata.openStatus === "string"
    ? metadata.openStatus
    : null;

/** The venue's #fragment: the owner's club template uses #nightclub, other businesses #business. */
const venueFragment = (types: string | string[]): string =>
  [types].flat().includes("NightClub") ? "nightclub" : "business";

function entityFields(
  source: LocalBusinessSource,
  today: Date,
  hidden: boolean,
  fragment: string,
): Json {
  const metadata = isObject(source.metadata) ? source.metadata : {};
  const url = website(source.websiteUrl);
  const logo = text(source.logoUrl);
  const images = [...new Set([text(source.coverUrl), logo])].filter(isWebUrl);
  const hours = [
    ...openingHoursSpecs(source.regularHours),
    ...specialHoursSpecs(source.specialHours, today),
  ];
  const served = areaServed(source.serviceArea);
  const sameAs = socialLinks(source.socialProfiles);
  const mapUrl = text(metadata.mapsUri);
  const name = text(source.locationName);
  return {
    "@id": url === "" ? "" : `${new URL(url).origin}/#${fragment}`,
    name: name === NAME_PLACEHOLDER ? "" : name,
    description: text(source.description),
    url,
    logo: isWebUrl(logo) ? logo : "",
    // A hidden address stays hidden: the sync may still hold an old address and Places coordinates.
    address: hidden ? null : postalAddress(source.address),
    geo: hidden ? null : coordinates(source.latitude, source.longitude),
    areaServed: served.length > 0 ? served : null,
    openingHoursSpecification: hours.length > 0 ? hours : null,
    image: images.length > 0 ? images : null,
    sameAs: sameAs.length > 0 ? sameAs : null,
    hasMap: isWebUrl(mapUrl) ? mapUrl : "",
    // No aggregateRating or review: Google treats self-serving review markup on LocalBusiness as ineligible.
  };
}

/** JSON-LD for the website's home page, with what it lacks and which profile details it used. */
export function buildLocalBusinessSchema(
  source: LocalBusinessSource,
  today: Date = new Date(),
): SchemaReportContent {
  const addressHidden = isAddressHidden(source.serviceArea);
  const phone = internationalPhone(
    source.phone,
    regionCode(source.address, source.serviceArea),
  );
  const types = schemaTypes(source.primaryCategoryId, source.additionalCategoryIds);
  const fields = {
    ...entityFields(source, today, addressHidden, venueFragment(types)),
    telephone: phone.value,
  };
  const jsonLd: Json = {
    "@context": "https://schema.org",
    "@type": types,
    ...Object.fromEntries(
      Object.entries(fields).filter(([, value]) => value !== "" && value !== null),
    ),
  };
  return {
    jsonLd,
    missing: [],
    issues: schemaIssues({
      jsonLd,
      addressHidden,
      phoneInternational: phone.international,
      isLiveOnGoogle: source.isLiveOnGoogle,
      openStatus: openStatus(source.metadata),
    }),
    used: usedSourceFields(jsonLd),
    addressHidden,
    sourceSyncedAt: source.lastSyncAt?.toISOString() ?? null,
  };
}

const KEY_ORDER = [
  "@context",
  "@type",
  "@id",
  "name",
  "description",
  "url",
  "logo",
  "telephone",
  "contactPoint",
  "address",
  "geo",
  "areaServed",
  "openingHoursSpecification",
  "image",
  "sameAs",
  "hasMap",
  "parentOrganization",
  "publisher",
];

const orderKeys = (node: Record<string, unknown>): Record<string, unknown> =>
  Object.fromEntries(
    [...new Set([...KEY_ORDER, ...Object.keys(node)])]
      .filter((key) => key in node)
      .map((key) => [key, node[key]]),
  );

/** The tag to paste in <head>; "<" is escaped so no value can close the script early. */
export function jsonLdScriptTag(jsonLd: Record<string, unknown>): string {
  // Postgres jsonb does not keep key order, so the reading order is restored here.
  const graph = jsonLd["@graph"];
  const ordered = orderKeys(
    Array.isArray(graph)
      ? { ...jsonLd, "@graph": graph.map((node) => (isObject(node) ? orderKeys(node) : node)) }
      : jsonLd,
  );
  const json = JSON.stringify(ordered, null, 2).replace(/</g, "\\u003c");
  return `<script type="application/ld+json">\n${json}\n</script>`;
}
