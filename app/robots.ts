import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: [
        "/api/",
        "/dashboard/",
        "/_next/",
        "/onboarding/",
        "/preview/",
        "/preview",
        "/login/",
        "/signup/",
        "/reset-password/",
        "/forgot-password/",
      ],
    },
    sitemap: "https://nnh.ae/sitemap.xml",
  };
}
