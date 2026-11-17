// lib/google/demo-attributes-store.ts
// For the demo account, a location's attributes live only in our locations.attributes column:
// reading them returns that column and patching them writes it, the way Google would keep them.
// Reached only from googleFetch for requests carrying the demo token.
import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { locations, type LocationAttribute } from "@/lib/db/schema";
import { normalizeAttributeId } from "./attributes-patch";

const ATTRIBUTES_PATH = /^\/v1\/(locations\/[^/:]+)\/attributes$/;

function hasValue(attribute: Partial<LocationAttribute>): boolean {
  return (
    (attribute.values?.length ?? 0) > 0 ||
    (attribute.repeatedEnumValue?.setValues?.length ?? 0) > 0 ||
    (attribute.uriValues?.length ?? 0) > 0
  );
}

/**
 * Google's attribute PATCH semantics: every attribute in the mask is replaced by the one in
 * the body, or removed when the body sends it without a value. Returns a new array.
 */
export function mergeDemoAttributes(
  current: readonly LocationAttribute[],
  attributeMask: string,
  patched: ReadonlyArray<Partial<LocationAttribute> & { name: string }>,
): LocationAttribute[] {
  const masked = new Set(
    attributeMask
      .split(",")
      .filter((id) => id.trim() !== "")
      .map((id) => normalizeAttributeId(id.trim())),
  );
  const kept = current.filter((a) => !masked.has(normalizeAttributeId(a.name)));
  const added = patched
    .filter((a) => masked.has(normalizeAttributeId(a.name)) && hasValue(a))
    .map(
      (a) =>
        ({ ...a, name: normalizeAttributeId(a.name) }) as LocationAttribute,
    );
  return [...kept, ...added];
}

/** The stored answer for a demo location's attributes GET or PATCH; null for other URLs. */
export async function demoAttributesResponse(
  url: string,
  method: string,
  body: unknown,
): Promise<unknown> {
  const parsed = new URL(url);
  const match = ATTRIBUTES_PATH.exec(parsed.pathname);
  if (match === null) return null;
  const googleLocationId = match[1];

  const [row] = await db
    .select({ attributes: locations.attributes })
    .from(locations)
    .where(eq(locations.googleLocationId, googleLocationId))
    .limit(1);
  const current = row?.attributes ?? [];

  if (method.toUpperCase() !== "PATCH") {
    return { name: `${googleLocationId}/attributes`, attributes: current };
  }

  const patch = JSON.parse(typeof body === "string" ? body : "{}") as {
    attributes?: Array<Partial<LocationAttribute> & { name: string }>;
  };
  const merged = mergeDemoAttributes(
    current,
    parsed.searchParams.get("attributeMask") ?? "",
    patch.attributes ?? [],
  );
  await db
    .update(locations)
    .set({ attributes: merged, attributesSyncedAt: new Date() })
    .where(eq(locations.googleLocationId, googleLocationId));
  return { name: `${googleLocationId}/attributes`, attributes: merged };
}
