import { describe, expect, it } from "@jest/globals";
import {
  planDnaUpdate,
  isKeyServicesEmpty,
  isBusinessTypeDefault,
  type ExistingDnaRecord,
  type DnaDefaults,
} from "@/lib/inngest/functions/sync-location-dna";

const mockDefaults: DnaDefaults = {
  businessType: "italian_restaurant",
  keyServices: ["Pasta", "Pizza", "Wine Tasting"],
  voiceTone: "friendly",
  languageStyle: "modern",
  useEmojis: true,
  signature: "The Team",
  refundPolicy: "No refunds on dining.",
  bookingPolicy: "Reservations recommended.",
  neverMention: ["competitors", "bad reviews"],
  allowDiscountOffers: false,
};

describe("isKeyServicesEmpty", () => {
  it("returns true for null or undefined", () => {
    expect(isKeyServicesEmpty(null)).toBe(true);
    expect(isKeyServicesEmpty(undefined)).toBe(true);
  });

  it("returns true for empty array", () => {
    expect(isKeyServicesEmpty([])).toBe(true);
  });

  it("returns false for non-empty array", () => {
    expect(isKeyServicesEmpty(["Catering"])).toBe(false);
  });
});

describe("isBusinessTypeDefault", () => {
  it("returns true for null, undefined, or empty string", () => {
    expect(isBusinessTypeDefault(null)).toBe(true);
    expect(isBusinessTypeDefault(undefined)).toBe(true);
    expect(isBusinessTypeDefault("")).toBe(true);
    expect(isBusinessTypeDefault("   ")).toBe(true);
  });

  it("returns true for 'business' (case-insensitive)", () => {
    expect(isBusinessTypeDefault("business")).toBe(true);
    expect(isBusinessTypeDefault("Business")).toBe(true);
    expect(isBusinessTypeDefault(" BUSINESS ")).toBe(true);
  });

  it("returns false for a customized business type", () => {
    expect(isBusinessTypeDefault("Dental Clinic")).toBe(false);
    expect(isBusinessTypeDefault("restaurant")).toBe(false);
  });
});

