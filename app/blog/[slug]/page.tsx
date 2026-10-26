import type React from "react";
import type { Metadata } from "next";
import { getLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { SiteHeader } from "@/components/marketing/site-header";
import { SiteFooter } from "@/components/marketing/site-footer";
import { JsonLd } from "@/components/seo/json-ld";
import { BlogPostView } from "@/components/blog/blog-post";
import { getAllPosts, getPostBySlug, getPostsByCategory } from "@/lib/blog";
import { getBlogUiCopy } from "@/lib/blog-ui";
import {
  SITE_BASE_URL,
  localizePath,
  buildAlternates,
} from "@/lib/i18n/site-locale";
import type { Locale } from "@/lib/i18n/locale";

type BlogPostPageProps = {
  params: Promise<{ slug: string }>;
};

export async function generateStaticParams(): Promise<{ slug: string }[]> {
  const posts = [...getAllPosts("en"), ...getAllPosts("ar")];
  return [...new Set(posts.map((post) => post.slug))].map((slug) => ({ slug }));
}

export async function generateMetadata({
  params,
}: BlogPostPageProps): Promise<Metadata> {
  const { slug } = await params;
  const locale = (await getLocale()) as Locale;
  const currentLocale = locale === "ar" ? "ar" : "en";
  const post = getPostBySlug(slug, currentLocale);

  if (!post) {
    return {
      title: currentLocale === "ar" ? "المقال غير موجود" : "Post Not Found",
    };
  }

  const otherLocale = currentLocale === "ar" ? "en" : "ar";
  const hasOther = getPostBySlug(slug, otherLocale) !== null;
  const canonicalUrl = `${SITE_BASE_URL}${localizePath(`/blog/${post.slug}`, currentLocale)}`;
  const alternates = hasOther
    ? buildAlternates(`/blog/${post.slug}`, currentLocale)
    : { canonical: canonicalUrl };

  return {
    title: post.title,
    description: post.description,
    keywords: post.tags,
    authors: [{ name: post.author }],
    alternates,
    openGraph: {
      title: post.title,
      description: post.description,
      url: canonicalUrl,
      type: "article",
      locale: currentLocale === "ar" ? "ar_AE" : "en_US",
      alternateLocale: hasOther
        ? currentLocale === "ar"
          ? "en_US"
          : "ar_AE"
        : undefined,
      publishedTime: post.date,
      modifiedTime:
        post.updatedAt !== null &&
        post.updatedAt !== undefined &&
        post.updatedAt !== ""
          ? post.updatedAt
          : post.date,
      authors: [post.author],
      tags: post.tags,
      images:
        post.image !== null && post.image !== undefined && post.image !== ""
          ? [
              {
                url: post.image,
                width: 1200,
                height: 630,
                alt: post.title,
              },
            ]
          : undefined,
    },
    twitter: {
      card: "summary_large_image",
      title: post.title,
      description: post.description,
      images:
        post.image !== null && post.image !== undefined && post.image !== ""
          ? [post.image]
          : undefined,
    },
  };
}

export default async function BlogPostPage({
  params,
}: BlogPostPageProps): Promise<React.ReactElement> {
  const { slug } = await params;
  const locale = (await getLocale()) as Locale;
  const currentLocale = locale === "ar" ? "ar" : "en";
  const post = getPostBySlug(slug, currentLocale);

  if (!post) {
    notFound();
  }

  const relatedPosts = getPostsByCategory(post.category, currentLocale)
    .filter((p) => p.slug !== post.slug)
    .slice(0, 4);
  const copy = getBlogUiCopy(currentLocale);

  const articleUrl = `${SITE_BASE_URL}${localizePath(`/blog/${post.slug}`, currentLocale)}`;
  const homeUrl = `${SITE_BASE_URL}${localizePath("/", currentLocale)}`;
  const blogUrl = `${SITE_BASE_URL}${localizePath("/blog", currentLocale)}`;

  const articleSchema = {
    "@context": "https://schema.org",
    "@type": "Article",
    inLanguage: currentLocale,
    headline: post.title,
    description: post.description,
    datePublished: post.date,
    dateModified:
      post.updatedAt !== null &&
      post.updatedAt !== undefined &&
      post.updatedAt !== ""
        ? post.updatedAt
        : post.date,
    author: {
      "@type": "Organization",
      name: post.author,
      url: homeUrl,
    },
    publisher: {
      "@type": "Organization",
      name: "NNH AI Studio",
      url: homeUrl,
      logo: {
        "@type": "ImageObject",
        url: `${SITE_BASE_URL}/nnh-logo.png`,
      },
    },
    mainEntityOfPage: {
      "@type": "WebPage",
      "@id": articleUrl,
    },
    ...(post.image !== null && post.image !== undefined && post.image !== ""
      ? {
          image: {
            "@type": "ImageObject",
            url: post.image.startsWith("http")
              ? post.image
              : `${SITE_BASE_URL}${post.image}`,
          },
        }
      : {}),
  };

  const breadcrumbSchema = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    inLanguage: currentLocale,
    itemListElement: [
      {
        "@type": "ListItem",
        position: 1,
        name: copy.home,
        item: homeUrl,
      },
      {
        "@type": "ListItem",
        position: 2,
        name: copy.blog,
        item: blogUrl,
      },
      {
        "@type": "ListItem",
        position: 3,
        name: post.title,
        item: articleUrl,
      },
    ],
  };

  return (
    <div className="relative min-h-screen overflow-x-clip bg-background text-foreground selection:bg-primary/20">
      <SiteHeader />
      <JsonLd data={articleSchema} />
      <JsonLd data={breadcrumbSchema} />
      <main>
        <BlogPostView post={post} relatedPosts={relatedPosts} />
      </main>
      <SiteFooter />
    </div>
  );
}
