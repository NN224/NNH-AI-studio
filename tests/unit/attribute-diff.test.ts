import { describe, expect, it } from "@jest/globals";
import {
  diffAttributes,
  extractAttributeId,
  areAttributeValuesEqual,
  isGoogleSuggestion,
} from "@/lib/google/attribute-diff";
import type { LocationAttribute } from "@/lib/db/schema";

describe("extractAttributeId", () => {
  it("strips location and attributes prefix", () => {
    expect(
      extractAttributeId("locations/12345/attributes/has_wifi"),
    ).toBe("has_wifi");
  });

  it("strips attributes/ prefix", () => {
    expect(extractAttributeId("attributes/has_wifi")).toBe("has_wifi");
  });

  it("preserves plain attribute id", () => {
    expect(extractAttributeId("has_wifi")).toBe("has_wifi");
  });
});

describe("areAttributeValuesEqual", () => {
  it("treats string 'true' and boolean true as equal for BOOL", () => {
    const attr1: LocationAttribute = {
      name: "has_wifi",
      valueType: "BOOL",
      values: ["true"],
    };
    const attr2: LocationAttribute = {
      name: "has_wifi",
      valueType: "BOOL",
      values: [true],
    };
    expect(areAttributeValuesEqual(attr1, attr2)).toBe(true);
  });

  it("treats string 'false' and boolean false as equal for BOOL", () => {
    const attr1: LocationAttribute = {
      name: "has_wifi",
      valueType: "BOOL",
      values: ["false"],
    };
    const attr2: LocationAttribute = {
      name: "has_wifi",
      valueType: "BOOL",
      values: [false],
    };
    expect(areAttributeValuesEqual(attr1, attr2)).toBe(true);
  });

  it("considers repeated enum sets equal regardless of order", () => {
    const attr1: LocationAttribute = {
      name: "payment_options",
      valueType: "REPEATED_ENUM",
      repeatedEnumValue: {
        setValues: ["VISA", "MASTERCARD", "CASH"],
      },
    };
    const attr2: LocationAttribute = {
      name: "payment_options",
      valueType: "REPEATED_ENUM",
      repeatedEnumValue: {
        setValues: ["CASH", "VISA", "MASTERCARD"],
      },
    };
    expect(areAttributeValuesEqual(attr1, attr2)).toBe(true);
  });
});

describe("diffAttributes", () => {
  it("returns empty diff when values are equal across different formats and prefixes", () => {
    const current: LocationAttribute[] = [
      {
        name: "locations/123/attributes/has_wifi",
        valueType: "BOOL",
        values: [true],
      },
      {
        name: "attributes/dining_options",
        valueType: "ENUM",
        values: ["DINE_IN"],
      },
      {
        name: "attributes/menu_url",
        valueType: "URL",
        uriValues: [{ uri: "https://example.com/menu" }],
      },
    ];

    const google: LocationAttribute[] = [
      {
        name: "attributes/has_wifi",
        valueType: "BOOL",
        values: ["true"],
      },
      {
        name: "locations/123/attributes/dining_options",
        valueType: "ENUM",
        values: ["DINE_IN"],
      },
      {
        name: "menu_url",
        valueType: "URL",
        uriValues: [{ uri: "https://example.com/menu" }],
      },
    ];

    expect(diffAttributes(current, google)).toEqual([]);
  });

  it("detects changed BOOL attribute", () => {
    const current: LocationAttribute[] = [
      {
        name: "has_outdoor_seating",
        valueType: "BOOL",
        values: [false],
      },
    ];
    const google: LocationAttribute[] = [
      {
        name: "has_outdoor_seating",
        valueType: "BOOL",
        values: [true],
      },
    ];

    const diff = diffAttributes(current, google);
    expect(diff).toHaveLength(1);
    expect(diff[0]).toEqual({
      attributeId: "has_outdoor_seating",
      current: current[0],
      google: google[0],
    });
  });

  it("detects attribute only in current", () => {
    const current: LocationAttribute[] = [
      {
        name: "attributes/has_wifi",
        valueType: "BOOL",
        values: [true],
      },
    ];
    const google: LocationAttribute[] = [];

    const diff = diffAttributes(current, google);
    expect(diff).toHaveLength(1);
    expect(diff[0]).toEqual({
      attributeId: "has_wifi",
      current: current[0],
      google: null,
    });
  });

  it("detects attribute only in google", () => {
    const current: LocationAttribute[] = [];
    const google: LocationAttribute[] = [
      {
        name: "locations/999/attributes/wheelchair_accessible",
        valueType: "BOOL",
        values: ["true"],
      },
    ];

    const diff = diffAttributes(current, google);
    expect(diff).toHaveLength(1);
    expect(diff[0]).toEqual({
      attributeId: "wheelchair_accessible",
      current: null,
      google: google[0],
    });
  });

  it("treats repeated enum with different order as equal, but flags differences when values change", () => {
    const current: LocationAttribute[] = [
      {
        name: "payment_options",
        valueType: "REPEATED_ENUM",
        repeatedEnumValue: {
          setValues: ["AMEX", "VISA"],
        },
      },
      {
        name: "languages_spoken",
        valueType: "REPEATED_ENUM",
        repeatedEnumValue: {
          setValues: ["ENGLISH", "ARABIC"],
        },
      },
    ];

    const google: LocationAttribute[] = [
      {
        name: "payment_options",
        valueType: "REPEATED_ENUM",
        repeatedEnumValue: {
          setValues: ["VISA", "AMEX"],
        },
      },
      {
        name: "languages_spoken",
        valueType: "REPEATED_ENUM",
        repeatedEnumValue: {
          setValues: ["ENGLISH", "FRENCH"],
        },
      },
    ];

    const diff = diffAttributes(current, google);
    expect(diff).toHaveLength(1);
    expect(diff[0]).toEqual({
      attributeId: "languages_spoken",
      current: current[1],
      google: google[1],
    });
  });
});

describe("isGoogleSuggestion", () => {
  it("ignores attributes Google simply did not return", () => {
    const [diff] = diffAttributes(
      [{ name: "attributes/url_menu", valueType: "URL", uriValues: [{ uri: "https://x.ae/menu" }] }],
      [],
    );
    expect(isGoogleSuggestion(diff)).toBe(false);
  });

  it("keeps a value Google changed", () => {
    const [diff] = diffAttributes(
      [{ name: "attributes/has_seating_outdoors", valueType: "BOOL", values: [false] }],
      [{ name: "attributes/has_seating_outdoors", valueType: "BOOL", values: [true] }],
    );
    expect(isGoogleSuggestion(diff)).toBe(true);
  });
});
