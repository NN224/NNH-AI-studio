import type React from "react";
import type { Metadata } from "next";
import { getLocale } from "next-intl/server";
import { SiteHeader } from "@/components/marketing/site-header";
import { SiteFooter } from "@/components/marketing/site-footer";
import { BlogHeader } from "@/components/blog/blog-header";
import { BlogList } from "@/components/blog/blog-list";
import { getAllPosts, getAllCategories } from "@/lib/blog";
import { getBlogUiCopy } from "@/lib/blog-ui";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  const contentLocale = locale === "ar" ? "ar" : "en";
  const copy = getBlogUiCopy(contentLocale);

  return {
    title: copy.metaTitle,
    description: copy.metaDescription,
    keywords: [
      "local SEO blog",
      "Google Business Profile tips",
      "review management guide",
      "AI review responses",
      "multi-location SEO",
    ],
    alternates: {
      canonical: "https://nnh.ae/blog",
      languages: {
        en: "https://nnh.ae/blog",
        ar: "https://nnh.ae/ar/blog",
        "x-default": "https://nnh.ae/blog",
      },
    },
    openGraph: {
      title: `${copy.metaTitle} | NNH AI Studio`,
      description: copy.metaDescription,
      url: "https://nnh.ae/blog",
      type: "website",
    },
  };
}

type BlogPageProps = {
  searchParams: Promise<{ category?: string }>;
};

export default async function BlogPage({
  searchParams,
}: BlogPageProps): Promise<React.ReactElement> {
  const locale = await getLocale();
  const preferredLocale = locale === "ar" ? "ar" : "en";
  const params = await searchParams;
  const category = params.category;

  const localizedPosts = getAllPosts(preferredLocale);
  const contentLocale =
    localizedPosts.length > 0 ? preferredLocale : ("en" as const);
  const allPosts =
    contentLocale === preferredLocale ? localizedPosts : getAllPosts("en");
  const categories = getAllCategories(contentLocale);
  const posts =
    category !== null && category !== undefined && category !== ""
      ? allPosts.filter((p) => p.category === category)
      : allPosts;

  return (
    <div className="min-h-screen bg-[#09090b]">
      <SiteHeader />
      <main className="mx-auto max-w-7xl px-4 pb-20 pt-32 sm:px-6 lg:px-8">
        <BlogHeader locale={contentLocale} />
        <BlogList
          posts={posts}
          categories={categories}
          locale={contentLocale}
          activeCategory={category}
        />
      </main>
      <SiteFooter />
    </div>
  );
}
