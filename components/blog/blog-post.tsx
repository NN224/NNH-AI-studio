import type React from "react";
import { LocalizedLink as Link } from "@/components/i18n/localized-link";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import Image from "next/image";
import { MDXRemote } from "next-mdx-remote/rsc";
import {
  Calendar,
  Clock,
  ChevronRight,
  ArrowLeft,
  ArrowRight,
} from "lucide-react";
import type { BlogPost as BlogPostType, BlogPostMeta } from "@/lib/blog";
import { extractHeadings } from "@/lib/blog";
import { getBlogReadTimeLabel, getBlogUiCopy } from "@/lib/blog-ui";
import { formatLocaleDate } from "@/lib/utils";
import { mdxComponents } from "./mdx-components";

type BlogPostProps = {
  post: BlogPostType;
  relatedPosts: BlogPostMeta[];
};

export function BlogPostView({
  post,
  relatedPosts,
}: BlogPostProps): React.ReactElement {
  const headings = extractHeadings(post.content);
  const isRtl = post.lang === "ar";
  const copy = getBlogUiCopy(post.lang);

  return (
    <div
      className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8"
      dir={isRtl ? "rtl" : "ltr"}
    >
      {/* Breadcrumbs */}
      <nav className="mb-8 flex items-center gap-2 text-sm text-ui-6">
        <Link href="/" className="transition-colors hover:text-ui-12">
          {copy.home}
        </Link>
        <ChevronRight className="h-3 w-3 rtl:rotate-180" />
        <Link href="/blog" className="transition-colors hover:text-ui-12">
          {copy.blog}
        </Link>
        <ChevronRight className="h-3 w-3 rtl:rotate-180" />
        <span className="text-ui-8">{post.title}</span>
      </nav>

      <div className="grid gap-10 lg:grid-cols-[1fr_280px]">
        {/* Main Content */}
        <article className="min-w-0">
          {/* Header */}
          <header className="mb-8">
            <h1 className="mb-4 text-3xl font-bold tracking-tight text-ui-12 md:text-4xl lg:text-5xl">
              {post.title}
            </h1>

            <p className="mb-6 text-lg text-ui-7">{post.description}</p>

            <div className="flex flex-wrap items-center gap-4 text-sm text-ui-6">
              <span className="inline-flex items-center gap-1.5">
                <Calendar className="h-4 w-4" />
                {formatLocaleDate(post.date, post.lang)}
              </span>
              {post.updatedAt !== null &&
                post.updatedAt !== undefined &&
                post.updatedAt !== "" &&
                post.updatedAt !== post.date && (
                  <span className="text-muted-foreground">
                    ({copy.updated}{" "}
                    {formatLocaleDate(post.updatedAt, post.lang)})
                  </span>
                )}
              <span className="inline-flex items-center gap-1.5">
                <Clock className="h-4 w-4" />
                {getBlogReadTimeLabel(post.readingTime, post.lang)}
              </span>
              <span className="text-muted-foreground">
                {copy.by} {post.author}
              </span>
            </div>
          </header>

          {/* Cover Image */}
          {post.image !== null &&
            post.image !== undefined &&
            post.image !== "" && (
              <div className="relative mb-10 aspect-[2/1] overflow-hidden rounded-xl border border-ui-3">
                <Image
                  src={post.image}
                  alt={post.title}
                  fill
                  className="object-cover"
                  priority
                  unoptimized
                />
              </div>
            )}

          {/* MDX Content */}
          <div className="prose-custom">
            <MDXRemote source={post.content} components={mdxComponents} />
          </div>

          {/* Tags */}
          {post.tags.length > 0 && (
            <div className="mt-10 flex flex-wrap gap-2 border-t border-ui-3 pt-6">
              {post.tags.map((tag) => (
                <span
                  key={tag}
                  className="rounded-full bg-ui-3 px-3 py-1 text-xs text-ui-7"
                >
                  #{tag}
                </span>
              ))}
            </div>
          )}

          {/* CTA */}
          <div className="mt-12 rounded-xl border border-border bg-gradient-to-r from-brand-500/10 to-transparent p-8">
            <h3 className="mb-2 text-xl font-semibold text-ui-12">
              {copy.ctaTitle}
            </h3>
            <p className="mb-4 text-ui-7">{copy.ctaDescription}</p>
            <Button asChild className="gap-2">
              <Link href="/signup">
                {copy.ctaButton}
                <ArrowRight className="h-4 w-4 rtl:rotate-180" />
              </Link>
            </Button>
          </div>

          {/* Back to blog */}
          <div className="mt-8">
            <Button
              asChild
              variant="ghost"
              size="auto"
              className="inline-flex items-center gap-2 text-muted-foreground hover:text-foreground"
            >
              <Link href="/blog">
                <ArrowLeft className="h-4 w-4 rtl:rotate-180" />
                {copy.backToPosts}
              </Link>
            </Button>
          </div>
        </article>

        {/* Sidebar */}
        <aside className="hidden lg:block">
          <div className="sticky top-24 space-y-8">
            {/* Table of Contents */}
            {headings.length > 0 && (
              <Card size="compact" className="p-5">
                <h4 className="mb-3 text-sm font-semibold uppercase tracking-wider text-ui-7">
                  {copy.tableOfContents}
                </h4>
                <nav className="space-y-2">
                  {headings.map((heading) => (
                    <a
                      key={heading.id}
                      href={`#${heading.id}`}
                      className="block text-sm text-ui-6 transition-colors hover:text-brand-400"
                    >
                      {heading.text}
                    </a>
                  ))}
                </nav>
              </Card>
            )}

            {/* Related Posts */}
            {relatedPosts.length > 0 && (
              <Card size="compact" className="p-5">
                <h4 className="mb-3 text-sm font-semibold uppercase tracking-wider text-ui-7">
                  {copy.relatedPosts}
                </h4>
                <div className="space-y-3">
                  {relatedPosts.map((related) => (
                    <Link
                      key={related.slug}
                      href={`/blog/${related.slug}`}
                      className="block text-sm text-ui-8 transition-colors hover:text-brand-400"
                    >
                      {related.title}
                    </Link>
                  ))}
                </div>
              </Card>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
