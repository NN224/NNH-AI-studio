import { describe, expect, it } from "@jest/globals";
import {
  buildLocalBusinessSchema,
  jsonLdScriptTag,
  type LocalBusinessSource,
} from "@/lib/assistant/reports/local-business-schema";
import { parseReportBody } from "@/lib/assistant/reports/types";

const TODAY = new Date("2026-12-12T10:00:00Z");

const EMPTY: LocalBusinessSource = {
  locationName: null,
  description: null,
  websiteUrl: null,
  phone: null,
  primaryCategoryId: null,
  additionalCategoryIds: [],
  address: null,
  serviceArea: null,
  latitude: null,
  longitude: null,
  regularHours: null,
  specialHours: null,
  coverUrl: null,
  logoUrl: null,
  socialProfiles: null,
  metadata: null,
  isLiveOnGoogle: true,
  lastSyncAt: null,
};

const FULL: LocalBusinessSource = {
  ...EMPTY,
  locationName: "Club One",
  description: "A night club in Dubai.",
  websiteUrl: "https://clubone.example/?utm_source=gbp&utm_medium=organic",
  phone: "04 000 0000",
  primaryCategoryId: "gcid:night_club",
  additionalCategoryIds: ["gcid:disco"],
  address: {
    addressLines: ["Building 1", "Sheikh Zayed Road"],
    locality: "Dubai",
    administrativeArea: "Dubai",
    postalCode: "",
    regionCode: "AE",
  },
  latitude: "25.2048123",
  longitude: "55.2708456",
  regularHours: {
    periods: [
      {
        openDay: "SATURDAY",
        openTime: { hours: 22 },
        closeDay: "SUNDAY",
        closeTime: { hours: 4 },
      },
    ],
  },
  specialHours: [
    {
      startDate: { year: 2027, month: 1, day: 1 },
      endDate: { year: 2027, month: 1, day: 2 },
      openTime: { hours: 20 },
      closeTime: { hours: 5 },
    },
  ],
  coverUrl: "https://img.example/cover.jpg",
  logoUrl: "https://img.example/logo.png",
  socialProfiles: { instagram: "https://instagram.com/clubone", tiktok: "" },
  metadata: { mapsUri: "https://maps.google.com/?cid=1" },
  lastSyncAt: new Date("2026-12-11T08:00:00Z"),
};

