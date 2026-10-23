import type React from "react";
import type { BlogPostMeta } from "@/lib/blog";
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
          <a
            href="/blog"
            className={`rounded-full px-4 py-1.5 text-sm font-medium transition-colors ${
              activeCategory === null ||
              activeCategory === undefined ||
              activeCategory === ""
                ? "bg-brand-500 text-ui-12"
                : "bg-ui-3 text-ui-7 hover:bg-ui-4 hover:text-ui-12"
            }`}
          >
            {copy.allCategories}
          </a>
          {categories.map((cat) => (
            <a
              key={cat}
              href={`/blog?category=${cat}`}
              className={`rounded-full px-4 py-1.5 text-sm font-medium transition-colors ${
                activeCategory === cat
                  ? "bg-brand-500 text-ui-12"
                  : "bg-ui-3 text-ui-7 hover:bg-ui-4 hover:text-ui-12"
              }`}
            >
              {getBlogCategoryLabel(cat, locale)}
            </a>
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
