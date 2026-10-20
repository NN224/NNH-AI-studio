import { SOCIAL_ATTRIBUTE_IDS } from "@/lib/google/social-attributes";
import type {
  AttributeMetadata,
  LocationAttribute,
  AttributeItemValue,
  AttributePayloadItem,
} from "./types";

const SOCIAL_ATTR_IDS = new Set<string>(Object.values(SOCIAL_ATTRIBUTE_IDS));

export function isSocialAttribute(attributeId: string): boolean {
  let cleanId = attributeId;
  if (cleanId.includes("/attributes/")) {
    cleanId = cleanId.split("/attributes/").pop() ?? cleanId;
  } else if (cleanId.startsWith("attributes/")) {
    cleanId = cleanId.replace("attributes/", "");
  }
  return SOCIAL_ATTR_IDS.has(cleanId);
}

export function humanizeAttributeId(id: string): string {
  if (!id) return "";
  let clean = id;
  if (clean.includes("/attributes/")) {
    clean = clean.split("/attributes/").pop() ?? clean;
  } else if (clean.startsWith("attributes/")) {
    clean = clean.replace("attributes/", "");
  }
  clean = clean.replace(/^(has_|is_|url_)/, "");
  return clean
    .split(/[-_]+/)
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(" ");
}

export function getAttributeDisplayName(metadata: AttributeMetadata): string {
  if (
    metadata.displayName !== null &&
    metadata.displayName !== undefined &&
    metadata.displayName.trim() !== ""
  ) {
    return metadata.displayName.trim();
  }
  return humanizeAttributeId(metadata.attributeId);
}

export function getInitialValue(
  metadata: AttributeMetadata,
  existingValue: LocationAttribute | null,
): AttributeItemValue {
  if (!existingValue) {
    if (metadata.valueType === "BOOL") return null;
    if (metadata.valueType === "REPEATED_ENUM") return [];
    return "";
  }

  if (metadata.valueType === "BOOL") {
    const raw = existingValue.values?.[0];
    if (raw === true || raw === "true") return true;
    if (raw === false || raw === "false") return false;
    return null;
  }

  if (metadata.valueType === "ENUM") {
    const raw = existingValue.values?.[0];
    return raw !== undefined && raw !== null ? String(raw) : "";
  }

  if (metadata.valueType === "REPEATED_ENUM") {
    return existingValue.repeatedEnumValue?.setValues ?? [];
  }

  if (metadata.valueType === "URL") {
    return existingValue.uriValues?.[0]?.uri ?? "";
  }

  return "";
}

export function isAttributeConfigured(
  metadata: AttributeMetadata,
  currentValue: AttributeItemValue,
): boolean {
  if (currentValue === null || currentValue === undefined) {
    return false;
  }

  if (metadata.valueType === "BOOL") {
    return typeof currentValue === "boolean";
  }

  if (metadata.valueType === "ENUM") {
    const s = String(currentValue).trim();
    return s !== "" && s !== "__not_set__";
  }

  if (metadata.valueType === "REPEATED_ENUM") {
    return Array.isArray(currentValue) && currentValue.length > 0;
  }

  if (metadata.valueType === "URL") {
    return typeof currentValue === "string" && currentValue.trim() !== "";
  }

  return false;
}

export function isValueEqual(
  valueType: string,
  valA: AttributeItemValue,
  valB: AttributeItemValue,
): boolean {
  if (valueType === "BOOL") {
    return valA === valB;
  }

  if (valueType === "ENUM") {
    const a = (valA as string) || "";
    const b = (valB as string) || "";
    return a === b;
  }

  if (valueType === "URL") {
    const a = ((valA as string) || "").trim();
    const b = ((valB as string) || "").trim();
    return a === b;
  }

  if (valueType === "REPEATED_ENUM") {
    const arrA = Array.isArray(valA) ? [...valA].sort() : [];
    const arrB = Array.isArray(valB) ? [...valB].sort() : [];
    if (arrA.length !== arrB.length) return false;
    return arrA.every((item, idx) => item === arrB[idx]);
  }

  return valA === valB;
}

export function buildPayloadItem(
  attributeId: string,
  valueType: "BOOL" | "ENUM" | "REPEATED_ENUM" | "URL",
  currentValue: AttributeItemValue,
  existingGoogleValue: LocationAttribute | null,
): AttributePayloadItem {
  const name = `attributes/${attributeId}`;

  if (valueType === "BOOL") {
    if (typeof currentValue === "boolean") {
      return {
        name,
        valueType: "BOOL",
        values: [currentValue],
      };
    }
    return {
      name,
      valueType: "BOOL",
      unset: true,
    };
  }

  if (valueType === "ENUM") {
    const val = typeof currentValue === "string" ? currentValue.trim() : "";
    if (val !== "" && val !== "__not_set__") {
      return {
        name,
        valueType: "ENUM",
        values: [val],
      };
    }
    return {
      name,
      valueType: "ENUM",
      unset: true,
    };
  }

  if (valueType === "URL") {
    const val = typeof currentValue === "string" ? currentValue.trim() : "";
    if (val !== "") {
      return {
        name,
        valueType: "URL",
        uriValues: [{ uri: val }],
      };
    }
    return {
      name,
      valueType: "URL",
      unset: true,
    };
  }

  if (valueType === "REPEATED_ENUM") {
    const selected = Array.isArray(currentValue) ? currentValue : [];
    const selectedSet = new Set(selected);
    const original = existingGoogleValue?.repeatedEnumValue?.setValues ?? [];
    const unsetValues = original.filter((opt) => !selectedSet.has(opt));

    return {
      name,
      valueType: "REPEATED_ENUM",
      repeatedEnumValue: {
        setValues: selected,
        unsetValues,
      },
    };
  }

  return {
    name,
    valueType,
    unset: true,
  };
}
