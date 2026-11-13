import { getAuthUrl, getGoogleRedirectUri } from "@/lib/google/auth";

describe("getGoogleRedirectUri", () => {
  const env = { ...process.env };
  afterEach(() => {
    process.env = { ...env };
  });

  it("follows the request origin in development", () => {
    process.env = {
      ...env,
      NODE_ENV: "development",
      GOOGLE_REDIRECT_URI: "https://nnh.ae/auth/callback",
    };
    expect(getGoogleRedirectUri("http://localhost:5050/")).toBe(
      "http://localhost:5050/auth/callback",
    );
  });

  it("uses GOOGLE_REDIRECT_URI outside development", () => {
    process.env = {
      ...env,
      NODE_ENV: "production",
      GOOGLE_REDIRECT_URI: "https://nnh.ae/auth/callback",
    };
    expect(getGoogleRedirectUri("http://localhost:5050")).toBe(
      "https://nnh.ae/auth/callback",
    );
  });

  it("uses GOOGLE_REDIRECT_URI in development when no origin is known", () => {
    process.env = {
      ...env,
      NODE_ENV: "development",
      GOOGLE_REDIRECT_URI: "https://nnh.ae/auth/callback",
    };
    expect(getGoogleRedirectUri(null)).toBe("https://nnh.ae/auth/callback");
  });
});

describe("getAuthUrl", () => {
  const env = { ...process.env };
  afterEach(() => {
    process.env = { ...env };
  });
  const url = (loginHint?: string): URL => {
    process.env = {
      ...env,
      GOOGLE_CLIENT_ID: "client-id",
      GOOGLE_CLIENT_SECRET: "client-secret",
    };
    return new URL(
      getAuthUrl("state", "https://nnh.ae/auth/callback", loginHint),
    );
  };

  it("points Google at the account being reconnected", () => {
    expect(url("info@example.com").searchParams.get("login_hint")).toBe(
      "info@example.com",
    );
  });

  it("leaves the account chooser open for a new connection", () => {
    expect(url().searchParams.has("login_hint")).toBe(false);
  });
});
