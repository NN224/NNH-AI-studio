import {
  SETTINGS_CONNECTED_PATH,
  appendQueryParam,
  buildPostLoginPath,
  resolveGoogleOAuthNextPath,
  sanitizeInternalPath,
} from "@/lib/auth/redirect-utils";
import {
  hasConnectedGoogleAccount,
  hasExpiredGoogleAccount,
  selectPreferredGoogleAccount,
} from "@/lib/auth/google-account-utils";

describe("auth redirect utils", () => {
  it("sanitizes invalid next paths", () => {
    expect(sanitizeInternalPath("https://evil.com", "/dashboard")).toBe(
      "/dashboard",
    );
    expect(sanitizeInternalPath("//evil.com", "/dashboard")).toBe("/dashboard");
  });

  it("preserves valid internal next paths", () => {
    expect(
      sanitizeInternalPath("/dashboard/settings?tab=connected", "/dashboard"),
    ).toBe("/dashboard/settings?tab=connected");
  });

  it("resolves Google OAuth path with onboarding fallback", () => {
    expect(resolveGoogleOAuthNextPath(undefined, false)).toBe(
      "/onboarding?connected=1",
    );
  });

  it("appends query params to internal paths", () => {
    expect(
      appendQueryParam(SETTINGS_CONNECTED_PATH, "error", "server_error"),
    ).toBe(
      "/dashboard/settings?tab=connected&success=google_connected&error=server_error",
    );
  });

  it("builds post-login pricing paths from legacy redirect + plan params", () => {
    expect(buildPostLoginPath("/pricing", "pro")).toBe("/pricing?plan=pro");
    expect(buildPostLoginPath("/dashboard", "pro")).toBe("/dashboard");
  });
});

describe("google account utils", () => {
  const accounts = [
    {
      id: "disconnected",
      status: "disconnected" as const,
      updatedAt: new Date("2026-03-12T10:00:00.000Z"),
    },
    {
      id: "expired",
      status: "expired" as const,
      updatedAt: new Date("2026-03-13T10:00:00.000Z"),
    },
    {
      id: "connected",
      status: "connected" as const,
      updatedAt: new Date("2026-03-14T10:00:00.000Z"),
    },
  ];

  it("prefers connected accounts over expired or disconnected", () => {
    expect(selectPreferredGoogleAccount(accounts)?.id).toBe("connected");
  });

  it("falls back to the newest account inside the same status bucket", () => {
    expect(
      selectPreferredGoogleAccount([
        {
          id: "older",
          status: "connected" as const,
          updatedAt: new Date("2026-03-10T10:00:00.000Z"),
        },
        {
          id: "newer",
          status: "connected" as const,
          updatedAt: new Date("2026-03-15T10:00:00.000Z"),
        },
      ])?.id,
    ).toBe("newer");
  });

  it("detects connected and expired collections accurately", () => {
    expect(hasConnectedGoogleAccount(accounts)).toBe(true);
    expect(hasExpiredGoogleAccount(accounts)).toBe(true);
    expect(hasConnectedGoogleAccount([])).toBe(false);
  });
});
