import { describe, it, expect } from "@jest/globals";
import {
  SITE_DEFAULT_LOCALE,
  SITE_LOCALE_HEADER,
  SITE_BASE_URL,
  LOCALIZED_PUBLIC_PREFIXES,
  isLocalizedPublicPath,
  stripLocalePrefix,
  localizePath,
  buildAlternates,
} from "@/lib/i18n/site-locale";

describe("site-locale", () => {
  describe("constants", () => {
    it("should export correct constant values", () => {
      expect(SITE_DEFAULT_LOCALE).toBe("ar");
      expect(SITE_LOCALE_HEADER).toBe("x-site-locale");
      expect(SITE_BASE_URL).toBe("https://nnh.ae");
      expect(LOCALIZED_PUBLIC_PREFIXES).toContain("/pricing");
      expect(LOCALIZED_PUBLIC_PREFIXES).toContain("/features");
    });
  });

  describe("isLocalizedPublicPath", () => {
    it("should return true for root", () => {
      expect(isLocalizedPublicPath("/")).toBe(true);
    });

    it("should return true for public prefixes", () => {
      expect(isLocalizedPublicPath("/pricing")).toBe(true);
      expect(isLocalizedPublicPath("/features")).toBe(true);
      expect(isLocalizedPublicPath("/blog")).toBe(true);
    });

    it("should return true for nested public paths", () => {
      expect(isLocalizedPublicPath("/blog/sample-post")).toBe(true);
      expect(isLocalizedPublicPath("/pricing/enterprise")).toBe(true);
    });

    it("should return true for public paths with query and hash", () => {
      expect(isLocalizedPublicPath("/pricing?plan=pro#faq")).toBe(true);
      expect(isLocalizedPublicPath("/?ref=twitter")).toBe(true);
    });

    it("should return false for non-public paths", () => {
      expect(isLocalizedPublicPath("/login")).toBe(false);
      expect(isLocalizedPublicPath("/dashboard")).toBe(false);
      expect(isLocalizedPublicPath("/dashboard/settings")).toBe(false);
      expect(isLocalizedPublicPath("/onboarding")).toBe(false);
      expect(isLocalizedPublicPath("")).toBe(false);
    });
  });

  describe("stripLocalePrefix", () => {
    it("should strip /en to root", () => {
      expect(stripLocalePrefix("/en")).toEqual({ locale: "en", path: "/" });
      expect(stripLocalePrefix("/en/")).toEqual({ locale: "en", path: "/" });
    });

    it("should strip /en prefix from nested paths", () => {
      expect(stripLocalePrefix("/en/pricing")).toEqual({
        locale: "en",
        path: "/pricing",
      });
      expect(stripLocalePrefix("/en/blog/post-1")).toEqual({
        locale: "en",
        path: "/blog/post-1",
      });
    });

    it("should handle /en with query or hash", () => {
      expect(stripLocalePrefix("/en?ref=1")).toEqual({
        locale: "en",
        path: "/?ref=1",
      });
      expect(stripLocalePrefix("/en#section")).toEqual({
        locale: "en",
        path: "/#section",
      });
    });

    it("should return ar and original path for anything else", () => {
      expect(stripLocalePrefix("/")).toEqual({ locale: "ar", path: "/" });
      expect(stripLocalePrefix("/pricing")).toEqual({
        locale: "ar",
        path: "/pricing",
      });
      expect(stripLocalePrefix("/login")).toEqual({
        locale: "ar",
        path: "/login",
      });
      expect(stripLocalePrefix("/entertainment")).toEqual({
        locale: "ar",
        path: "/entertainment",
      });
    });
  });

  describe("localizePath", () => {
    it("should handle root path", () => {
      expect(localizePath("/", "ar")).toBe("/");
      expect(localizePath("/", "en")).toBe("/en");
    });

    it("should handle nested paths", () => {
      expect(localizePath("/pricing", "ar")).toBe("/pricing");
      expect(localizePath("/pricing", "en")).toBe("/en/pricing");
      expect(localizePath("/blog/post-1", "ar")).toBe("/blog/post-1");
      expect(localizePath("/blog/post-1", "en")).toBe("/en/blog/post-1");
    });

    it("should preserve query and hash", () => {
      expect(localizePath("/pricing?plan=pro#faq", "ar")).toBe(
        "/pricing?plan=pro#faq",
      );
      expect(localizePath("/pricing?plan=pro#faq", "en")).toBe(
        "/en/pricing?plan=pro#faq",
      );
      expect(localizePath("/?ref=google", "en")).toBe("/en?ref=google");
      expect(localizePath("/#features", "en")).toBe("/en#features");
    });

    it("should return non-public paths unchanged", () => {
      expect(localizePath("/login", "ar")).toBe("/login");
      expect(localizePath("/login", "en")).toBe("/login");
      expect(localizePath("/dashboard", "ar")).toBe("/dashboard");
      expect(localizePath("/dashboard", "en")).toBe("/dashboard");
      expect(localizePath("/signup?x=1", "en")).toBe("/signup?x=1");
    });

    it("should return external URLs, mailto, and anchors unchanged", () => {
      expect(localizePath("https://google.com", "en")).toBe(
        "https://google.com",
      );
      expect(localizePath("http://example.com/pricing", "en")).toBe(
        "http://example.com/pricing",
      );
      expect(localizePath("//cdn.example.com", "en")).toBe(
        "//cdn.example.com",
      );
      expect(localizePath("#section", "en")).toBe("#section");
      expect(localizePath("mailto:info@nnh.ae", "en")).toBe(
        "mailto:info@nnh.ae",
      );
      expect(localizePath("tel:+9710000000", "en")).toBe("tel:+9710000000");
    });

    it("should normalize already-prefixed paths correctly", () => {
      expect(localizePath("/en/pricing", "ar")).toBe("/pricing");
      expect(localizePath("/en/pricing", "en")).toBe("/en/pricing");
      expect(localizePath("/en", "ar")).toBe("/");
      expect(localizePath("/en", "en")).toBe("/en");
    });
  });

  describe("buildAlternates", () => {
    it("should return correct canonical and language alternates for root", () => {
      const arAlternates = buildAlternates("/", "ar");
      expect(arAlternates).toEqual({
        canonical: "https://nnh.ae/",
        languages: {
          ar: "https://nnh.ae/",
          en: "https://nnh.ae/en",
          "x-default": "https://nnh.ae/",
        },
      });

      const enAlternates = buildAlternates("/", "en");
      expect(enAlternates).toEqual({
        canonical: "https://nnh.ae/en",
        languages: {
          ar: "https://nnh.ae/",
          en: "https://nnh.ae/en",
          "x-default": "https://nnh.ae/",
        },
      });
    });

    it("should return correct canonical and language alternates for nested path without trailing slash", () => {
      const arAlternates = buildAlternates("/pricing", "ar");
      expect(arAlternates).toEqual({
        canonical: "https://nnh.ae/pricing",
        languages: {
          ar: "https://nnh.ae/pricing",
          en: "https://nnh.ae/en/pricing",
          "x-default": "https://nnh.ae/pricing",
        },
      });

      const enAlternates = buildAlternates("/pricing", "en");
      expect(enAlternates).toEqual({
        canonical: "https://nnh.ae/en/pricing",
        languages: {
          ar: "https://nnh.ae/pricing",
          en: "https://nnh.ae/en/pricing",
          "x-default": "https://nnh.ae/pricing",
        },
      });
    });
  });
});
