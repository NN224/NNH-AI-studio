import type { MetadataRoute } from "next";
import { getAllPosts } from "@/lib/blog";
import { getAllComparisonSlugs } from "./compare/comparisons";
import { getAllAlternativeSlugs } from "./alternatives/alternatives";

const BASE_URL = "https://nnh.ae";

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
];

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();

  const pageEntries = publicPages.map((page) => ({
    url: `${BASE_URL}${page.path}`,
    lastModified: now,
    changeFrequency: page.changeFrequency,
    priority: page.priority,
    alternates: {
      languages: {
        en: `${BASE_URL}${page.path}`,
        ar: `${BASE_URL}/ar${page.path}`,
      },
    },
  }));

  const blogPosts = getAllPosts("en");
  const blogEntries = blogPosts.map((post) => ({
    url: `${BASE_URL}/blog/${post.slug}`,
    lastModified: new Date(
      post.updatedAt !== null &&
        post.updatedAt !== undefined &&
        post.updatedAt !== ""
        ? post.updatedAt
        : post.date,
    ),
    changeFrequency: "monthly" as const,
    priority: 0.6,
    alternates: {
      languages: {
        en: `${BASE_URL}/blog/${post.slug}`,
        ar: `${BASE_URL}/ar/blog/${post.slug}`,
      },
    },
  }));

  const comparisonEntries = getAllComparisonSlugs().map((slug) => ({
    url: `${BASE_URL}/compare/${slug}`,
    lastModified: now,
    changeFrequency: "monthly" as const,
    priority: 0.8,
    alternates: {
      languages: {
        en: `${BASE_URL}/compare/${slug}`,
        ar: `${BASE_URL}/ar/compare/${slug}`,
      },
    },
  }));

  const alternativeEntries = getAllAlternativeSlugs().map((slug) => ({
    url: `${BASE_URL}/alternatives/${slug}`,
    lastModified: now,
    changeFrequency: "monthly" as const,
    priority: 0.8,
    alternates: {
      languages: {
        en: `${BASE_URL}/alternatives/${slug}`,
        ar: `${BASE_URL}/ar/alternatives/${slug}`,
      },
    },
  }));

  return [
    ...pageEntries,
    ...blogEntries,
    ...comparisonEntries,
    ...alternativeEntries,
  ];
}
