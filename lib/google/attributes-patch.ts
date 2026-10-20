/**
 * Attributes Patch Builder for Google Business Information API v1
 *
 * Normalizes attribute IDs and formats attribute payloads according to Google's API specification:
 * - Attribute names normalized to `attributes/{id}`
 * - BOOL values coerced to native booleans (e.g. 'true' -> true, 'false' -> false)
 * - ENUM values passed as strings
 * - REPEATED_ENUM passes repeatedEnumValue with only non-empty arrays
 * - URL passes uriValues
 * - unset: true includes attribute in attributeMask with only { name, valueType } and no values
 */

export interface AttributePatchInputItem {
  name: string;
  valueType: "BOOL" | "ENUM" | "REPEATED_ENUM" | "URL";
  values?: Array<string | boolean>;
  repeatedEnumValue?: {
    setValues?: string[];
    unsetValues?: string[];
  };
  uriValues?: Array<{
    uri: string;
  }>;
  unset?: boolean;
}

export interface AttributesPatchResult {
  attributeMask: string;
  body: {
    attributes: Array<Record<string, unknown>>;
  };
}

/**
 * Normalizes an attribute identifier to `attributes/{id}`.
 * Supports plain IDs, `attributes/{id}`, and full resource names (`locations/.../attributes/{id}`).
 */
export function normalizeAttributeId(rawName: string): string {
  let attrId = rawName;
  if (attrId.includes("/attributes/")) {
    attrId = attrId.split("/attributes/").pop() ?? attrId;
  } else if (attrId.startsWith("attributes/")) {
    attrId = attrId.replace("attributes/", "");
  }
  return `attributes/${attrId}`;
}

function coerceBoolean(val: string | boolean): boolean {
  if (typeof val === "boolean") return val;
  return val.trim().toLowerCase() === "true";
}

/**
 * Pure builder function to transform attribute items into the Google API patch mask and body.
 */
export function buildAttributesPatch(
  items: AttributePatchInputItem[],
): AttributesPatchResult {
  const normalizedNames = items.map((item) => normalizeAttributeId(item.name));
  const attributeMask = normalizedNames.join(",");

  const attributes: Array<Record<string, unknown>> = [];

  for (let i = 0; i < items.length; i++) {
    const item = items[i];
    const normalizedName = normalizedNames[i];

    if (item.unset === true) {
      attributes.push({
        name: normalizedName,
        valueType: item.valueType,
      });
      continue;
    }

    if (item.valueType === "BOOL") {
      attributes.push({
        name: normalizedName,
        valueType: "BOOL",
        values: (item.values ?? []).map(coerceBoolean),
      });
    } else if (item.valueType === "ENUM") {
      attributes.push({
        name: normalizedName,
        valueType: "ENUM",
        values: (item.values ?? []).map((val) => String(val)),
      });
    } else if (item.valueType === "REPEATED_ENUM") {
      const repeatedEnumValue: {
        setValues?: string[];
        unsetValues?: string[];
      } = {};

      if (
        item.repeatedEnumValue?.setValues &&
        item.repeatedEnumValue.setValues.length > 0
      ) {
        repeatedEnumValue.setValues = item.repeatedEnumValue.setValues;
      }

      if (
        item.repeatedEnumValue?.unsetValues &&
        item.repeatedEnumValue.unsetValues.length > 0
      ) {
        repeatedEnumValue.unsetValues = item.repeatedEnumValue.unsetValues;
      }

      const attrObj: Record<string, unknown> = {
        name: normalizedName,
        valueType: "REPEATED_ENUM",
      };

      if (Object.keys(repeatedEnumValue).length > 0) {
        attrObj.repeatedEnumValue = repeatedEnumValue;
      }

      attributes.push(attrObj);
    } else if (item.valueType === "URL") {
      const attrObj: Record<string, unknown> = {
        name: normalizedName,
        valueType: "URL",
      };

      if (item.uriValues && item.uriValues.length > 0) {
        attrObj.uriValues = item.uriValues;
      }

      attributes.push(attrObj);
    }
  }

  return {
    attributeMask,
    body: {
      attributes,
    },
  };
}
