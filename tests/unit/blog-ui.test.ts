import { describe, expect, it } from "@jest/globals";
import {
  getBlogCategoryLabel,
  getBlogReadTimeLabel,
  getBlogUiCopy,
} from "@/lib/blog-ui";

describe("blog ui helpers", () => {
  it("returns localized page copy", () => {
    expect(getBlogUiCopy("en").headerTitle).toBe("Blog");
    expect(getBlogUiCopy("ar").headerTitle).toBe("المدونة");
  });

  it("returns localized category labels", () => {
    expect(getBlogCategoryLabel("local-seo", "en")).toBe("Local SEO");
    expect(getBlogCategoryLabel("local-seo", "ar")).toBe("تحسين محركات البحث المحلية");
  });

  it("formats reading time labels per locale", () => {
    expect(getBlogReadTimeLabel(5, "en")).toBe("5 min read");
    expect(getBlogReadTimeLabel(5, "ar")).toBe("5 دقائق للقراءة");
  });
});
