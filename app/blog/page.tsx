import type React from "react";
import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { SiteHeader } from "@/components/marketing/site-header";
import { SiteFooter } from "@/components/marketing/site-footer";
import { BlogHeader } from "@/components/blog/blog-header";
import { BlogList } from "@/components/blog/blog-list";
import { getAllPosts, getAllCategories } from "@/lib/blog";
import { buildAlternates } from "@/lib/i18n/site-locale";
import type { Locale } from "@/lib/i18n/locale";

export async function generateMetadata(): Promise<Metadata> {
  const locale = (await getLocale()) as Locale;
  const t = await getTranslations("seo");
  const alternates = buildAlternates("/blog", locale);

  return {
    title: t("blog_title"),
    description: t("blog_description"),
    keywords: [
      "local SEO blog",
      "Google Business Profile tips",
      "review management guide",
      "AI review responses",
      "multi-location SEO",
    ],
    alternates,
    openGraph: {
      title: t("blog_title"),
      description: t("blog_description"),
      url: alternates.canonical,
      type: "website",
      locale: locale === "ar" ? "ar_AE" : "en_US",
      alternateLocale: locale === "ar" ? "en_US" : "ar_AE",
    },
  };
}

type BlogPageProps = {
  searchParams: Promise<{ category?: string }>;
};

export default async function BlogPage({
  searchParams,
}: BlogPageProps): Promise<React.ReactElement> {
  const locale = (await getLocale()) as Locale;
  const currentLocale = locale === "ar" ? "ar" : "en";
  const params = await searchParams;
  const category = params.category;

  const allPosts = getAllPosts(currentLocale);
  const categories = getAllCategories(currentLocale);
  const posts =
    category !== null && category !== undefined && category !== ""
      ? allPosts.filter((p) => p.category === category)
      : allPosts;

  return (
    <div className="min-h-screen bg-[#09090b]">
      <SiteHeader />
      <main className="mx-auto max-w-7xl px-4 pb-20 pt-32 sm:px-6 lg:px-8">
        <BlogHeader locale={currentLocale} />
        <BlogList
          posts={posts}
          categories={categories}
          locale={currentLocale}
          activeCategory={category}
        />
      </main>
      <SiteFooter />
    </div>
  );
}
