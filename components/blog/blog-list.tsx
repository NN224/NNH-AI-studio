import type React from "react";
import type { BlogPostMeta } from "@/lib/blog";
import { Button } from "@/components/ui/button";
import { BlogCard } from "./blog-card";
import {
  getBlogCategoryLabel,
  getBlogUiCopy,
  type BlogLocale,
} from "@/lib/blog-ui";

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

  return (
    <div>
      {categories.length > 0 && (
        <div className="mb-8 flex flex-wrap gap-2">
          <Button
            asChild
            variant="outline"
            aria-pressed={
              activeCategory === null ||
              activeCategory === undefined ||
              activeCategory === ""
            }
          >
            <a href="/blog">{copy.allCategories}</a>
          </Button>
          {categories.map((cat) => (
            <Button
              key={cat}
              asChild
              variant="outline"
              aria-pressed={activeCategory === cat}
            >
              <a href={`/blog?category=${cat}`}>
                {getBlogCategoryLabel(cat, locale)}
              </a>
            </Button>
          ))}
        </div>
      )}

      {posts.length === 0 ? (
        <div className="py-20 text-center">
          <p className="text-lg text-ui-7">{copy.noPosts}</p>
        </div>
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {posts.map((post) => (
            <BlogCard key={post.slug} post={post} />
          ))}
        </div>
      )}
    </div>
  );
}
