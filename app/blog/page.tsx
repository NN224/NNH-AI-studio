import type React from "react";
import type { Metadata } from "next";
import { SiteHeader } from "@/components/marketing/site-header";
import { SiteFooter } from "@/components/marketing/site-footer";
import { BlogHeader } from "@/components/blog/blog-header";
import { BlogList } from "@/components/blog/blog-list";
import { getAllPosts, getAllCategories } from "@/lib/blog";

export const metadata: Metadata = {
  title: "Blog — Local SEO Guides & Tips",
  description:
    "Expert guides on Google Business Profile management, local SEO, AI review responses, and multi-location optimization.",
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
    title: "Blog — Local SEO Guides & Tips | NNH AI Studio",
    description:
      "Expert guides on Google Business Profile management, local SEO, AI review responses, and multi-location optimization.",
    url: "https://nnh.ae/blog",
    type: "website",
  },
};

type BlogPageProps = {
  searchParams: Promise<{ category?: string }>;
};

export default async function BlogPage({
  searchParams,
}: BlogPageProps): Promise<React.ReactElement> {
  const params = await searchParams;
  const category = params.category;

  const allPosts = getAllPosts("en");
  const categories = getAllCategories("en");
  const posts =
    category !== null && category !== undefined && category !== ""
      ? allPosts.filter((p) => p.category === category)
      : allPosts;

  return (
    <div className="min-h-screen bg-[#09090b]">
      <SiteHeader />
      <main className="mx-auto max-w-7xl px-4 pb-20 pt-32 sm:px-6 lg:px-8">
        <BlogHeader />
        <BlogList
          posts={posts}
          categories={categories}
          activeCategory={category}
        />
      </main>
      <SiteFooter />
    </div>
  );
}
