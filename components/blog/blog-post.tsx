import type React from "react";
import Link from "next/link";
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
import { mdxComponents } from "./mdx-components";

function formatDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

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

  return (
    <div
      className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8"
      dir={isRtl ? "rtl" : "ltr"}
    >
      {/* Breadcrumbs */}
      <nav className="mb-8 flex items-center gap-2 text-sm text-zinc-500">
        <Link href="/" className="transition-colors hover:text-white">
          Home
        </Link>
        <ChevronRight className="h-3 w-3" />
        <Link href="/blog" className="transition-colors hover:text-white">
          Blog
        </Link>
        <ChevronRight className="h-3 w-3" />
        <span className="text-zinc-300">{post.title}</span>
      </nav>

      <div className="grid gap-10 lg:grid-cols-[1fr_280px]">
        {/* Main Content */}
        <article className="min-w-0">
          {/* Header */}
          <header className="mb-8">
            <h1 className="mb-4 text-3xl font-bold tracking-tight text-white md:text-4xl lg:text-5xl">
              {post.title}
            </h1>

            <p className="mb-6 text-lg text-zinc-400">{post.description}</p>

            <div className="flex flex-wrap items-center gap-4 text-sm text-zinc-500">
              <span className="inline-flex items-center gap-1.5">
                <Calendar className="h-4 w-4" />
                {formatDate(post.date)}
              </span>
              {post.updatedAt !== null &&
                post.updatedAt !== undefined &&
                post.updatedAt !== "" &&
                post.updatedAt !== post.date && (
                  <span className="text-zinc-600">
                    (Updated {formatDate(post.updatedAt)})
                  </span>
                )}
              <span className="inline-flex items-center gap-1.5">
                <Clock className="h-4 w-4" />
                {post.readingTime} min read
              </span>
              <span className="text-zinc-600">By {post.author}</span>
            </div>
          </header>

          {/* Cover Image */}
          {post.image !== null &&
            post.image !== undefined &&
            post.image !== "" && (
              <div className="relative mb-10 aspect-[2/1] overflow-hidden rounded-xl border border-zinc-800">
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
            <div className="mt-10 flex flex-wrap gap-2 border-t border-zinc-800 pt-6">
              {post.tags.map((tag) => (
                <span
                  key={tag}
                  className="rounded-full bg-zinc-800 px-3 py-1 text-xs text-zinc-400"
                >
                  #{tag}
                </span>
              ))}
            </div>
          )}

          {/* CTA */}
          <div className="mt-12 rounded-xl border border-orange-500/20 bg-gradient-to-r from-orange-500/10 to-transparent p-8">
            <h3 className="mb-2 text-xl font-semibold text-white">
              Ready to automate your Local SEO?
            </h3>
            <p className="mb-4 text-zinc-400">
              Join thousands of businesses using NNH AI Studio to manage their
              Google Business Profile, automate review responses, and boost
              local rankings.
            </p>
            <Link
              href="/signup"
              className="inline-flex items-center gap-2 rounded-lg bg-orange-500 px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-orange-600"
            >
              Try NNH AI Studio free
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          {/* Back to blog */}
          <div className="mt-8">
            <Link
              href="/blog"
              className="inline-flex items-center gap-2 text-sm text-zinc-400 transition-colors hover:text-orange-400"
            >
              <ArrowLeft className="h-4 w-4" />
              Back to all posts
            </Link>
          </div>
        </article>

        {/* Sidebar */}
        <aside className="hidden lg:block">
          <div className="sticky top-24 space-y-8">
            {/* Table of Contents */}
            {headings.length > 0 && (
              <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-5">
                <h4 className="mb-3 text-sm font-semibold uppercase tracking-wider text-zinc-400">
                  Table of Contents
                </h4>
                <nav className="space-y-2">
                  {headings.map((heading) => (
                    <a
                      key={heading.id}
                      href={`#${heading.id}`}
                      className="block text-sm text-zinc-500 transition-colors hover:text-orange-400"
                    >
                      {heading.text}
                    </a>
                  ))}
                </nav>
              </div>
            )}

            {/* Related Posts */}
            {relatedPosts.length > 0 && (
              <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-5">
                <h4 className="mb-3 text-sm font-semibold uppercase tracking-wider text-zinc-400">
                  Related Posts
                </h4>
                <div className="space-y-3">
                  {relatedPosts.map((related) => (
                    <Link
                      key={related.slug}
                      href={`/blog/${related.slug}`}
                      className="block text-sm text-zinc-300 transition-colors hover:text-orange-400"
                    >
                      {related.title}
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
