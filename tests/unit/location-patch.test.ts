import { describe, expect, it } from "@jest/globals";
import {
  buildLocationPatch,
  normalizePhoneNumber,
  type LocationRowLike,
} from "@/lib/google/location-patch";

describe("location-patch builder", () => {
  const baseLocation: LocationRowLike = {
    googleLocationId: "locations/12345",
    locationName: "Test Clinic",
    phone: "+97141234567",
    websiteUrl: "https://example.com",
    description: "A friendly dental clinic in Dubai.",
    primaryCategoryId: "gcid:dental_clinic",
    primaryCategory: "Dental clinic",
    additionalCategories: [],
    regularHours: {
      periods: [
        {
          openDay: "MONDAY",
          closeDay: "MONDAY",
          openTime: { hours: 9, minutes: 0 },
          closeTime: { hours: 18, minutes: 0 },
        },
      ],
    },
    specialHours: [],
    serviceArea: null,
    address: {
      regionCode: "AE",
      locality: "Dubai",
      addressLines: ["Al Wasl Road"],
    },
  };

  it("includes only changed fields in mask", () => {
    const patch = buildLocationPatch(baseLocation, {
      title: "Updated Clinic Name",
      phone: "+97141234567", // unchanged
      websiteUrl: "https://example.com", // unchanged
    });

    expect(patch.status).toBe("ok");
    if (patch.status === "ok") {
      expect(patch.updateMask).toEqual(["title"]);
      expect(patch.payload).toEqual({ title: "Updated Clinic Name" });
      expect(patch.dbUpdate).toEqual({ locationName: "Updated Clinic Name" });
    }
  });

  it("normalizes UAE local phone numbers 04 123 4567 and 050 123 4567 to +971", () => {
    const landline = normalizePhoneNumber("04 123 4567", "AE");
    expect(landline).toEqual({ valid: true, e164: "+97141234567" });

    const mobile = normalizePhoneNumber("050 123 4567", "AE");
    expect(mobile).toEqual({ valid: true, e164: "+971501234567" });

    const patch = buildLocationPatch(baseLocation, {
      phone: "050 123 4567",
    });

    expect(patch.status).toBe("ok");
    if (patch.status === "ok") {
      expect(patch.updateMask).toContain("phoneNumbers");
      expect(patch.payload.phoneNumbers).toEqual({
        primaryPhone: "+971501234567",
      });
      expect(patch.dbUpdate.phone).toBe("+971501234567");
    }
  });

  it("returns invalid status for an invalid phone number", () => {
    const patch = buildLocationPatch(baseLocation, {
      phone: "invalid-phone-string",
    });

    expect(patch.status).toBe("invalid");
    if (patch.status === "invalid") {
      expect(patch.field).toBe("phone");
      expect(patch.reason).toBe("Invalid phone number format");
    }
  });

  it("adds mask with empty value when clearing website, phone, and description", () => {
    const patch = buildLocationPatch(baseLocation, {
      phone: null,
      websiteUrl: null,
      description: null,
    });

    expect(patch.status).toBe("ok");
    if (patch.status === "ok") {
      expect(patch.updateMask).toContain("phoneNumbers");
      expect(patch.updateMask).toContain("websiteUri");
      expect(patch.updateMask).toContain("profile.description");

      expect(patch.payload.phoneNumbers).toEqual({});
      expect(patch.payload.websiteUri).toBeNull();
      expect(patch.payload.profile).toEqual({ description: null });

      expect(patch.dbUpdate.phone).toBeNull();
      expect(patch.dbUpdate.websiteUrl).toBeNull();
      expect(patch.dbUpdate.description).toBeNull();
    }
  });

  it("maps special hours isClosed to closed and drops open/close times", () => {
    const patch = buildLocationPatch(baseLocation, {
      specialHours: [
        {
          startDate: { year: 2026, month: 12, day: 25 },
          isClosed: true,
          openTime: { hours: 9, minutes: 0 },
          closeTime: { hours: 17, minutes: 0 },
        },
      ],
    });

    expect(patch.status).toBe("ok");
    if (patch.status === "ok") {
      expect(patch.updateMask).toContain("specialHours");
      const specialPeriods = (
        patch.payload.specialHours as { specialHourPeriods: unknown[] }
      ).specialHourPeriods;

      expect(specialPeriods).toEqual([
        {
          startDate: { year: 2026, month: 12, day: 25 },
          endDate: { year: 2026, month: 12, day: 25 },
          closed: true,
        },
      ]);
    }
  });

  it("sets serviceArea businessType to CUSTOMER_AND_BUSINESS_LOCATION with address and CUSTOMER_LOCATION_ONLY without address", () => {
    const serviceAreaInput = {
      places: {
        places: [{ placeName: "Dubai Marina", placeId: "ChIJ123" }],
      },
    };

    // Location with storefront address
    const patchWithAddress = buildLocationPatch(baseLocation, {
      serviceArea: serviceAreaInput,
    });

    expect(patchWithAddress.status).toBe("ok");
    if (patchWithAddress.status === "ok") {
      const sa = patchWithAddress.payload.serviceArea as { businessType: string };
      expect(sa.businessType).toBe("CUSTOMER_AND_BUSINESS_LOCATION");
    }

    // Location without storefront address
    const locationWithoutAddress: LocationRowLike = {
      ...baseLocation,
      address: null,
    };

    const patchWithoutAddress = buildLocationPatch(locationWithoutAddress, {
      serviceArea: serviceAreaInput,
    });

    expect(patchWithoutAddress.status).toBe("ok");
    if (patchWithoutAddress.status === "ok") {
      const sa = patchWithoutAddress.payload.serviceArea as { businessType: string };
      expect(sa.businessType).toBe("CUSTOMER_LOCATION_ONLY");
    }
  });

  it("never includes storefrontAddress in updateMask or payload", () => {
    const patch = buildLocationPatch(baseLocation, {
      title: "New Title",
      phone: "+971501234567",
      websiteUrl: "https://newsite.com",
      description: "Updated description",
      serviceArea: {
        places: {
          places: [{ placeName: "JBR", placeId: "ChIJ456" }],
        },
      },
    });

    expect(patch.status).toBe("ok");
    if (patch.status === "ok") {
      expect(patch.updateMask).not.toContain("storefrontAddress");
      expect(patch.payload).not.toHaveProperty("storefrontAddress");
      expect(patch.dbUpdate).not.toHaveProperty("address");
      expect(patch.dbUpdate).not.toHaveProperty("storefrontAddress");
    }
  });
});

