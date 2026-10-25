"use client";

import { useState, useEffect } from "react";
import { useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { PostComposer } from "./_components/post-composer/post-composer";
import { PostList } from "./_components/post-list";
import { PostsSideColumn } from "./_components/posts-side-column";
import {
  type TopicType,
  type PostEventState,
  type PostOfferState,
  getTodayDateString,
} from "./_components/post-type-fields";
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
  const [topicType, setTopicType] = useState<TopicType>("STANDARD");
  const [eventData, setEventData] = useState<PostEventState>({
    title: "",
    startDate: getTodayDateString(),
    startTime: "",
    endDate: getTodayDateString(),
    endTime: "",
  });
  const [offerData, setOfferData] = useState<PostOfferState>({
    couponCode: "",
    redeemOnlineUrl: "",
    termsConditions: "",
  });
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
      const isEventOrOffer = topicType === "EVENT" || topicType === "OFFER";
      const eventPayload = isEventOrOffer
        ? {
            title: eventData.title.trim(),
            startDate: eventData.startDate,
            startTime: eventData.startTime ? eventData.startTime : undefined,
            endDate: eventData.endDate,
            endTime: eventData.endTime ? eventData.endTime : undefined,
          }
        : null;

      const offerPayload =
        topicType === "OFFER"
          ? {
              couponCode: offerData.couponCode.trim() || undefined,
              redeemOnlineUrl: offerData.redeemOnlineUrl.trim() || undefined,
              termsConditions: offerData.termsConditions.trim() || undefined,
            }
          : null;

      const callToAction =
        topicType !== "OFFER" && ctaType !== "NONE"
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
        topicType,
        event: eventPayload,
        offer: offerPayload,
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
        topicType,
        searchUrl: published.searchUrl ?? null,
        callToAction: callToAction
          ? {
              actionType: callToAction.actionType,
              url: callToAction.url,
            }
          : null,
        imageUrl: selectedImageUrl,
        publishedAt: published.publishedAt ?? null,
        createdAt: published.createdAt,
        event: eventPayload,
        offer: offerPayload,
      };

      setPostsList((prev) => [newPostItem, ...prev]);
      setSummary("");
      setSelectedImageUrl(null);
      setCtaType("NONE");
      setCtaUrl("");
      setSuggestionId(null);
      setTopicType("STANDARD");
      setEventData({
        title: "",
        startDate: getTodayDateString(),
        startTime: "",
        endDate: getTodayDateString(),
        endTime: "",
      });
      setOfferData({
        couponCode: "",
        redeemOnlineUrl: "",
        termsConditions: "",
      });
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
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_320px]">
      <div className="min-w-0 space-y-8">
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
          topicType={topicType}
          setTopicType={setTopicType}
          eventData={eventData}
          setEventData={setEventData}
          offerData={offerData}
          setOfferData={setOfferData}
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
      <PostsSideColumn
        posts={postsList}
        summary={summary}
        imageUrl={selectedImageUrl}
        topicType={topicType}
        eventTitle={eventData.title}
        ctaType={ctaType}
      />
    </div>
  );
}
