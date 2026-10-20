import { parsePhoneNumberFromString, type CountryCode } from "libphonenumber-js";
import type { ProfileChanges } from "@/lib/profile/profile-changes-schema";
import { toGoogleServiceArea } from "@/lib/profile/service-area";
import { buildSocialAttributesPatch, SOCIAL_ATTRIBUTE_IDS } from "@/lib/google/social-attributes";

export interface LocationRowLike {
  googleLocationId: string;
  locationName?: string | null;
  phone?: string | null;
  websiteUrl?: string | null;
  primaryCategory?: string | null;
  primaryCategoryId?: string | null;
  additionalCategories?: unknown;
  regularHours?: unknown;
  specialHours?: unknown;
  description?: string | null;
  socialProfiles?: unknown;
  serviceArea?: unknown;
  address?: unknown;
}

export type LocationPatchSuccess = {
  status: "ok";
  updateMask: string[];
  payload: Record<string, unknown>;
  attributes: { attributeMask: string; body: unknown } | null;
  dbUpdate: Record<string, unknown>;
};

export type LocationPatchInvalid = {
  status: "invalid";
  field: "phone" | "websiteUrl" | "description" | "regularHours" | "specialHours";
  reason: string;
};

export type LocationPatchResult = LocationPatchSuccess | LocationPatchInvalid;


// Normalizers so a value is compared in the same shape on both sides; Google
// omits zero minutes and stores phones/URLs in its own format, so a raw compare
// would push unchanged values.
function hasText(value: string | null | undefined): value is string {
  return typeof value === "string" && value.trim() !== "";
}

function comparableUrl(url: string): string {
  const withProtocol = /^https?:\/\//i.test(url.trim()) ? url.trim() : `https://${url.trim()}`;
  return withProtocol.replace(/\/+$/, "").toLowerCase();
}

interface RawTime { hours?: number | null; minutes?: number | null }
interface RawPeriod { openDay?: unknown; closeDay?: unknown; openTime?: RawTime | null; closeTime?: RawTime | null }
interface RawSpecialPeriod {
  startDate?: unknown;
  endDate?: unknown;
  closed?: boolean;
  isClosed?: boolean;
  openTime?: RawTime | null;
  closeTime?: RawTime | null;
}

function normalizeTime(time: RawTime | null | undefined): { hours: number; minutes: number } | null {
  if (time === null || time === undefined) return null;
  return { hours: time.hours ?? 0, minutes: time.minutes ?? 0 };
}

function normalizePeriod(period: RawPeriod): unknown {
  return {
    openDay: period.openDay ?? null,
    closeDay: period.closeDay ?? null,
    openTime: normalizeTime(period.openTime),
    closeTime: normalizeTime(period.closeTime),
  };
}

function normalizeSpecialPeriod(period: RawSpecialPeriod): unknown {
  const closed = period.closed === true || period.isClosed === true;
  return {
    startDate: period.startDate ?? null,
    endDate: period.endDate ?? period.startDate ?? null,
    closed,
    openTime: closed ? null : normalizeTime(period.openTime),
    closeTime: closed ? null : normalizeTime(period.closeTime),
  };
}

function sortByJson(items: unknown[]): unknown[] {
  return [...items].sort((a, b) => JSON.stringify(a).localeCompare(JSON.stringify(b)));
}

function compactLinks(links: Record<string, string | null | undefined> | null | undefined): Record<string, string> {
  return Object.fromEntries(
    Object.entries(links ?? {}).flatMap(([key, value]) => (hasText(value) ? [[key, value.trim()]] : [])),
  );
}