describe("location-patch unchanged values in a different format", () => {
  const stored: LocationRowLike = {
    googleLocationId: "locations/999",
    locationName: "Venue",
    phone: "058 883 9119",
    websiteUrl: "https://venue.ae/",
    description: "Late night lounge. ",
    regularHours: {
      periods: [
        { openDay: "FRIDAY", closeDay: "SATURDAY", openTime: { hours: 21 }, closeTime: { hours: 3 } },
      ],
    },
    specialHours: [{ startDate: { year: 2026, month: 12, day: 2 }, closed: true }],
    socialProfiles: { instagram: "https://instagram.com/venue", tiktok: null },
    address: { addressLines: ["Marasi Dr"], regionCode: "AE" },
  };

  it("does not push a section saved without edits", () => {
    const result = buildLocationPatch(stored, {
      phone: "058 883 9119",
      websiteUrl: "venue.ae",
      description: "Late night lounge.",
      regularHours: {
        periods: [
          {
            openDay: "FRIDAY",
            closeDay: "SATURDAY",
            openTime: { hours: 21, minutes: 0 },
            closeTime: { hours: 3, minutes: 0 },
          },
        ],
      },
      specialHours: [{ startDate: { year: 2026, month: 12, day: 2 }, isClosed: true }],
      socialProfiles: { instagram: "https://instagram.com/venue" },
    });
    expect(result.status).toBe("ok");
    if (result.status !== "ok") return;
    expect(result.updateMask).toEqual([]);
    expect(result.attributes).toBeNull();
  });

  it("still pushes a real phone change", () => {
    const result = buildLocationPatch(stored, { phone: "04 123 4567" });
    expect(result.status === "ok" && result.updateMask).toEqual(["phoneNumbers"]);
  });
});
