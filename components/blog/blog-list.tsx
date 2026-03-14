import type React from "react";
import type { BlogPostMeta } from "@/lib/blog";
import { BlogCard } from "./blog-card";

const categoryLabels: Record<string, string> = {
  "local-seo": "Local SEO",
  "google-business": "Google Business",
  reviews: "Reviews",
  "review-management": "Review Management",
  "ai-automation": "AI Automation",
  "multi-location": "Multi-Location",
  general: "General",
};

type BlogListProps = {
  posts: BlogPostMeta[];
  categories: string[];
  activeCategory?: string;
};

export function BlogList({
  posts,
  categories,
  activeCategory,
}: BlogListProps): React.ReactElement {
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
                ? "bg-orange-500 text-white"
                : "bg-zinc-800 text-zinc-400 hover:bg-zinc-700 hover:text-white"
            }`}
          >
            All
          </a>
          {categories.map((cat) => (
            <a
              key={cat}
              href={`/blog?category=${cat}`}
              className={`rounded-full px-4 py-1.5 text-sm font-medium transition-colors ${
                activeCategory === cat
                  ? "bg-orange-500 text-white"
                  : "bg-zinc-800 text-zinc-400 hover:bg-zinc-700 hover:text-white"
              }`}
            >
              {categoryLabels[cat] || cat}
            </a>
          ))}
        </div>
      )}

      {posts.length === 0 ? (
        <div className="py-20 text-center">
          <p className="text-lg text-zinc-400">
            No posts yet. Check back soon!
          </p>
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
