import { describe, expect, it } from "@jest/globals";
import {
  buildAttributesPatch,
  normalizeAttributeId,
} from "@/lib/google/attributes-patch";

describe("normalizeAttributeId", () => {
  it("normalizes a plain attribute id", () => {
    expect(normalizeAttributeId("has_wifi")).toBe("attributes/has_wifi");
  });

  it("preserves already prefixed attribute id", () => {
    expect(normalizeAttributeId("attributes/has_wifi")).toBe(
      "attributes/has_wifi",
    );
  });

  it("extracts attribute id from full resource location name", () => {
    expect(
      normalizeAttributeId("locations/12345/attributes/has_wifi"),
    ).toBe("attributes/has_wifi");
  });
});

describe("buildAttributesPatch", () => {
  it("handles empty items list", () => {
    const result = buildAttributesPatch([]);
    expect(result.attributeMask).toBe("");
    expect(result.body.attributes).toEqual([]);
  });

  it("coerces BOOL string values and booleans to real booleans", () => {
    const result = buildAttributesPatch([
      {
        name: "has_wifi",
        valueType: "BOOL",
        values: ["true"],
      },
      {
        name: "attributes/has_outdoor_seating",
        valueType: "BOOL",
        values: ["false"],
      },
      {
        name: "locations/123/attributes/has_wheelchair_accessible_entrance",
        valueType: "BOOL",
        values: [true],
      },
      {
        name: "has_drive_through",
        valueType: "BOOL",
        values: [false],
      },
      {
        name: "has_delivery",
        valueType: "BOOL",
        values: ["True"],
      },
      {
        name: "has_takeout",
        valueType: "BOOL",
        values: ["FALSE"],
      },
    ]);

    expect(result.attributeMask).toBe(
      "attributes/has_wifi,attributes/has_outdoor_seating,attributes/has_wheelchair_accessible_entrance,attributes/has_drive_through,attributes/has_delivery,attributes/has_takeout",
    );

    expect(result.body.attributes).toEqual([
      {
        name: "attributes/has_wifi",
        valueType: "BOOL",
        values: [true],
      },
      {
        name: "attributes/has_outdoor_seating",
        valueType: "BOOL",
        values: [false],
      },
      {
        name: "attributes/has_wheelchair_accessible_entrance",
        valueType: "BOOL",
        values: [true],
      },
      {
        name: "attributes/has_drive_through",
        valueType: "BOOL",
        values: [false],
      },
      {
        name: "attributes/has_delivery",
        valueType: "BOOL",
        values: [true],
      },
      {
        name: "attributes/has_takeout",
        valueType: "BOOL",
        values: [false],
      },
    ]);
  });

  it("passes ENUM values as strings", () => {
    const result = buildAttributesPatch([
      {
        name: "pay_credit_card_types_accepted",
        valueType: "ENUM",
        values: ["visa", "mastercard"],
      },
    ]);

    expect(result.attributeMask).toBe(
      "attributes/pay_credit_card_types_accepted",
    );
    expect(result.body.attributes).toEqual([
      {
        name: "attributes/pay_credit_card_types_accepted",
        valueType: "ENUM",
        values: ["visa", "mastercard"],
      },
    ]);
  });

  it("passes REPEATED_ENUM repeatedEnumValue with only non-empty arrays", () => {
    const result = buildAttributesPatch([
      {
        name: "languages_spoken",
        valueType: "REPEATED_ENUM",
        repeatedEnumValue: {
          setValues: ["en", "ar"],
          unsetValues: [],
        },
      },
      {
        name: "payment_options",
        valueType: "REPEATED_ENUM",
        repeatedEnumValue: {
          setValues: [],
          unsetValues: ["cash_only"],
        },
      },
      {
        name: "service_options",
        valueType: "REPEATED_ENUM",
        repeatedEnumValue: {
          setValues: ["dine_in"],
          unsetValues: ["curbside"],
        },
      },
      {
        name: "amenities",
        valueType: "REPEATED_ENUM",
        repeatedEnumValue: {
          setValues: [],
          unsetValues: [],
        },
      },
    ]);

    expect(result.body.attributes).toEqual([
      {
        name: "attributes/languages_spoken",
        valueType: "REPEATED_ENUM",
        repeatedEnumValue: {
          setValues: ["en", "ar"],
        },
      },
      {
        name: "attributes/payment_options",
        valueType: "REPEATED_ENUM",
        repeatedEnumValue: {
          unsetValues: ["cash_only"],
        },
      },
      {
        name: "attributes/service_options",
        valueType: "REPEATED_ENUM",
        repeatedEnumValue: {
          setValues: ["dine_in"],
          unsetValues: ["curbside"],
        },
      },
      {
        name: "attributes/amenities",
        valueType: "REPEATED_ENUM",
      },
    ]);
  });

  it("passes URL uriValues", () => {
    const result = buildAttributesPatch([
      {
        name: "url_menu",
        valueType: "URL",
        uriValues: [
          { uri: "https://example.com/menu" },
          { uri: "https://example.com/specials" },
        ],
      },
    ]);

    expect(result.attributeMask).toBe("attributes/url_menu");
    expect(result.body.attributes).toEqual([
      {
        name: "attributes/url_menu",
        valueType: "URL",
        uriValues: [
          { uri: "https://example.com/menu" },
          { uri: "https://example.com/specials" },
        ],
      },
    ]);
  });

  it("handles unset: true by including in mask and sending only name and valueType with no values", () => {
    const result = buildAttributesPatch([
      {
        name: "has_wifi",
        valueType: "BOOL",
        unset: true,
      },
      {
        name: "url_menu",
        valueType: "URL",
        unset: true,
      },
      {
        name: "languages_spoken",
        valueType: "REPEATED_ENUM",
        unset: true,
      },
      {
        name: "has_outdoor_seating",
        valueType: "BOOL",
        values: [true],
      },
    ]);

    expect(result.attributeMask).toBe(
      "attributes/has_wifi,attributes/url_menu,attributes/languages_spoken,attributes/has_outdoor_seating",
    );

    expect(result.body.attributes).toEqual([
      {
        name: "attributes/has_wifi",
        valueType: "BOOL",
      },
      {
        name: "attributes/url_menu",
        valueType: "URL",
      },
      {
        name: "attributes/languages_spoken",
        valueType: "REPEATED_ENUM",
      },
      {
        name: "attributes/has_outdoor_seating",
        valueType: "BOOL",
        values: [true],
      },
    ]);
  });
});
