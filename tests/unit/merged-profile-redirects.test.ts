import { describe, expect, jest, test } from "@jest/globals";
import { redirect as redirectFn } from "next/navigation";

import AttributesRedirect from "@/app/(dashboard)/dashboard/locations/[id]/attributes/page";
import MediaRedirect from "@/app/(dashboard)/dashboard/locations/[id]/media/page";
import AuditRedirect from "@/app/(dashboard)/dashboard/locations/[id]/audit/page";

// tests/setup.ts mocks next/navigation; redirect is a jest.fn there.
const redirect = redirectFn as unknown as jest.Mock;

describe("old location tabs redirect into the Profile tab", () => {
  const id = "4b4a5658-ded2-4444-91e0-c7e283046b4d";
  const params = Promise.resolve({ id });

  test.each([
    ["attributes", AttributesRedirect, "#attributes"],
    ["media", MediaRedirect, "#photos"],
    ["audit", AuditRedirect, ""],
  ])("/%s", async (_name, page, hash) => {
    redirect.mockClear();
    await page({ params });
    expect(redirect).toHaveBeenCalledWith(
      `/dashboard/locations/${id}/profile${hash}`,
    );
  });
});
