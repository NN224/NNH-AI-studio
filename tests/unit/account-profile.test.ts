import {
  extractAvatarStoragePath,
  extractFirstAndLastName,
} from "@/lib/account/profile-helpers";

describe("account-profile pure logic", () => {
  describe("extractFirstAndLastName", () => {
    it("reads first and last name from auth metadata if present", () => {
      const meta = {
        first_name: "Mary Jane",
        last_name: "Watson",
      };
      const result = extractFirstAndLastName(meta, "Ignored Full Name");
      expect(result).toEqual({
        firstName: "Mary Jane",
        lastName: "Watson",
      });
    });

    it("supports camelCase firstName and lastName in auth metadata", () => {
      const meta = {
        firstName: "Ada",
        lastName: "Lovelace",
      };
      const result = extractFirstAndLastName(meta);
      expect(result).toEqual({
        firstName: "Ada",
        lastName: "Lovelace",
      });
    });

    it("splits fallback fullName on the first space only", () => {
      const result = extractFirstAndLastName({}, "Mary Jane Watson");
      expect(result).toEqual({
        firstName: "Mary",
        lastName: "Jane Watson",
      });
    });

    it("handles single-word full name correctly without space", () => {
      const result = extractFirstAndLastName(null, "Madonna");
      expect(result).toEqual({
        firstName: "Madonna",
        lastName: "",
      });
    });

    it("handles empty metadata and null full name gracefully", () => {
      const result = extractFirstAndLastName(null, null);
      expect(result).toEqual({
        firstName: "",
        lastName: "",
      });
    });
  });

  describe("extractAvatarStoragePath", () => {
    it("extracts path relative to avatars bucket from Supabase storage public URL", () => {
      const url =
        "https://xyz.supabase.co/storage/v1/object/public/avatars/avatars/user-123.jpg?v=17000000";
      const path = extractAvatarStoragePath(url);
      expect(path).toBe("avatars/user-123.jpg");
    });

    it("extracts legacy direct path without folder prefix if present", () => {
      const url =
        "https://xyz.supabase.co/storage/v1/object/public/avatars/user-123-1718000.png";
      const path = extractAvatarStoragePath(url);
      expect(path).toBe("user-123-1718000.png");
    });

    it("returns null for null, undefined, or invalid URLs", () => {
      expect(extractAvatarStoragePath(null)).toBeNull();
      expect(extractAvatarStoragePath(undefined)).toBeNull();
      expect(extractAvatarStoragePath("not-a-url")).toBeNull();
    });
  });
});
