"use client";

import { useTranslations } from "next-intl";
import { Newspaper } from "lucide-react";
import { PostItem } from "./post-item";
import type { LocationPostDisplayItem } from "@/app/data/posts";

interface PostListProps {
  posts: LocationPostDisplayItem[];
  onDelete: (postId: string) => Promise<void>;
  deletingPostId: string | null;
}

export function PostList({
  posts,
  onDelete,
  deletingPostId,
}: PostListProps): React.JSX.Element {
  const t = useTranslations("posts_tab");

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold tracking-tight">
          {t("posts_list_title")}
        </h2>
        <span className="text-xs text-muted-foreground">
          {t("posts_count", { count: posts.length })}
        </span>
      </div>

      {posts.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-border/80 bg-muted/10 p-8 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-muted/40 text-muted-foreground">
            <Newspaper className="h-6 w-6" />
          </div>
          <h3 className="mt-3 text-sm font-medium text-foreground">
            {t("empty_posts_title")}
          </h3>
          <p className="mt-1 max-w-sm text-xs text-muted-foreground">
            {t("empty_posts_description")}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {posts.map((post) => (
            <PostItem
              key={post.id}
              post={post}
              onDelete={onDelete}
              isDeleting={deletingPostId === post.id}
            />
          ))}
        </div>
      )}
    </div>
  );
}
