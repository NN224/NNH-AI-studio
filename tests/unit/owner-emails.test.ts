import { describe, expect, it } from "@jest/globals";
import { isOwnerEmail } from "@/lib/config/owner";

describe("isOwnerEmail", () => {
  it("accepts the admin account", () => {
    expect(isOwnerEmail("admin@nnh.ae")).toBe(true);
  });

  it("rejects every other account, including the former second owner", () => {
    expect(isOwnerEmail("nnh.ai.studio@gmail.com")).toBe(false);
    expect(isOwnerEmail("someone@example.com")).toBe(false);
  });

  it("rejects empty and missing emails", () => {
    expect(isOwnerEmail("")).toBe(false);
    expect(isOwnerEmail("  ")).toBe(false);
    expect(isOwnerEmail(null)).toBe(false);
    expect(isOwnerEmail(undefined)).toBe(false);
  });
});
