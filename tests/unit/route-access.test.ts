import { describe, expect, test } from "@jest/globals";
import { isPrivatePath } from "@/lib/supabase/route-access";

describe("isPrivatePath", () => {
  test("the dashboard, onboarding and previews are private", () => {
    expect(isPrivatePath("/dashboard")).toBe(true);
    expect(isPrivatePath("/dashboard/locations/abc/overview")).toBe(true);
    expect(isPrivatePath("/onboarding")).toBe(true);
    expect(isPrivatePath("/preview/design/kit")).toBe(true);
  });
  test("public pages and unknown paths are not, so unknown paths can 404", () => {
    expect(isPrivatePath("/")).toBe(false);
    expect(isPrivatePath("/pricing")).toBe(false);
    expect(isPrivatePath("/blog/some-post")).toBe(false);
    expect(isPrivatePath("/no-such-page")).toBe(false);
    expect(isPrivatePath("/dashboardx")).toBe(false);
  });
});
