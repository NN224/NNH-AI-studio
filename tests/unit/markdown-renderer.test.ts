import { describe, expect, it } from "@jest/globals";
import { resolveMarkdownHref } from "@/lib/agent/markdown-links";

describe("markdown renderer links", () => {
  it("rewrites tab shortcuts against the location base path", () => {
    expect(
      resolveMarkdownHref("/reviews", "/dashboard/locations/location-1"),
    ).toEqual({
      href: "/dashboard/locations/location-1/reviews",
      isInternal: true,
      isTabLink: true,
    });
  });

  it("keeps full internal app paths intact", () => {
    expect(
      resolveMarkdownHref(
        "/dashboard/locations/location-1/posts",
        "/dashboard/locations/location-1",
      ),
    ).toEqual({
      href: "/dashboard/locations/location-1/posts",
      isInternal: true,
      isTabLink: false,
    });
  });

  it("rejects unsafe links", () => {
    expect(resolveMarkdownHref("javascript:alert(1)")).toBeNull();
  });
});