describe("planDnaUpdate", () => {
  describe("when customizedAt is set (owner customized)", () => {
    const customizedDate = new Date("2026-05-01T10:00:00Z");

    it("returns null when businessType and keyServices are populated, even on forceRegenerate", () => {
      const existing: ExistingDnaRecord = {
        id: "dna-1",
        customizedAt: customizedDate,
        businessType: "Art Gallery",
        keyServices: ["Exhibitions", "Framing"],
        voiceTone: "formal",
        languageStyle: "traditional",
        useEmojis: false,
        signature: "Director",
        refundPolicy: "All sales final.",
        bookingPolicy: "Private tours by appointment.",
        neverMention: ["discounts"],
        allowDiscountOffers: false,
      };

      // Normal run
      expect(planDnaUpdate(existing, mockDefaults)).toBeNull();

      // forceRegenerate must also respect owner customization
      expect(
        planDnaUpdate(existing, mockDefaults, { forceRegenerate: true }),
      ).toBeNull();
    });

    it("never refreshes a customised DNA whose type differs from the categories", () => {
      const existing: ExistingDnaRecord = {
        id: "dna-1b",
        customizedAt: customizedDate,
        businessType: "restaurant",
        keyServices: ["Dine-in"],
        voiceTone: "formal",
      };

      expect(planDnaUpdate(existing, mockDefaults)).toBeNull();
    });

    it("only fills businessType when businessType is 'business', leaving all voice/policy fields untouched", () => {
      const existing: ExistingDnaRecord = {
        id: "dna-2",
        customizedAt: customizedDate,
        businessType: "business",
        keyServices: ["Specialty Roast", "Espresso"],
        voiceTone: "casual",
        signature: "Barista",
      };

      const plan = planDnaUpdate(existing, mockDefaults, {
        forceRegenerate: true,
      });

      expect(plan).toEqual({
        businessType: mockDefaults.businessType,
      });
      expect(plan?.voiceTone).toBeUndefined();
      expect(plan?.keyServices).toBeUndefined();
      expect(plan?.refundPolicy).toBeUndefined();
      expect(plan?.signature).toBeUndefined();
    });

    it("only fills keyServices when keyServices is empty, leaving all voice/policy fields untouched", () => {
      const existing: ExistingDnaRecord = {
        id: "dna-3",
        customizedAt: customizedDate,
        businessType: "Coffee Shop",
        keyServices: [],
        voiceTone: "witty",
        signature: "Coffee Master",
      };

      const plan = planDnaUpdate(existing, mockDefaults);

      expect(plan).toEqual({
        keyServices: mockDefaults.keyServices,
      });
      expect(plan?.businessType).toBeUndefined();
      expect(plan?.voiceTone).toBeUndefined();
      expect(plan?.signature).toBeUndefined();
    });

    it("fills both businessType and keyServices if both are empty/'business', but preserves voice/policy fields", () => {
      const existing: ExistingDnaRecord = {
        id: "dna-4",
        customizedAt: customizedDate,
        businessType: "business",
        keyServices: null,
        voiceTone: "empathetic",
        useEmojis: true,
      };

      const plan = planDnaUpdate(existing, mockDefaults);

      expect(plan).toEqual({
        businessType: mockDefaults.businessType,
        keyServices: mockDefaults.keyServices,
      });
      expect(plan?.voiceTone).toBeUndefined();
      expect(plan?.useEmojis).toBeUndefined();
    });
  });

  describe("when customizedAt is NOT set (auto-created DNA)", () => {
    it("returns null when the stored type already matches the categories", () => {
      const existing: ExistingDnaRecord = {
        id: "dna-5",
        customizedAt: null,
        businessType: mockDefaults.businessType,
        keyServices: ["Styling"],
      };

      expect(planDnaUpdate(existing, mockDefaults)).toBeNull();
    });

    it("refreshes only the type-derived fields when the stored type differs", () => {
      const existing: ExistingDnaRecord = {
        id: "dna-5b",
        customizedAt: null,
        businessType: "restaurant",
        keyServices: ["VIP Tables & Bottle Service"],
      };

      expect(planDnaUpdate(existing, mockDefaults)).toEqual({
        businessType: mockDefaults.businessType,
        voiceTone: mockDefaults.voiceTone,
        languageStyle: mockDefaults.languageStyle,
        useEmojis: mockDefaults.useEmojis,
        signature: mockDefaults.signature,
        refundPolicy: mockDefaults.refundPolicy,
        bookingPolicy: mockDefaults.bookingPolicy,
        neverMention: mockDefaults.neverMention,
        allowDiscountOffers: mockDefaults.allowDiscountOffers,
      });
    });

    it("returns full update with defaults when forceRegenerate is true", () => {
      const existing: ExistingDnaRecord = {
        id: "dna-6",
        customizedAt: null,
        businessType: "Boutique",
        keyServices: ["Styling"],
      };

      const plan = planDnaUpdate(existing, mockDefaults, {
        forceRegenerate: true,
      });

      expect(plan).toEqual({
        businessType: mockDefaults.businessType,
        keyServices: mockDefaults.keyServices,
        voiceTone: mockDefaults.voiceTone,
        languageStyle: mockDefaults.languageStyle,
        useEmojis: mockDefaults.useEmojis,
        signature: mockDefaults.signature,
        refundPolicy: mockDefaults.refundPolicy,
        bookingPolicy: mockDefaults.bookingPolicy,
        neverMention: mockDefaults.neverMention,
        allowDiscountOffers: mockDefaults.allowDiscountOffers,
      });
    });

    it("returns full update when keyServices is empty", () => {
      const existing: ExistingDnaRecord = {
        id: "dna-7",
        customizedAt: null,
        businessType: "Boutique",
        keyServices: [],
      };

      const plan = planDnaUpdate(existing, mockDefaults);
      expect(plan).not.toBeNull();
      expect(plan?.businessType).toBe(mockDefaults.businessType);
      expect(plan?.voiceTone).toBe(mockDefaults.voiceTone);
    });

    it("returns full update when businessType is 'business'", () => {
      const existing: ExistingDnaRecord = {
        id: "dna-8",
        customizedAt: null,
        businessType: "business",
        keyServices: ["Haircut"],
      };

      const plan = planDnaUpdate(existing, mockDefaults);
      expect(plan).not.toBeNull();
      expect(plan?.businessType).toBe(mockDefaults.businessType);
      expect(plan?.voiceTone).toBe(mockDefaults.voiceTone);
    });
  });
});
