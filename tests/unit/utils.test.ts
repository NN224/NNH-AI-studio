/**
 * ╔══════════════════════════════════════════════════════════════════════════╗
 * ║   🧪 Utils Tests - NNH AI Studio                                        ║
 * ╚══════════════════════════════════════════════════════════════════════════╝
 */

import { describe, it, expect, jest, beforeAll, afterAll } from "@jest/globals";
import {
  cn,
  sanitizeUrl,
  isValidUrl,
  formatLocaleDate,
  formatTimeAgo,
  toSafeFilename,
} from "@/lib/utils";

describe("Utils", () => {
  let warnSpy: ReturnType<typeof jest.spyOn>;

  beforeAll(() => {
    warnSpy = jest.spyOn(console, "warn").mockImplementation(() => {});
  });

  afterAll(() => {
    warnSpy.mockRestore();
  });

  describe("cn (className merger)", () => {
    it("should merge class names", () => {
      expect(cn("foo", "bar")).toBe("foo bar");
    });

    it("should handle conditional classes", () => {
      const isActive = true;
      const isDisabled = false;
      expect(cn("base", isActive && "active")).toBe("base active");
      expect(cn("base", isDisabled && "disabled")).toBe("base");
    });

    it("should merge Tailwind classes properly", () => {
      expect(cn("px-2 py-1", "px-4")).toBe("py-1 px-4");
      expect(cn("text-red-500", "text-blue-500")).toBe("text-blue-500");
    });

    it("should handle arrays", () => {
      expect(cn(["foo", "bar"])).toBe("foo bar");
    });

    it("should handle objects", () => {
      expect(cn({ foo: true, bar: false })).toBe("foo");
    });

    it("should handle undefined and null", () => {
      expect(cn("foo", undefined, null, "bar")).toBe("foo bar");
    });
  });

  describe("sanitizeUrl", () => {
    describe("valid URLs", () => {
      it("should allow http URLs", () => {
        expect(sanitizeUrl("http://example.com")).toBe("http://example.com/");
      });

      it("should allow https URLs", () => {
        expect(sanitizeUrl("https://example.com")).toBe("https://example.com/");
      });

      it("should allow mailto URLs", () => {
        expect(sanitizeUrl("mailto:test@example.com")).toBe(
          "mailto:test@example.com",
        );
      });

      it("should allow tel URLs", () => {
        expect(sanitizeUrl("tel:+1234567890")).toBe("tel:+1234567890");
      });

      it("should add https to bare domains", () => {
        expect(sanitizeUrl("example.com")).toBe("https://example.com/");
      });

      it("should allow relative URLs starting with /", () => {
        expect(sanitizeUrl("/path/to/page")).toBe("/path/to/page");
      });
    });

    describe("dangerous URLs", () => {
      it("should block javascript: URLs", () => {
        expect(sanitizeUrl("javascript:alert(1)")).toBeNull();
      });

      it("should block data: URLs", () => {
        expect(sanitizeUrl("data:text/html,<script>")).toBeNull();
      });

      it("should block vbscript: URLs", () => {
        expect(sanitizeUrl("vbscript:msgbox(1)")).toBeNull();
      });

      it("should block file: URLs", () => {
        expect(sanitizeUrl("file:///etc/passwd")).toBeNull();
      });

      it("should block protocol-relative URLs", () => {
        expect(sanitizeUrl("//evil.com")).toBeNull();
      });
    });

    describe("edge cases", () => {
      it("should return null for null input", () => {
        expect(sanitizeUrl(null)).toBeNull();
      });

      it("should return null for undefined input", () => {
        expect(sanitizeUrl(undefined)).toBeNull();
      });

      it("should return null for empty string", () => {
        expect(sanitizeUrl("")).toBeNull();
      });

      it("should trim whitespace", () => {
        expect(sanitizeUrl("  https://example.com  ")).toBe(
          "https://example.com/",
        );
      });
    });
  });

  describe("isValidUrl", () => {
    it("should return true for valid URLs", () => {
      expect(isValidUrl("https://example.com")).toBe(true);
      expect(isValidUrl("http://example.com")).toBe(true);
      expect(isValidUrl("/path/to/page")).toBe(true);
    });

    it("should return false for invalid URLs", () => {
      expect(isValidUrl("javascript:alert(1)")).toBe(false);
      expect(isValidUrl(null)).toBe(false);
      expect(isValidUrl("")).toBe(false);
    });
  });

  describe("formatTimeAgo", () => {
    it("should format seconds ago", () => {
      const now = new Date();
      const thirtySecsAgo = new Date(now.getTime() - 30 * 1000);
      expect(formatTimeAgo(thirtySecsAgo.toISOString())).toBe("30s ago");
    });

    it("should format minutes ago", () => {
      const now = new Date();
      const fiveMinsAgo = new Date(now.getTime() - 5 * 60 * 1000);
      expect(formatTimeAgo(fiveMinsAgo.toISOString())).toBe("5m ago");
    });

    it("should format hours ago", () => {
      const now = new Date();
      const threeHoursAgo = new Date(now.getTime() - 3 * 60 * 60 * 1000);
      expect(formatTimeAgo(threeHoursAgo.toISOString())).toBe("3h ago");
    });

    it("should format days ago", () => {
      const now = new Date();
      const twoDaysAgo = new Date(now.getTime() - 2 * 24 * 60 * 60 * 1000);
      expect(formatTimeAgo(twoDaysAgo.toISOString())).toBe("2d ago");
    });
  });

  describe("formatLocaleDate", () => {
    it("should format English locale dates", () => {
      expect(formatLocaleDate("2026-03-16T00:00:00.000Z", "en")).toContain(
        "March",
      );
    });

    it("should format Arabic locale dates with Arabic locale rules", () => {
      expect(formatLocaleDate("2026-03-16T00:00:00.000Z", "ar")).toMatch(
        /٢٠٢٦|2026/,
      );
    });

    it("should return an empty string for invalid dates", () => {
      expect(formatLocaleDate("invalid-date", "en")).toBe("");
    });
  });

  describe("toSafeFilename", () => {
    it("should normalize human-readable text into a safe filename", () => {
      expect(toSafeFilename("Joe's Coffee Shop - Dubai")).toBe(
        "joe-s-coffee-shop-dubai",
      );
    });

    it("should fall back when the input becomes empty", () => {
      expect(toSafeFilename("!!!", "report")).toBe("report");
      expect(toSafeFilename(undefined, "report")).toBe("report");
    });
  });
});
