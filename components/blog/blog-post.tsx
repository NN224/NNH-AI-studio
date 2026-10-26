import type React from "react";
import Image from "next/image";
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  ChevronRight,
  Clock,
} from "lucide-react";
import { MDXRemote } from "next-mdx-remote/rsc";
import { useTranslations } from "next-intl";
import { LocalizedLink as Link } from "@/components/i18n/localized-link";
import { CtaCircle } from "@/components/marketing/blueprint/cta-circle";
import { Eyebrow } from "@/components/marketing/blueprint/eyebrow";
import { SectionFrame } from "@/components/marketing/blueprint/section-frame";
import { Button } from "@/components/ui/button";
import type { BlogPost as BlogPostType, BlogPostMeta } from "@/lib/blog";
import { extractHeadings } from "@/lib/blog";
import {
  getBlogCategoryLabel,
  getBlogReadTimeLabel,
  getBlogUiCopy,
} from "@/lib/blog-ui";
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
  const tb = useTranslations("blueprint_info");
  const hasCoverImage =
    post.image !== null && post.image !== undefined && post.image !== "";
  const hasUpdatedDate =
    post.updatedAt !== null &&
    post.updatedAt !== undefined &&
    post.updatedAt !== "" &&
    post.updatedAt !== post.date;
  const hasSidebar = headings.length > 0 || relatedPosts.length > 0;

  return (
    <div dir={isRtl ? "rtl" : "ltr"}>
      <SectionFrame
        index="01"
        grid
        className="flex flex-col items-start gap-6 pb-14 pt-24 lg:pb-20 lg:pt-32"
      >
        <nav className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
          <Link href="/" className="transition-colors hover:text-foreground">
            {copy.home}
          </Link>
          <ChevronRight
            className="size-3.5 rtl:rotate-180"
            aria-hidden="true"
          />
          <Link
            href="/blog"
            className="transition-colors hover:text-foreground"
          >
            {copy.blog}
          </Link>
          <ChevronRight
            className="size-3.5 rtl:rotate-180"
            aria-hidden="true"
          />
          <span className="line-clamp-1 text-foreground">{post.title}</span>
        </nav>

        <Eyebrow>{getBlogCategoryLabel(post.category, post.lang)}</Eyebrow>

        <h1 className="max-w-4xl text-3xl font-semibold leading-tight tracking-tight text-foreground sm:text-4xl lg:text-5xl">
          {post.title}
        </h1>

        <p className="max-w-3xl text-lg leading-relaxed text-muted-foreground">
          {post.description}
        </p>

        <div className="flex w-full flex-wrap items-center gap-4 border-t border-border pt-5 text-sm tabular-nums text-muted-foreground">
          <span className="inline-flex items-center gap-1.5">
            <Calendar className="size-4" aria-hidden="true" />
            {formatLocaleDate(post.date, post.lang)}
          </span>
          {hasUpdatedDate ? (
            <span>
              ({copy.updated}{" "}
              {formatLocaleDate(post.updatedAt ?? "", post.lang)})
            </span>
          ) : null}
          <span className="inline-flex items-center gap-1.5">
            <Clock className="size-4" aria-hidden="true" />
            {getBlogReadTimeLabel(post.readingTime, post.lang)}
          </span>
          <span>
            {copy.by} {post.author}
          </span>
        </div>
      </SectionFrame>

      <SectionFrame
        index="02"
        className="grid grid-cols-1 gap-10 py-16 lg:grid-cols-12 lg:items-start lg:py-24"
      >
        <article className="min-w-0 lg:col-span-8">
          {hasCoverImage ? (
            <div className="relative mb-10 aspect-[2/1] overflow-hidden rounded-md border border-border bg-muted">
              <Image
                src={post.image ?? ""}
                alt={post.title}
                fill
                className="object-cover"
                priority
                unoptimized
              />
            </div>
          ) : null}

          <div className="prose-custom">
            <MDXRemote source={post.content} components={mdxComponents} />
          </div>

          {post.tags.length > 0 ? (
            <div className="mt-10 flex flex-wrap gap-2 border-t border-border pt-6">
              {post.tags.map((tag) => (
                <span
                  key={tag}
                  className="rounded-sm border border-border bg-muted px-2.5 py-1 text-xs text-muted-foreground"
                >
                  #{tag}
                </span>
              ))}
            </div>
          ) : null}

          <div className="mt-10 border-t border-border pt-6">
            <Button asChild variant="outline" size="sm">
              <Link href="/blog">
                <ArrowLeft
                  className="size-4 rtl:rotate-180"
                  aria-hidden="true"
                />
                {copy.backToPosts}
              </Link>
            </Button>
          </div>
        </article>

        {hasSidebar ? (
          <aside className="hidden lg:col-span-4 lg:block lg:border-s lg:border-border lg:ps-10">
            <div className="sticky top-24 flex flex-col gap-10">
              {headings.length > 0 ? (
                <div className="flex flex-col gap-3">
                  <h4 className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                    {copy.tableOfContents}
                  </h4>
                  <nav className="flex flex-col border-t border-border">
                    {headings.map((heading) => (
                      <a
                        key={heading.id}
                        href={`#${heading.id}`}
                        className="border-b border-border py-2.5 text-sm text-muted-foreground transition-colors hover:text-brand"
                      >
                        {heading.text}
                      </a>
                    ))}
                  </nav>
                </div>
              ) : null}

              {relatedPosts.length > 0 ? (
                <div className="flex flex-col gap-3">
                  <h4 className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                    {copy.relatedPosts}
                  </h4>
                  <div className="flex flex-col border-t border-border">
                    {relatedPosts.map((related) => (
                      <Link
                        key={related.slug}
                        href={`/blog/${related.slug}`}
                        className="border-b border-border py-3 text-sm font-medium text-foreground transition-colors hover:text-brand"
                      >
                        {related.title}
                      </Link>
                    ))}
                  </div>
                </div>
              ) : null}
            </div>
          </aside>
        ) : null}
      </SectionFrame>

      <CtaCircle
        index="03"
        eyebrow={tb("blog_cta_eyebrow")}
        before={tb("blog_cta_before")}
        accent={tb("blog_cta_accent")}
        body={copy.ctaDescription}
      >
        <Button asChild size="lg">
          <Link href="/signup">
            {copy.ctaButton}
            <ArrowRight className="size-4 rtl:rotate-180" aria-hidden="true" />
          </Link>
        </Button>
      </CtaCircle>
    </div>
  );
}
