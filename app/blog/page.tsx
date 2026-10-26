import type React from "react";
import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { BlogHeader } from "@/components/blog/blog-header";
import { BlogList } from "@/components/blog/blog-list";
import { LocalizedLink as Link } from "@/components/i18n/localized-link";
import { SiteFooter, SiteHeader } from "@/components/marketing";
import { CtaCircle } from "@/components/marketing/blueprint/cta-circle";
import { Button } from "@/components/ui/button";
import { getAllCategories, getAllPosts } from "@/lib/blog";
import { getBlogUiCopy } from "@/lib/blog-ui";
import type { Locale } from "@/lib/i18n/locale";
import { buildAlternates } from "@/lib/i18n/site-locale";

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
  const tb = await getTranslations("blueprint_info");
  const copy = getBlogUiCopy(currentLocale);
  const params = await searchParams;
  const category = params.category;

  const allPosts = getAllPosts(currentLocale);
  const categories = getAllCategories(currentLocale);
  const posts =
    category !== null && category !== undefined && category !== ""
      ? allPosts.filter((p) => p.category === category)
      : allPosts;

  return (
    <div className="relative min-h-screen overflow-x-clip bg-background text-foreground selection:bg-primary/20">
      <SiteHeader />
      <main>
        <BlogHeader locale={currentLocale} />
        <BlogList
          posts={posts}
          categories={categories}
          locale={currentLocale}
          activeCategory={category}
        />
        <CtaCircle
          index="03"
          eyebrow={tb("blog_cta_eyebrow")}
          before={tb("blog_cta_before")}
          accent={tb("blog_cta_accent")}
          body={copy.ctaDescription}
        >
          <Button asChild size="lg">
            <Link href="/signup">{copy.ctaButton}</Link>
          </Button>
        </CtaCircle>
      </main>
      <SiteFooter />
    </div>
  );
}
