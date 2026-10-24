"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Newspaper } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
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
  const [visibleCount, setVisibleCount] = useState(10);

  const visiblePosts = posts.slice(0, visibleCount);
  const hasMore = posts.length > visibleCount;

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
        <EmptyState
          bordered
          icon={Newspaper}
          title={t("empty_posts_title")}
          description={t("empty_posts_description")}
        />
      ) : (
        <div className="space-y-3">
          {visiblePosts.map((post) => (
            <PostItem
              key={post.id}
              post={post}
              onDelete={onDelete}
              isDeleting={deletingPostId === post.id}
            />
          ))}

          {hasMore && (
            <div className="flex justify-center pt-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setVisibleCount((prev) => prev + 10)}
                className="text-xs"
              >
                {t("show_more_posts")}
              </Button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