export function isEqualJson(a: unknown, b: unknown): boolean {
  if (a === b) return true;
  if (a === null || b === null || a === undefined || b === undefined) return a === b;
  if (typeof a !== typeof b || typeof a !== "object") return false;
  const isArrA = Array.isArray(a);
  const isArrB = Array.isArray(b);
  if (isArrA !== isArrB) return false;
  if (isArrA && isArrB) {
    return a.length === b.length && a.every((val, i) => isEqualJson(val, b[i]));
  }
  const objA = a as Record<string, unknown>;
  const objB = b as Record<string, unknown>;
  const keysA = Object.keys(objA).filter((k) => objA[k] !== undefined);
  const keysB = Object.keys(objB).filter((k) => objB[k] !== undefined);
  if (keysA.length !== keysB.length) return false;
  return keysA.every((k) => Object.prototype.hasOwnProperty.call(objB, k) && isEqualJson(objA[k], objB[k]));
}

export function hasStorefrontAddress(address: unknown): boolean {
  if (!address || typeof address !== "object") return false;
  const addr = address as { addressLines?: unknown; locality?: unknown };
  const hasLines = Array.isArray(addr.addressLines) && addr.addressLines.some((l) => typeof l === "string" && l.trim().length > 0);
  return hasLines || (typeof addr.locality === "string" && addr.locality.trim().length > 0);
}

export function getAddressRegionCode(address: unknown): CountryCode {
  if (address && typeof address === "object") {
    const raw = (address as { regionCode?: unknown }).regionCode;
    if (typeof raw === "string" && raw.trim().length === 2) return raw.trim().toUpperCase() as CountryCode;
  }
  return "AE";
}

export function normalizePhoneNumber(raw: string, regionCode: CountryCode = "AE"): { valid: true; e164: string } | { valid: false } {
  try {
    const parsed = parsePhoneNumberFromString(raw.trim(), regionCode);
    return parsed && parsed.isValid() ? { valid: true, e164: parsed.format("E.164") } : { valid: false };
  } catch {
    return { valid: false };
  }
}

export function buildPhonePatch(
  rawPhone: string | null | undefined,
  currentPhone: string | null | undefined,
  regionCode: CountryCode = "AE",
): { changed: false } | { changed: true; payloadValue: Record<string, unknown>; dbValue: string | null } | { invalid: true; reason: string } {
  if (rawPhone === undefined) return { changed: false };
  const trimmed = rawPhone?.trim() ?? "";
  if (rawPhone === null || trimmed === "") {
    return currentPhone ? { changed: true, payloadValue: {}, dbValue: null } : { changed: false };
  }
  const norm = normalizePhoneNumber(trimmed, regionCode);
  if (!norm.valid) return { invalid: true, reason: "Invalid phone number format" };
  const current = hasText(currentPhone) ? normalizePhoneNumber(currentPhone, regionCode) : null;
  if (current?.valid === true && current.e164 === norm.e164) return { changed: false };
  return { changed: true, payloadValue: { primaryPhone: norm.e164 }, dbValue: norm.e164 };
}

export function buildWebsitePatch(
  rawWebsite: string | null | undefined,
  currentWebsite: string | null | undefined,
): { changed: false } | { changed: true; payloadValue: string | null; dbValue: string | null } {
  if (rawWebsite === undefined) return { changed: false };
  const trimmed = rawWebsite?.trim() ?? "";
  if (rawWebsite === null || trimmed === "") {
    return currentWebsite ? { changed: true, payloadValue: null, dbValue: null } : { changed: false };
  }
  const website = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  if (hasText(currentWebsite) && comparableUrl(website) === comparableUrl(currentWebsite)) return { changed: false };
  return { changed: true, payloadValue: website, dbValue: website };
}

export function buildDescriptionPatch(
  rawDescription: string | null | undefined,
  currentDescription: string | null | undefined,
): { changed: false } | { changed: true; payloadValue: Record<string, unknown>; dbValue: string | null } | { invalid: true; reason: string } {
  if (rawDescription === undefined) return { changed: false };
  const trimmed = rawDescription?.trim() ?? "";
  if (rawDescription === null || trimmed === "") {
    return currentDescription ? { changed: true, payloadValue: { description: null }, dbValue: null } : { changed: false };
  }
  if (trimmed.length > 750) return { invalid: true, reason: "Description exceeds 750 characters" };
  if (trimmed === (currentDescription ?? "").trim()) return { changed: false };
  return { changed: true, payloadValue: { description: trimmed }, dbValue: trimmed };
}

