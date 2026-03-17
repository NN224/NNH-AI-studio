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
  const locale = await getLocale();
  const preferredLocale = locale === "ar" ? "ar" : "en";
  const post =
    getPostBySlug(slug, preferredLocale) ?? getPostBySlug(slug, "en");

  if (!post) {
    return {
      title: preferredLocale === "ar" ? "المقال غير موجود" : "Post Not Found",
    };
  }

  return {
    title: post.title,
    description: post.description,
    keywords: post.tags,
    authors: [{ name: post.author }],
    alternates: {
      canonical: `https://nnh.ae/blog/${post.slug}`,
      languages: {
        en: `https://nnh.ae/blog/${post.slug}`,
        ar: `https://nnh.ae/ar/blog/${post.slug}`,
        "x-default": `https://nnh.ae/blog/${post.slug}`,
      },
    },
    openGraph: {
      title: post.title,
      description: post.description,
      url: `https://nnh.ae/blog/${post.slug}`,
      type: "article",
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
  const locale = await getLocale();
  const preferredLocale = locale === "ar" ? "ar" : "en";
  const post =
    getPostBySlug(slug, preferredLocale) ?? getPostBySlug(slug, "en");

  if (!post) {
    notFound();
  }

  const relatedPosts = getPostsByCategory(post.category, post.lang)
    .filter((p) => p.slug !== post.slug)
    .slice(0, 4);
  const copy = getBlogUiCopy(post.lang);

  const articleSchema = {
    "@context": "https://schema.org",
    "@type": "Article",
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
      url: "https://nnh.ae",
    },
    publisher: {
      "@type": "Organization",
      name: "NNH AI Studio",
      url: "https://nnh.ae",
      logo: {
        "@type": "ImageObject",
        url: "https://nnh.ae/nnh-logo.png",
      },
    },
    mainEntityOfPage: {
      "@type": "WebPage",
      "@id": `https://nnh.ae/blog/${post.slug}`,
    },
    ...(post.image !== null && post.image !== undefined && post.image !== ""
      ? {
          image: {
            "@type": "ImageObject",
            url: post.image.startsWith("http")
              ? post.image
              : `https://nnh.ae${post.image}`,
          },
        }
      : {}),
  };

  const breadcrumbSchema = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      {
        "@type": "ListItem",
        position: 1,
        name: copy.home,
        item: "https://nnh.ae",
      },
      {
        "@type": "ListItem",
        position: 2,
        name: copy.blog,
        item: "https://nnh.ae/blog",
      },
      {
        "@type": "ListItem",
        position: 3,
        name: post.title,
        item: `https://nnh.ae/blog/${post.slug}`,
      },
    ],
  };

  return (
    <div className="min-h-screen bg-[#09090b]">
      <SiteHeader />
      <JsonLd data={articleSchema} />
      <JsonLd data={breadcrumbSchema} />
      <main className="pb-20 pt-32">
        <BlogPostView post={post} relatedPosts={relatedPosts} />
      </main>
      <SiteFooter />
    </div>
  );
}
