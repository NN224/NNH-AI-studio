import { describe, expect, it } from "@jest/globals";
import {
  isGoogleLocationLive,
  locationSyncSkipReason,
} from "@/lib/locations/google-live";

describe("isGoogleLocationLive", () => {
  it("is live only when Google sends hasVoiceOfMerchant: true", () => {
    expect(isGoogleLocationLive({ hasVoiceOfMerchant: true })).toBe(true);
  });

  it("is not live when Google sends false", () => {
    expect(isGoogleLocationLive({ hasVoiceOfMerchant: false })).toBe(false);
  });

  it("is not live when the key is missing (unverified profile)", () => {
    expect(isGoogleLocationLive({ mapsUri: "https://maps.google.com" })).toBe(
      false,
    );
    expect(isGoogleLocationLive(null)).toBe(false);
    expect(isGoogleLocationLive(undefined)).toBe(false);
  });

  it("is not live for non-boolean values", () => {
    expect(isGoogleLocationLive({ hasVoiceOfMerchant: "true" })).toBe(false);
    expect(isGoogleLocationLive({ hasVoiceOfMerchant: 1 })).toBe(false);
    expect(isGoogleLocationLive("hasVoiceOfMerchant")).toBe(false);
  });
});

describe("locationSyncSkipReason", () => {
  it("lets a live, active location run", () => {
    expect(
      locationSyncSkipReason({ pausedAt: null, isLiveOnGoogle: true }, false),
    ).toBeNull();
  });

  it("skips a location that is not live on Google, paused or not", () => {
    expect(
      locationSyncSkipReason({ pausedAt: null, isLiveOnGoogle: false }, false),
    ).toBe("not_live_on_google");
    expect(
      locationSyncSkipReason(
        { pausedAt: new Date(), isLiveOnGoogle: false },
        false,
      ),
    ).toBe("not_live_on_google");
  });

  it("skips a paused live location, also when pausedAt came back as a string", () => {
    expect(
      locationSyncSkipReason(
        { pausedAt: new Date(), isLiveOnGoogle: true },
        false,
      ),
    ).toBe("paused");
    expect(
      locationSyncSkipReason(
        {
          pausedAt: "2026-11-13T04:00:00.000Z",
          isLiveOnGoogle: true,
        },
        false,
      ),
    ).toBe("paused");
  });

  it("skips every location of a demo account before anything else", () => {
    expect(
      locationSyncSkipReason({ pausedAt: null, isLiveOnGoogle: true }, true),
    ).toBe("demo_account");
    expect(
      locationSyncSkipReason(
        { pausedAt: new Date(), isLiveOnGoogle: false },
        true,
      ),
    ).toBe("demo_account");
  });
});
