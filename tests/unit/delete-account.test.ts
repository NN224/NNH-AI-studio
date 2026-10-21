import {
  isEmailConfirmationMatching,
  getAvatarStoragePaths,
  isStripeSubscriptionCancellable,
} from "@/lib/account/delete-account";

describe("delete-account pure logic", () => {
  describe("isEmailConfirmationMatching", () => {
    it("returns true for identical emails", () => {
      expect(
        isEmailConfirmationMatching("user@example.com", "user@example.com"),
      ).toBe(true);
    });

    it("returns true when cases differ (case-insensitive)", () => {
      expect(
        isEmailConfirmationMatching("User@Example.COM", "user@example.com"),
      ).toBe(true);
      expect(
        isEmailConfirmationMatching("admin@domain.ae", "ADMIN@DOMAIN.AE"),
      ).toBe(true);
    });

    it("returns true when leading or trailing whitespace exists (trimmed)", () => {
      expect(
        isEmailConfirmationMatching("  user@example.com ", "user@example.com"),
      ).toBe(true);
      expect(
        isEmailConfirmationMatching("user@example.com", "  user@example.com\t"),
      ).toBe(true);
    });

    it("returns false for mismatched emails", () => {
      expect(
        isEmailConfirmationMatching("alice@example.com", "bob@example.com"),
      ).toBe(false);
      expect(
        isEmailConfirmationMatching("user@example.com", "user@other.com"),
      ).toBe(false);
    });

    it("returns false when either email is empty, null, or undefined", () => {
      expect(isEmailConfirmationMatching(null, "user@example.com")).toBe(false);
      expect(isEmailConfirmationMatching("user@example.com", undefined)).toBe(
        false,
      );
      expect(isEmailConfirmationMatching("", "")).toBe(false);
      expect(isEmailConfirmationMatching("   ", "   ")).toBe(false);
    });
  });

  describe("getAvatarStoragePaths", () => {
    const userId = "123e4567-e89b-12d3-a456-426614174000";

    it("includes standard image extensions for the user id", () => {
      const paths = getAvatarStoragePaths(userId, null);
      expect(paths).toContain(`avatars/${userId}.jpg`);
      expect(paths).toContain(`avatars/${userId}.jpeg`);
      expect(paths).toContain(`avatars/${userId}.png`);
      expect(paths).toContain(`avatars/${userId}.webp`);
      expect(paths.length).toBe(4);
    });

    it("extracts and includes custom avatar storage path from URL if present", () => {
      const avatarUrl = `https://project.supabase.co/storage/v1/object/public/avatars/custom-folder/${userId}.png`;
      const paths = getAvatarStoragePaths(userId, avatarUrl);
      expect(paths).toContain(`custom-folder/${userId}.png`);
      expect(paths).toContain(`avatars/${userId}.png`);
      expect(paths.length).toBe(5);
    });

    it("handles invalid or non-matching avatar URLs gracefully without error", () => {
      const paths = getAvatarStoragePaths(userId, "not-a-valid-url");
      expect(paths).toContain(`avatars/${userId}.png`);
      expect(paths.length).toBe(4);
    });
  });

  describe("isStripeSubscriptionCancellable", () => {
    it("returns true for active, trialing, past_due, and unpaid subscriptions", () => {
      expect(isStripeSubscriptionCancellable("active")).toBe(true);
      expect(isStripeSubscriptionCancellable("trialing")).toBe(true);
      expect(isStripeSubscriptionCancellable("past_due")).toBe(true);
      expect(isStripeSubscriptionCancellable("unpaid")).toBe(true);
    });

    it("returns false for already canceled or terminal statuses", () => {
      expect(isStripeSubscriptionCancellable("canceled")).toBe(false);
      expect(isStripeSubscriptionCancellable("incomplete_expired")).toBe(false);
    });

    it("returns false for null, undefined, or empty values", () => {
      expect(isStripeSubscriptionCancellable(null)).toBe(false);
      expect(isStripeSubscriptionCancellable(undefined)).toBe(false);
      expect(isStripeSubscriptionCancellable("")).toBe(false);
    });
  });
});
