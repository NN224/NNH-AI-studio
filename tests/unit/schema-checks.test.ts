import { describe, expect, it } from "@jest/globals";
import {
  schemaIssues,
  usedSourceFields,
} from "@/lib/assistant/reports/schema-checks";
import { internationalPhone } from "@/lib/assistant/reports/schema-phone";

const COMPLETE = {
  "@context": "https://schema.org",
  "@type": "NightClub",
  name: "XO Club Dubai Issam - Nightclub",
  description: "A night club in Business Bay.",
  url: "https://xoclubissam.com/",
  telephone: "+971559971917",
  address: {
    "@type": "PostalAddress",
    streetAddress: "Marasi Dr",
    addressLocality: "Dubai",
    addressCountry: "AE",
  },
  geo: { "@type": "GeoCoordinates", latitude: 25.1866405, longitude: 55.2680529 },
  openingHoursSpecification: [
    { "@type": "OpeningHoursSpecification", dayOfWeek: "Monday", opens: "20:00", closes: "05:00" },
  ],
  image: ["https://img.example/cover.jpg"],
};

const OK = {
  addressHidden: false,
  phoneInternational: true,
  isLiveOnGoogle: true,
  openStatus: null as string | null,
};
const keys = (jsonLd: Record<string, unknown>, flags = OK): string[] =>
  schemaIssues({ jsonLd, ...flags }).map((issue) => `${issue.level}:${issue.key}`);

describe("internationalPhone", () => {
  it("writes a local UAE number with its country code", () => {
    expect(internationalPhone("055 997 1917", "AE")).toEqual({
      value: "+971559971917",
      international: true,
    });
  });

  it("keeps an international number valid without a region", () => {
    expect(internationalPhone("+971 4 000 0000", null).international).toBe(true);
  });

  it("keeps text it cannot read as it is, and empty as empty", () => {
    expect(internationalPhone("call us", "AE")).toEqual({
      value: "call us",
      international: false,
    });
    expect(internationalPhone(null, "AE")).toEqual({ value: "", international: false });
  });
});

describe("schemaIssues", () => {
  it("raises only the name reminder for a complete profile", () => {
    expect(keys(COMPLETE)).toEqual(["info:name_check"]);
  });

  it("lists missing name and address as errors before warnings", () => {
    const result = keys({ "@type": "NightClub" });
    expect(result.slice(0, 2)).toEqual(["error:name_missing", "error:address_missing"]);
    expect(result).toContain("warning:phone_missing");
    expect(result).not.toContain("info:name_check");
  });

  it("flags a permanently closed profile first and a temporary closure as a warning", () => {
    expect(keys(COMPLETE, { ...OK, openStatus: "CLOSED_PERMANENTLY" })[0]).toBe(
      "error:closed_permanently",
    );
    expect(keys(COMPLETE, { ...OK, openStatus: "CLOSED_TEMPORARILY" })).toContain(
      "warning:closed_temporarily",
    );
    expect(keys(COMPLETE, { ...OK, openStatus: "OPEN" })).toEqual(["info:name_check"]);
  });

  it("treats a hidden address as a note, not an error", () => {
    const { address: _address, geo: _geo, ...rest } = COMPLETE;
    const result = keys(rest, { ...OK, addressHidden: true });
    expect(result).toContain("info:address_hidden");
    expect(result).not.toContain("error:address_missing");
    expect(result).not.toContain("warning:geo_missing");
  });

  it("warns about a local phone, low-precision geo and an address without a city", () => {
    const result = keys(
      {
        ...COMPLETE,
        geo: { "@type": "GeoCoordinates", latitude: 25.2, longitude: 55.27 },
        address: { "@type": "PostalAddress", streetAddress: "Marasi Dr" },
      },
      { ...OK, phoneInternational: false },
    );
    expect(result).toEqual(
      expect.arrayContaining([
        "warning:phone_not_international",
        "warning:geo_low_precision",
        "warning:address_no_locality",
      ]),
    );
  });

  it("notes the general type and a profile that is not live", () => {
    const result = keys({ ...COMPLETE, "@type": "LocalBusiness" }, { ...OK, isLiveOnGoogle: false });
    expect(result).toContain("info:generic_type");
    expect(result).toContain("warning:not_live");
  });

  it("asks to show special dates on the page and counts them apart from regular hours", () => {
    const jsonLd = {
      ...COMPLETE,
      openingHoursSpecification: [
        {
          "@type": "OpeningHoursSpecification",
          opens: "20:00",
          closes: "05:00",
          validFrom: "2027-01-01",
          validThrough: "2027-01-01",
        },
      ],
    };
    expect(keys(jsonLd)).toEqual(
      expect.arrayContaining(["warning:special_hours_on_page", "warning:hours_missing"]),
    );
    const used = usedSourceFields(jsonLd);
    expect(used).toContain("special_hours");
    expect(used).not.toContain("hours");
  });
});

describe("usedSourceFields", () => {
  it("lists the profile details behind each property, in display order", () => {
    expect(usedSourceFields(COMPLETE)).toEqual([
      "name",
      "category",
      "address",
      "phone",
      "website",
      "coordinates",
      "hours",
      "description",
      "images",
    ]);
  });
});
