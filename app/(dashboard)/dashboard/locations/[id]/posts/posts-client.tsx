"use client";

import { useState, useEffect } from "react";
import { useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { PostComposer } from "./_components/post-composer";
import { PostList } from "./_components/post-list";
import { publishPost, deletePost } from "@/app/actions/posts";
import type {
  LocationPostDisplayItem,
  PostImageChoice,
  PendingSuggestionItem,
} from "@/app/data/posts";

interface PostsClientProps {
  locationId: string;
  initialPosts: LocationPostDisplayItem[];
  imageChoices: PostImageChoice[];
  pendingSuggestions: PendingSuggestionItem[];
  initialSuggestionId?: string | null;
  aiWritesRemaining: number;
  aiWritesLimit: number;
  postsRemaining: number;
  postsLimit: number;
}

export function PostsClient({
  locationId,
  initialPosts,
  imageChoices,
  pendingSuggestions,
  initialSuggestionId,
  aiWritesRemaining,
  aiWritesLimit,
  postsRemaining,
  postsLimit,
}: PostsClientProps): React.JSX.Element {
  const t = useTranslations("posts_tab");
  const searchParams = useSearchParams();
  const urlSuggestionId = searchParams.get("suggestion") ?? initialSuggestionId;

  const [postsList, setPostsList] =
    useState<LocationPostDisplayItem[]>(initialPosts);
  const [summary, setSummary] = useState("");
  const [selectedImageUrl, setSelectedImageUrl] = useState<string | null>(null);
  const [ctaType, setCtaType] = useState("NONE");
  const [ctaUrl, setCtaUrl] = useState("");
  const [suggestionId, setSuggestionId] = useState<string | null>(null);
  const [isPublishing, setIsPublishing] = useState(false);
  const [deletingPostId, setDeletingPostId] = useState<string | null>(null);

  // Check URL param ?suggestion=<id> to prefill textarea
  useEffect(() => {
    if (urlSuggestionId) {
      const match = pendingSuggestions.find((s) => s.id === urlSuggestionId);
      if (match) {
        setSummary(match.content);
        setSuggestionId(match.id);
      }
    }
  }, [urlSuggestionId, pendingSuggestions]);

  const handlePublish = async (): Promise<void> => {
    if (summary.trim().length === 0 || isPublishing) {
      return;
    }

    setIsPublishing(true);
    try {
      const callToAction =
        ctaType !== "NONE"
          ? {
              actionType: ctaType,
              url: ctaType !== "CALL" ? ctaUrl.trim() : undefined,
            }
          : undefined;

      const result = await publishPost({
        locationId,
        summary: summary.trim(),
        callToAction,
        imageUrl: selectedImageUrl ?? undefined,
        suggestionId: suggestionId ?? undefined,
      });

      if (!result.success || !result.data?.post) {
        toast.error(result.error || t("toast_generic_error"));
        return;
      }

      const published = result.data.post;
      const newPostItem: LocationPostDisplayItem = {
        id: published.id,
        summary: published.summary,
        state: published.state as LocationPostDisplayItem["state"],
        topicType: "STANDARD",
        searchUrl: published.searchUrl ?? null,
        callToAction: callToAction
          ? {
              actionType: callToAction.actionType,
              url: callToAction.url,
            }
          : null,
        imageUrl: selectedImageUrl,
        publishedAt: published.publishedAt,
        createdAt: published.createdAt,
      };

      setPostsList((prev) => [newPostItem, ...prev]);
      setSummary("");
      setSelectedImageUrl(null);
      setCtaType("NONE");
      setCtaUrl("");
      setSuggestionId(null);
      toast.success(t("toast_published_success"));
    } catch (err) {
      const message =
        err instanceof Error ? err.message : t("toast_generic_error");
      toast.error(message);
    } finally {
      setIsPublishing(false);
    }
  };

  const handleDelete = async (postId: string): Promise<void> => {
    if (deletingPostId !== null) {
      return;
    }

    setDeletingPostId(postId);
    try {
      const result = await deletePost({
        locationId,
        postId,
      });

      if (!result.success) {
        toast.error(result.error || t("toast_generic_error"));
        return;
      }

      setPostsList((prev) => prev.filter((p) => p.id !== postId));
      toast.success(t("toast_delete_success"));
    } catch (err) {
      const message =
        err instanceof Error ? err.message : t("toast_generic_error");
      toast.error(message);
    } finally {
      setDeletingPostId(null);
    }
  };

  return (
    <div className="space-y-8">
      {/* Composer Card */}
      <PostComposer
        locationId={locationId}
        aiWritesRemaining={aiWritesRemaining}
        aiWritesLimit={aiWritesLimit}
        postsRemaining={postsRemaining}
        postsLimit={postsLimit}
        imageChoices={imageChoices}
        pendingSuggestions={pendingSuggestions}
        summary={summary}
        setSummary={setSummary}
        selectedImageUrl={selectedImageUrl}
        setSelectedImageUrl={setSelectedImageUrl}
        ctaType={ctaType}
        setCtaType={setCtaType}
        ctaUrl={ctaUrl}
        setCtaUrl={setCtaUrl}
        suggestionId={suggestionId}
        setSuggestionId={setSuggestionId}
        isPublishing={isPublishing}
        onPublish={handlePublish}
      />

      {/* Posts List */}
      <PostList
        posts={postsList}
        onDelete={handleDelete}
        deletingPostId={deletingPostId}
      />
    </div>
  );
}
