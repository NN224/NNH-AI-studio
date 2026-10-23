import { getGoogleRedirectUri } from "@/lib/google/auth";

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
