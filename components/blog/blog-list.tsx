import type React from "react";
import { LocalizedLink as Link } from "@/components/i18n/localized-link";
import { SectionFrame } from "@/components/marketing/blueprint/section-frame";
import { Button } from "@/components/ui/button";
import type { BlogPostMeta } from "@/lib/blog";
import {
  getBlogCategoryLabel,
  getBlogUiCopy,
  type BlogLocale,
} from "@/lib/blog-ui";
import { cn } from "@/lib/utils";
import { BlogCard } from "./blog-card";

type BlogListProps = {
  posts: BlogPostMeta[];
  categories: string[];
  locale: BlogLocale;
  activeCategory?: string;
};

export function BlogList({
  posts,
  categories,
  locale,
  activeCategory,
}: BlogListProps): React.ReactElement {
  const copy = getBlogUiCopy(locale);
  const isAll =
    activeCategory === null ||
    activeCategory === undefined ||
    activeCategory === "";

  return (
    <SectionFrame index="02" className="flex flex-col gap-10 py-16 lg:py-24">
      {categories.length > 0 ? (
        <div className="flex flex-wrap gap-2">
          <Button
            asChild
            variant="outline"
            size="sm"
            aria-pressed={isAll}
            className={cn(
              isAll && "border-foreground bg-muted text-foreground",
            )}
          >
            <Link href="/blog">{copy.allCategories}</Link>
          </Button>
          {categories.map((cat) => {
            const isActive = activeCategory === cat;
            return (
              <Button
                key={cat}
                asChild
                variant="outline"
                size="sm"
                aria-pressed={isActive}
                className={cn(
                  isActive && "border-foreground bg-muted text-foreground",
                )}
              >
                <Link href={`/blog?category=${encodeURIComponent(cat)}`}>
                  {getBlogCategoryLabel(cat, locale)}
                </Link>
              </Button>
            );
          })}
        </div>
      ) : null}

      {posts.length === 0 ? (
        <div className="rounded-md border border-dashed border-border py-20 text-center">
          <p className="text-lg text-muted-foreground">{copy.noPosts}</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {posts.map((post) => (
            <BlogCard key={post.slug} post={post} />
          ))}
        </div>
      )}
    </SectionFrame>
  );
}
