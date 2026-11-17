// lib/listings/details.ts
// The business details a venue owner copies into other platforms, from the synced location row.
import type { LocationAddress } from "@/lib/types/location";

export type ListingDetailField =
  | "name"
  | "address"
  | "phone"
  | "website"
  | "category"
  | "description";

export interface ListingDetail {
  field: ListingDetailField;
  value: string;
}

interface ListingDetailsSource {
  locationName: string | null;
  address: LocationAddress | null;
  phone: string | null;
  websiteUrl: string | null;
  primaryCategory: string | null;
  description: string | null;
}

const clean = (value: string | null | undefined): string =>
  (value ?? "").trim();

function addressLine(address: LocationAddress | null): string {
  return [
    ...(address?.addressLines ?? []),
    address?.locality,
    address?.administrativeArea,
    address?.postalCode,
  ]
    .map(clean)
    .filter((part) => part !== "")
    .join(", ");
}

/** The profile's website without the utm_* tags that belong to its Google link only. */
export function websiteWithoutTracking(value: string): string {
  if (!URL.canParse(value)) return value;
  const url = new URL(value);
  [...url.searchParams.keys()]
    .filter((key) => key.toLowerCase().startsWith("utm_"))
    .forEach((key) => url.searchParams.delete(key));
  // Keep a bare domain bare: "https://example.com/?utm=x" should not end in "/?".
  return url.search === "" && url.pathname === "/" && url.hash === ""
    ? url.origin
    : url.toString();
}

/** Every field the location has, in a fixed order; blank fields are skipped. */
export function listingDetails(source: ListingDetailsSource): ListingDetail[] {
  const all: ListingDetail[] = [
    { field: "name", value: clean(source.locationName) },
    { field: "address", value: addressLine(source.address) },
    { field: "phone", value: clean(source.phone) },
    {
      field: "website",
      value: websiteWithoutTracking(clean(source.websiteUrl)),
    },
    { field: "category", value: clean(source.primaryCategory) },
    { field: "description", value: clean(source.description) },
  ];
  return all.filter((detail) => detail.value !== "");
}