export function buildRegularHoursPatch(
  newHours: ProfileChanges["regularHours"],
  currentHours: unknown,
): { changed: false } | { changed: true; payloadValue: Record<string, unknown>; dbValue: unknown } {
  if (newHours === undefined) return { changed: false };
  const currentPeriods = (currentHours && typeof currentHours === "object" ? (currentHours as { periods?: unknown[] }).periods : null) ?? [];
  const hadCurrent = Array.isArray(currentPeriods) && currentPeriods.length > 0;
  if (newHours === null || !newHours.periods || newHours.periods.length === 0) {
    return hadCurrent ? { changed: true, payloadValue: {}, dbValue: null } : { changed: false };
  }
  const formatted = newHours.periods.map((p) => ({
    openDay: p.openDay,
    closeDay: p.closeDay,
    ...(p.openTime ? { openTime: { hours: p.openTime.hours ?? 0, minutes: p.openTime.minutes ?? 0 } } : {}),
    ...(p.closeTime ? { closeTime: { hours: p.closeTime.hours ?? 0, minutes: p.closeTime.minutes ?? 0 } } : {}),
  }));
  const currentFormatted = (Array.isArray(currentPeriods) ? currentPeriods : []).map((p) => normalizePeriod(p as RawPeriod));
  if (isEqualJson(sortByJson(formatted.map((p) => normalizePeriod(p))), sortByJson(currentFormatted))) return { changed: false };
  return { changed: true, payloadValue: { periods: formatted }, dbValue: { periods: formatted } };
}

export function buildSpecialHoursPatch(
  newSpecialHours: ProfileChanges["specialHours"],
  currentSpecialHours: unknown,
): { changed: false } | { changed: true; payloadValue: Record<string, unknown>; dbValue: unknown } {
  if (newSpecialHours === undefined) return { changed: false };
  const currentList = Array.isArray(currentSpecialHours) ? currentSpecialHours : [];
  if (newSpecialHours === null || newSpecialHours.length === 0) {
    return currentList.length > 0 ? { changed: true, payloadValue: {}, dbValue: null } : { changed: false };
  }
  const googlePeriods = newSpecialHours.map((sh) => {
    const startDate = sh.startDate;
    const endDate = sh.endDate ?? { ...startDate };
    if (sh.isClosed) return { startDate, endDate, closed: true };
    return {
      startDate,
      endDate,
      ...(sh.openTime ? { openTime: { hours: sh.openTime.hours ?? 0, minutes: sh.openTime.minutes ?? 0 } } : {}),
      ...(sh.closeTime ? { closeTime: { hours: sh.closeTime.hours ?? 0, minutes: sh.closeTime.minutes ?? 0 } } : {}),
    };
  });
  const currentGoogle = currentList.map((sh) => normalizeSpecialPeriod(sh as RawSpecialPeriod));
  if (isEqualJson(sortByJson(googlePeriods.map((sh) => normalizeSpecialPeriod(sh))), sortByJson(currentGoogle))) return { changed: false };
  return { changed: true, payloadValue: { specialHourPeriods: googlePeriods }, dbValue: newSpecialHours };
}

