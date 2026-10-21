import {
  PASSWORD_COMPLEXITY_REGEX,
  newPasswordSchema,
  checkUserHasPassword,
} from "@/lib/account/password";

describe("account-security pure logic", () => {
  describe("password complexity rules", () => {
    it("accepts valid passwords with uppercase, lowercase, and digit and min length 8", () => {
      expect(newPasswordSchema.safeParse("Secret123").success).toBe(true);
      expect(newPasswordSchema.safeParse("P@ssw0rd!").success).toBe(true);
      expect(newPasswordSchema.safeParse("Abcd5678xyz").success).toBe(true);
    });

    it("rejects passwords shorter than 8 characters", () => {
      const result = newPasswordSchema.safeParse("Pass1");
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.issues[0].message).toBe(
          "Password must be at least 8 characters",
        );
      }
    });

    it("rejects passwords without uppercase letters", () => {
      const result = newPasswordSchema.safeParse("password123");
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.issues[0].message).toBe(
          "Password must contain uppercase, lowercase, and number",
        );
      }
    });

    it("rejects passwords without lowercase letters", () => {
      const result = newPasswordSchema.safeParse("PASSWORD123");
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.issues[0].message).toBe(
          "Password must contain uppercase, lowercase, and number",
        );
      }
    });

    it("rejects passwords without numbers", () => {
      const result = newPasswordSchema.safeParse("PasswordPassword");
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.issues[0].message).toBe(
          "Password must contain uppercase, lowercase, and number",
        );
      }
    });

    it("matches raw regex directly", () => {
      expect(PASSWORD_COMPLEXITY_REGEX.test("Aa1")).toBe(true);
      expect(PASSWORD_COMPLEXITY_REGEX.test("alllower1")).toBe(false);
      expect(PASSWORD_COMPLEXITY_REGEX.test("ALLUPPER1")).toBe(false);
      expect(PASSWORD_COMPLEXITY_REGEX.test("NoNumbersHere")).toBe(false);
    });
  });

  describe("checkUserHasPassword", () => {
    it("identifies password user when email identity exists", () => {
      const user = {
        identities: [{ provider: "email" }, { provider: "google" }],
      };
      const info = checkUserHasPassword(user);
      expect(info.hasPassword).toBe(true);
      expect(info.signInMethods).toEqual(["email", "google"]);
    });

    it("identifies oauth-only user without password", () => {
      const user = {
        identities: [{ provider: "google" }],
      };
      const info = checkUserHasPassword(user);
      expect(info.hasPassword).toBe(false);
      expect(info.signInMethods).toEqual(["google"]);
    });

    it("falls back to app_metadata when identities is empty", () => {
      const userWithEmailInMetadata = {
        identities: [],
        app_metadata: { providers: ["email"] },
      };
      const info = checkUserHasPassword(userWithEmailInMetadata);
      expect(info.hasPassword).toBe(true);
      expect(info.signInMethods).toEqual(["email"]);
    });
  });
});
