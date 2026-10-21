import {
  DEFAULT_PORTAL_RETURN_PATH,
  resolvePortalReturnUrl,
} from "@/lib/billing/portal-return";
import { getAppUrl } from "@/lib/utils";

describe("stripe portal return URL resolution", () => {
  const baseUrl = getAppUrl();

  it("uses the default path when path is undefined, null, or empty", () => {
    expect(resolvePortalReturnUrl(undefined)).toBe(
      `${baseUrl}${DEFAULT_PORTAL_RETURN_PATH}`,
    );
    expect(resolvePortalReturnUrl(null)).toBe(
      `${baseUrl}${DEFAULT_PORTAL_RETURN_PATH}`,
    );
    expect(resolvePortalReturnUrl("")).toBe(
      `${baseUrl}${DEFAULT_PORTAL_RETURN_PATH}`,
    );
  });

  it("rejects open redirects and falls back to default portal return path", () => {
    expect(resolvePortalReturnUrl("https://evil.com")).toBe(
      `${baseUrl}${DEFAULT_PORTAL_RETURN_PATH}`,
    );
    expect(resolvePortalReturnUrl("http://attacker.com/malicious")).toBe(
      `${baseUrl}${DEFAULT_PORTAL_RETURN_PATH}`,
    );
    expect(resolvePortalReturnUrl("//evil.com")).toBe(
      `${baseUrl}${DEFAULT_PORTAL_RETURN_PATH}`,
    );
    expect(resolvePortalReturnUrl("javascript:alert(1)")).toBe(
      `${baseUrl}${DEFAULT_PORTAL_RETURN_PATH}`,
    );
  });

  it("resolves valid internal paths against app URL", () => {
    expect(resolvePortalReturnUrl("/dashboard/settings?tab=billing")).toBe(
      `${baseUrl}/dashboard/settings?tab=billing`,
    );
    expect(resolvePortalReturnUrl("/dashboard/subscription")).toBe(
      `${baseUrl}/dashboard/subscription`,
    );
  });
});