describe("buildLocalBusinessSchema", () => {
  it("builds the full JSON-LD from every profile detail", () => {
    const content = buildLocalBusinessSchema(FULL, TODAY);
    expect(content.jsonLd).toEqual({
      "@context": "https://schema.org",
      "@type": "NightClub",
      "@id": "https://clubone.example/#nightclub",
      name: "Club One",
      description: "A night club in Dubai.",
      url: "https://clubone.example/",
      logo: "https://img.example/logo.png",
      telephone: "+97140000000",
      address: {
        "@type": "PostalAddress",
        streetAddress: "Building 1, Sheikh Zayed Road",
        addressLocality: "Dubai",
        addressRegion: "Dubai",
        addressCountry: "AE",
      },
      geo: { "@type": "GeoCoordinates", latitude: 25.2048123, longitude: 55.2708456 },
      openingHoursSpecification: [
        {
          "@type": "OpeningHoursSpecification",
          dayOfWeek: "Saturday",
          opens: "22:00",
          closes: "04:00",
        },
        {
          "@type": "OpeningHoursSpecification",
          opens: "20:00",
          closes: "05:00",
          validFrom: "2027-01-01",
          validThrough: "2027-01-01",
        },
      ],
      image: ["https://img.example/cover.jpg", "https://img.example/logo.png"],
      sameAs: ["https://instagram.com/clubone"],
      hasMap: "https://maps.google.com/?cid=1",
    });
    expect(content.issues).toEqual([
      { level: "warning", key: "special_hours_on_page" },
      { level: "info", key: "name_check" },
    ]);
    expect(content.used).toContain("special_hours");
    expect(content.addressHidden).toBe(false);
    expect(content.sourceSyncedAt).toBe("2026-12-11T08:00:00.000Z");
    expect(content.missing).toEqual([]);
  });

  it("strips utm tags but keeps other query parameters", () => {
    const { jsonLd } = buildLocalBusinessSchema({
      ...EMPTY,
      websiteUrl: "https://example.com/menu?lang=en&utm_campaign=x",
    });
    expect(jsonLd.url).toBe("https://example.com/menu?lang=en");
    expect(jsonLd["@id"]).toBe("https://example.com/#business");
  });

  it("never emits aggregateRating or review", () => {
    const { jsonLd } = buildLocalBusinessSchema(FULL, TODAY);
    expect(jsonLd).not.toHaveProperty("aggregateRating");
    expect(jsonLd).not.toHaveProperty("review");
  });

  it("leaks nothing of a hidden address, even when the row still holds one", () => {
    const content = buildLocalBusinessSchema(
      {
        ...FULL,
        serviceArea: {
          businessType: "CUSTOMER_LOCATION_ONLY",
          places: { placeInfos: [{ placeName: "Dubai" }, { placeName: "" }] },
          regionCode: "AE",
        },
      },
      TODAY,
    );
    const json = JSON.stringify(content.jsonLd);
    expect(json).not.toContain("Sheikh Zayed");
    expect(json).not.toContain("25.2048");
    expect(content.jsonLd).not.toHaveProperty("address");
    expect(content.jsonLd).not.toHaveProperty("geo");
    expect(content.jsonLd.areaServed).toEqual(["Dubai"]);
    expect(content.addressHidden).toBe(true);
    expect(content.issues).toContainEqual({ level: "info", key: "address_hidden" });
    expect(content.issues.some((i) => i.key === "address_missing")).toBe(false);
  });

  it("treats the sync's placeholder name as missing", () => {
    const { jsonLd, issues } = buildLocalBusinessSchema({
      ...FULL,
      locationName: "Unnamed Location",
    });
    expect(jsonLd).not.toHaveProperty("name");
    expect(issues[0]).toEqual({ level: "error", key: "name_missing" });
  });

  it("invents nothing for an empty profile and flags what is required", () => {
    const { jsonLd, issues } = buildLocalBusinessSchema(EMPTY);
    expect(jsonLd).toEqual({ "@context": "https://schema.org", "@type": "LocalBusiness" });
    expect(issues.filter((i) => i.level === "error").map((i) => i.key)).toEqual([
      "name_missing",
      "address_missing",
    ]);
    expect(issues).toContainEqual({ level: "info", key: "generic_type" });
  });

  it("never mixes one profile's details into another's", () => {
    const first = buildLocalBusinessSchema(FULL, TODAY);
    const second = buildLocalBusinessSchema(
      {
        ...EMPTY,
        locationName: "Other Lounge",
        phone: "+971 4 111 1111",
        address: { addressLines: ["Marasi Dr"], regionCode: "AE" },
      },
      TODAY,
    );
    const json = JSON.stringify(second.jsonLd);
    for (const value of ["Club One", "40000000", "Sheikh Zayed", "clubone", "instagram"]) {
      expect(json).not.toContain(value);
    }
    expect(JSON.stringify(first.jsonLd)).toContain("Club One");
  });

  it("does not throw on odd input", () => {
    const odd = {
      ...EMPTY,
      address: "Dubai",
      serviceArea: "hidden",
      latitude: "not a number",
      longitude: "55",
      regularHours: { periods: "all day" },
      specialHours: 7,
      socialProfiles: ["x"],
      metadata: 42,
      websiteUrl: "not a url",
    } as unknown as LocalBusinessSource;
    expect(() => buildLocalBusinessSchema(odd)).not.toThrow();
    const { jsonLd } = buildLocalBusinessSchema(odd);
    expect(jsonLd).not.toHaveProperty("geo");
    expect(jsonLd).not.toHaveProperty("address");
  });
});

describe("saved schema reports", () => {
  it("still opens a report saved before checks existed", () => {
    const body = parseReportBody("schema", {
      jsonLd: { "@type": "NightClub" },
      missing: ["phone"],
    });
    expect(body?.kind).toBe("schema");
    if (body?.kind !== "schema") return;
    expect(body.content.missing).toEqual(["phone"]);
    expect(body.content.issues).toEqual([]);
    expect(body.content.addressHidden).toBe(false);
  });
});

describe("jsonLdScriptTag", () => {
  it("restores the reading order that jsonb storage loses", () => {
    const tag = jsonLdScriptTag({
      geo: {},
      name: "A",
      "@id": "https://a.example/#business",
      "@type": "NightClub",
      "@context": "https://schema.org",
    });
    expect(tag.indexOf("@context")).toBeLessThan(tag.indexOf('"@type"'));
    expect(tag.indexOf('"@type"')).toBeLessThan(tag.indexOf('"@id"'));
    expect(tag.indexOf('"@id"')).toBeLessThan(tag.indexOf('"name"'));
    expect(tag.indexOf('"name"')).toBeLessThan(tag.indexOf('"geo"'));
  });

  it("wraps pretty JSON in a JSON-LD script tag that a value cannot close", () => {
    const tag = jsonLdScriptTag({ name: "A</script><b>" });
    expect(tag).toBe(
      '<script type="application/ld+json">\n{\n  "name": "A\\u003c/script>\\u003cb>"\n}\n</script>',
    );
    const json = tag.split("\n").slice(1, -1).join("\n");
    expect(JSON.parse(json)).toEqual({ name: "A</script><b>" });
  });
});