export function buildCategoriesPatch(
  primaryCategory: ProfileChanges["primaryCategory"],
  additionalCategories: ProfileChanges["additionalCategories"],
  currentPrimaryCategoryId: string | null | undefined,
  currentPrimaryCategoryName: string | null | undefined,
  currentAdditionalCategories: unknown,
): {
  changed: boolean;
  payloadValue?: Record<string, unknown>;
  dbUpdates: { primaryCategory?: string | null; primaryCategoryId?: string | null; additionalCategories?: unknown };
} {
  const currentAdditional = Array.isArray(currentAdditionalCategories)
    ? (currentAdditionalCategories as Array<{ categoryId: string; displayName: string }>)
    : [];
  const primaryExplicit = primaryCategory !== undefined;
  const additionalExplicit = additionalCategories !== undefined;
  if (!primaryExplicit && !additionalExplicit) return { changed: false, dbUpdates: {} };

  const nextPrimary = primaryExplicit
    ? primaryCategory
    : currentPrimaryCategoryId
      ? { categoryId: currentPrimaryCategoryId, displayName: currentPrimaryCategoryName ?? "" }
      : null;
  const nextAdditional = additionalExplicit ? additionalCategories ?? [] : currentAdditional;

  const primaryChanged = primaryExplicit &&
    ((nextPrimary?.categoryId ?? null) !== (currentPrimaryCategoryId ?? null) ||
      (nextPrimary?.displayName ?? null) !== (currentPrimaryCategoryName ?? null));

  const currentIds = currentAdditional.map((c) => c.categoryId).filter(Boolean);
  const nextIds = nextAdditional.map((c) => c.categoryId).filter(Boolean);
  const additionalChanged = additionalExplicit && !isEqualJson(currentIds, nextIds);

  if (!primaryChanged && !additionalChanged) return { changed: false, dbUpdates: {} };

  const categoriesPayload: Record<string, unknown> = {};
  if (nextPrimary?.categoryId) categoriesPayload.primaryCategory = { name: nextPrimary.categoryId };
  if (nextAdditional.length > 0) {
    categoriesPayload.additionalCategories = nextAdditional
      .filter((c) => Boolean(c?.categoryId))
      .map((c) => ({ name: c.categoryId }));
  }

  const dbUpdates: { primaryCategory?: string | null; primaryCategoryId?: string | null; additionalCategories?: unknown } = {};
  if (primaryExplicit) {
    dbUpdates.primaryCategoryId = primaryCategory?.categoryId ?? null;
    dbUpdates.primaryCategory = primaryCategory?.displayName ?? null;
  }
  if (additionalExplicit) {
    dbUpdates.additionalCategories = additionalCategories ?? null;
  }
  return { changed: true, payloadValue: categoriesPayload, dbUpdates };
}

export function buildServiceAreaPatch(
  newServiceArea: ProfileChanges["serviceArea"],
  currentServiceArea: unknown,
  address: unknown,
): { changed: false } | { changed: true; payloadValue: Record<string, unknown>; dbValue: unknown } {
  if (newServiceArea === undefined) return { changed: false };
  if (newServiceArea === null) {
    return currentServiceArea !== null && currentServiceArea !== undefined
      ? { changed: true, payloadValue: {}, dbValue: null }
      : { changed: false };
  }
  const businessType = hasStorefrontAddress(address) ? "CUSTOMER_AND_BUSINESS_LOCATION" : "CUSTOMER_LOCATION_ONLY";
  const rawPlaces = newServiceArea.places?.places ?? [];
  const placeInfos = rawPlaces
    .filter((p) => Boolean(p.placeId?.trim() || p.placeName?.trim()))
    .map((p) => ({
      ...(p.placeId?.trim() ? { placeId: p.placeId.trim() } : {}),
      ...(p.placeName?.trim() ? { placeName: p.placeName.trim() } : {}),
    }));

  const payload: Record<string, unknown> = { businessType };
  if (placeInfos.length > 0) payload.places = { placeInfos };
  if (newServiceArea.regionCode?.trim()) payload.regionCode = newServiceArea.regionCode.trim();

  const currentGoogle = toGoogleServiceArea(currentServiceArea);
  if (isEqualJson(payload, currentGoogle)) return { changed: false };

  return {
    changed: true,
    payloadValue: payload,
    dbValue: {
      businessType,
      places: { places: rawPlaces },
      ...(newServiceArea.regionCode ? { regionCode: newServiceArea.regionCode } : {}),
    },
  };
}

