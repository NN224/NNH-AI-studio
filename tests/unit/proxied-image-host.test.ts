import { describe, expect, it } from "@jest/globals";
import { isProxiedImageHost } from "@/lib/images/proxied-image-host";

describe("isProxiedImageHost", () => {
  it("proxies Google and Supabase photo hosts", () => {
    expect(isProxiedImageHost("https://lh3.googleusercontent.com/abc")).toBe(true);
    expect(isProxiedImageHost("https://lh5.ggpht.com/x")).toBe(true);
    expect(isProxiedImageHost("https://abc.supabase.co/storage/v1/x.jpg")).toBe(true);
  });

  it("loads other hosts and invalid URLs directly", () => {
    expect(isProxiedImageHost("https://images.unsplash.com/photo")).toBe(false);
    expect(isProxiedImageHost("https://evilgoogleusercontent.com/x")).toBe(false);
    expect(isProxiedImageHost("not a url")).toBe(false);
  });
});
