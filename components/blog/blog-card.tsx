import type React from "react";
import Image from "next/image";
import { Calendar, Clock, Tag } from "lucide-react";
import { LocalizedLink as Link } from "@/components/i18n/localized-link";
import type { BlogPostMeta } from "@/lib/blog";
import { getBlogCategoryLabel, getBlogReadTimeLabel } from "@/lib/blog-ui";
import { formatLocaleDate } from "@/lib/utils";

export function BlogCard({ post }: { post: BlogPostMeta }): React.ReactElement {
  const hasImage =
    post.image !== null && post.image !== undefined && post.image !== "";

  return (
    <Link
      href={`/blog/${post.slug}`}
      className="group flex h-full flex-col overflow-hidden rounded-md border border-border bg-card transition-colors hover:border-foreground/30"
    >
      {hasImage ? (
        <div className="relative aspect-[16/9] overflow-hidden border-b border-border bg-muted">
          <Image
            src={post.image ?? ""}
            alt={post.title}
            fill
            className="object-cover transition-transform duration-300 group-hover:scale-[1.02]"
            unoptimized
          />
        </div>
      ) : null}

      <div className="flex flex-1 flex-col gap-3 p-6">
        <span className="inline-flex items-center gap-1.5 text-xs font-medium uppercase tracking-wider text-brand">
          <Tag className="size-3" aria-hidden="true" />
          {getBlogCategoryLabel(post.category, post.lang)}
        </span>

        <h2 className="text-xl font-semibold leading-snug text-foreground transition-colors group-hover:text-brand">
          {post.title}
        </h2>

        <p className="line-clamp-2 text-sm leading-relaxed text-muted-foreground">
          {post.description}
        </p>

        <div className="mt-auto flex flex-wrap items-center gap-4 border-t border-border pt-4 text-xs tabular-nums text-muted-foreground">
          <span className="inline-flex items-center gap-1.5">
            <Calendar className="size-3.5" aria-hidden="true" />
            {formatLocaleDate(post.date, post.lang)}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Clock className="size-3.5" aria-hidden="true" />
            {getBlogReadTimeLabel(post.readingTime, post.lang)}
          </span>
        </div>
      </div>
    </Link>
  );
}
