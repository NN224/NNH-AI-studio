import type { MetadataRoute } from "next";
import { getAllPosts } from "@/lib/blog";
import { getAllComparisonSlugs } from "./compare/comparisons";
import { getAllAlternativeSlugs } from "./alternatives/alternatives";
import { SITE_BASE_URL, localizePath } from "@/lib/i18n/site-locale";

type SitemapPage = {
  path: string;
  changeFrequency: MetadataRoute.Sitemap[number]["changeFrequency"];
  priority: number;
};

const publicPages: SitemapPage[] = [
  { path: "", changeFrequency: "weekly", priority: 1 },
  { path: "/features", changeFrequency: "weekly", priority: 0.9 },
  { path: "/pricing", changeFrequency: "weekly", priority: 0.9 },
  { path: "/about", changeFrequency: "monthly", priority: 0.8 },
  { path: "/contact", changeFrequency: "monthly", priority: 0.8 },
  { path: "/faq", changeFrequency: "monthly", priority: 0.7 },
  { path: "/changelog", changeFrequency: "weekly", priority: 0.7 },
  { path: "/blog", changeFrequency: "weekly", priority: 0.8 },
  { path: "/compare", changeFrequency: "monthly", priority: 0.85 },
  { path: "/tools", changeFrequency: "monthly", priority: 0.85 },
  { path: "/tools/gbp-audit", changeFrequency: "monthly", priority: 0.9 },
  {
    path: "/tools/review-generator",
    changeFrequency: "monthly",
    priority: 0.9,
  },
  { path: "/tools/seo-checklist", changeFrequency: "monthly", priority: 0.9 },
  { path: "/privacy", changeFrequency: "yearly", priority: 0.3 },
  { path: "/terms", changeFrequency: "yearly", priority: 0.3 },
  { path: "/status", changeFrequency: "monthly", priority: 0.5 },
];

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();

  const pageEntries: MetadataRoute.Sitemap = publicPages.flatMap((page) => {
    // The home page is listed with an empty path; localize it as "/".
    const path = page.path === "" ? "/" : page.path;
    const arPath = localizePath(path, "ar");
    const arUrl = `${SITE_BASE_URL}${arPath === "/" ? "" : arPath}`;
    const enUrl = `${SITE_BASE_URL}${localizePath(path, "en")}`;
    const languages = { ar: arUrl, en: enUrl };

    return [
      {
        url: arUrl,
        lastModified: now,
        changeFrequency: page.changeFrequency,
        priority: page.priority,
        alternates: { languages },
      },
      {
        url: enUrl,
        lastModified: now,
        changeFrequency: page.changeFrequency,
        priority: page.priority,
        alternates: { languages },
      },
    ];
  });

  const arPosts = getAllPosts("ar");
  const enPosts = getAllPosts("en");
  const arSlugSet = new Set(arPosts.map((p) => p.slug));
  const enSlugSet = new Set(enPosts.map((p) => p.slug));

  const arBlogEntries: MetadataRoute.Sitemap = arPosts.map((post) => {
    const path = `/blog/${post.slug}`;
    const url = `${SITE_BASE_URL}${localizePath(path, "ar")}`;
    const sharedInEn = enSlugSet.has(post.slug);
    const alternates = sharedInEn
      ? {
          languages: {
            ar: url,
            en: `${SITE_BASE_URL}${localizePath(path, "en")}`,
          },
        }
      : undefined;

    return {
      url,
      lastModified: new Date(
        post.updatedAt !== null &&
          post.updatedAt !== undefined &&
          post.updatedAt !== ""
          ? post.updatedAt
          : post.date,
      ),
      changeFrequency: "monthly" as const,
      priority: 0.6,
      ...(alternates ? { alternates } : {}),
    };
  });

  const enBlogEntries: MetadataRoute.Sitemap = enPosts.map((post) => {
    const path = `/blog/${post.slug}`;
    const url = `${SITE_BASE_URL}${localizePath(path, "en")}`;
    const sharedInAr = arSlugSet.has(post.slug);
    const alternates = sharedInAr
      ? {
          languages: {
            ar: `${SITE_BASE_URL}${localizePath(path, "ar")}`,
            en: url,
          },
        }
      : undefined;

    return {
      url,
      lastModified: new Date(
        post.updatedAt !== null &&
          post.updatedAt !== undefined &&
          post.updatedAt !== ""
          ? post.updatedAt
          : post.date,
      ),
      changeFrequency: "monthly" as const,
      priority: 0.6,
      ...(alternates ? { alternates } : {}),
    };
  });

  const comparisonEntries: MetadataRoute.Sitemap =
    getAllComparisonSlugs().flatMap((slug) => {
      const path = `/compare/${slug}`;
      const arUrl = `${SITE_BASE_URL}${localizePath(path, "ar")}`;
      const enUrl = `${SITE_BASE_URL}${localizePath(path, "en")}`;
      const languages = { ar: arUrl, en: enUrl };

      return [
        {
          url: arUrl,
          lastModified: now,
          changeFrequency: "monthly" as const,
          priority: 0.8,
          alternates: { languages },
        },
        {
          url: enUrl,
          lastModified: now,
          changeFrequency: "monthly" as const,
          priority: 0.8,
          alternates: { languages },
        },
      ];
    });

  const alternativeEntries: MetadataRoute.Sitemap =
    getAllAlternativeSlugs().flatMap((slug) => {
      const path = `/alternatives/${slug}`;
      const arUrl = `${SITE_BASE_URL}${localizePath(path, "ar")}`;
      const enUrl = `${SITE_BASE_URL}${localizePath(path, "en")}`;
      const languages = { ar: arUrl, en: enUrl };

      return [
        {
          url: arUrl,
          lastModified: now,
          changeFrequency: "monthly" as const,
          priority: 0.8,
          alternates: { languages },
        },
        {
          url: enUrl,
          lastModified: now,
          changeFrequency: "monthly" as const,
          priority: 0.8,
          alternates: { languages },
        },
      ];
    });

  return [
    ...pageEntries,
    ...arBlogEntries,
    ...enBlogEntries,
    ...comparisonEntries,
    ...alternativeEntries,
  ];
}
