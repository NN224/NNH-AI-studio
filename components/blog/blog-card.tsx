import type React from "react";
import { LocalizedLink as Link } from "@/components/i18n/localized-link";
import Image from "next/image";
import { Calendar, Clock, Tag } from "lucide-react";
import type { BlogPostMeta } from "@/lib/blog";
import { getBlogCategoryLabel, getBlogReadTimeLabel } from "@/lib/blog-ui";
import { formatLocaleDate } from "@/lib/utils";

export function BlogCard({ post }: { post: BlogPostMeta }): React.ReactElement {
  return (
    <Link href={`/blog/${post.slug}`} className="group block">
      <article className="h-full overflow-hidden rounded-xl border border-zinc-800 bg-zinc-900/50 transition-all duration-300 hover:border-orange-500/30 hover:bg-zinc-900">
        {post.image !== null &&
          post.image !== undefined &&
          post.image !== "" && (
            <div className="relative aspect-[16/9] overflow-hidden">
              <Image
                src={post.image}
                alt={post.title}
                fill
                className="object-cover transition-transform duration-500 group-hover:scale-105"
                unoptimized
              />
              <div className="absolute inset-0 bg-gradient-to-t from-zinc-900/60 to-transparent" />
            </div>
          )}

        <div className="flex flex-col gap-3 p-5">
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-full bg-orange-500/10 px-2.5 py-0.5 text-xs font-medium text-orange-400">
              <Tag className="h-3 w-3" />
              {getBlogCategoryLabel(post.category, post.lang)}
            </span>
          </div>

          <h2 className="text-lg font-semibold leading-snug text-white transition-colors group-hover:text-orange-400">
            {post.title}
          </h2>

          <p className="line-clamp-2 text-sm leading-relaxed text-zinc-400">
            {post.description}
          </p>

          <div className="mt-auto flex items-center gap-4 pt-3 text-xs text-zinc-500">
            <span className="inline-flex items-center gap-1">
              <Calendar className="h-3 w-3" />
              {formatLocaleDate(post.date, post.lang)}
            </span>
            <span className="inline-flex items-center gap-1">
              <Clock className="h-3 w-3" />
              {getBlogReadTimeLabel(post.readingTime, post.lang)}
            </span>
          </div>
        </div>
      </article>
    </Link>
  );
}