export function buildLocationPatch(location: LocationRowLike, changes: ProfileChanges): LocationPatchResult {
  const updateMask: string[] = [];
  const payload: Record<string, unknown> = {};
  const dbUpdate: Record<string, unknown> = {};
  let attributes: { attributeMask: string; body: unknown } | null = null;

  if (changes.title !== undefined) {
    const trimmedTitle = changes.title.trim();
    if (trimmedTitle !== (location.locationName ?? "")) {
      updateMask.push("title");
      payload.title = trimmedTitle;
      dbUpdate.locationName = trimmedTitle;
    }
  }

  if (changes.phone !== undefined) {
    const regionCode = getAddressRegionCode(location.address);
    const phonePatch = buildPhonePatch(changes.phone, location.phone, regionCode);
    if ("invalid" in phonePatch) {
      return { status: "invalid", field: "phone", reason: phonePatch.reason };
    }
    if (phonePatch.changed) {
      updateMask.push("phoneNumbers");
      payload.phoneNumbers = phonePatch.payloadValue;
      dbUpdate.phone = phonePatch.dbValue;
    }
  }

  if (changes.websiteUrl !== undefined) {
    const websitePatch = buildWebsitePatch(changes.websiteUrl, location.websiteUrl);
    if (websitePatch.changed) {
      updateMask.push("websiteUri");
      payload.websiteUri = websitePatch.payloadValue;
      dbUpdate.websiteUrl = websitePatch.dbValue;
    }
  }

  if (changes.description !== undefined) {
    const descPatch = buildDescriptionPatch(changes.description, location.description);
    if ("invalid" in descPatch) {
      return { status: "invalid", field: "description", reason: descPatch.reason };
    }
    if (descPatch.changed) {
      updateMask.push("profile.description");
      payload.profile = descPatch.payloadValue;
      dbUpdate.description = descPatch.dbValue;
    }
  }

  if (changes.regularHours !== undefined) {
    const hoursPatch = buildRegularHoursPatch(changes.regularHours, location.regularHours);
    if (hoursPatch.changed) {
      updateMask.push("regularHours");
      payload.regularHours = hoursPatch.payloadValue;
      dbUpdate.regularHours = hoursPatch.dbValue;
    }
  }

  if (changes.specialHours !== undefined) {
    const specialPatch = buildSpecialHoursPatch(changes.specialHours, location.specialHours);
    if (specialPatch.changed) {
      updateMask.push("specialHours");
      payload.specialHours = specialPatch.payloadValue;
      dbUpdate.specialHours = specialPatch.dbValue;
    }
  }

  if (changes.primaryCategory !== undefined || changes.additionalCategories !== undefined) {
    const catPatch = buildCategoriesPatch(
      changes.primaryCategory,
      changes.additionalCategories,
      location.primaryCategoryId,
      location.primaryCategory,
      location.additionalCategories,
    );
    if (catPatch.changed) {
      updateMask.push("categories");
      payload.categories = catPatch.payloadValue ?? {};
      Object.assign(dbUpdate, catPatch.dbUpdates);
    }
  }

  if (changes.serviceArea !== undefined) {
    const serviceAreaPatch = buildServiceAreaPatch(changes.serviceArea, location.serviceArea, location.address);
    if (serviceAreaPatch.changed) {
      updateMask.push("serviceArea");
      payload.serviceArea = serviceAreaPatch.payloadValue;
      dbUpdate.serviceArea = serviceAreaPatch.dbValue;
    }
  }

  if (changes.socialProfiles !== undefined) {
    const currentSocial = (location.socialProfiles as Record<string, string | null>) ?? null;
    if (!isEqualJson(compactLinks(changes.socialProfiles), compactLinks(currentSocial))) {
      dbUpdate.socialProfiles = changes.socialProfiles;
      const patchInput = changes.socialProfiles ?? Object.fromEntries(Object.keys(SOCIAL_ATTRIBUTE_IDS).map((k) => [k, null]));
      const patch = buildSocialAttributesPatch(location.googleLocationId, patchInput);
      if (patch.attributeMask !== "") {
        attributes = { attributeMask: patch.attributeMask, body: patch.body };
      }
    }
  }

  return { status: "ok", updateMask, payload, attributes, dbUpdate };
}
