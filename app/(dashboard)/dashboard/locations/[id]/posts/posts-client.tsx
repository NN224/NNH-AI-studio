"use client";

import { useState, useEffect, useMemo } from "react";
import { useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { PostComposer } from "./_components/post-composer/post-composer";
import { PostList } from "./_components/post-list";
import { PostsHeader } from "./_components/posts-header";
import { focusPostText } from "./_components/focus-post-text";
import { PostsSideColumn } from "./_components/posts-side-column";
import {
  type TopicType,
  type PostEventState,
  type PostOfferState,
  getTodayDateString,
} from "./_components/post-type-fields";
import { getPostsVerdict } from "@/lib/posts/posts-verdict";
import { pickPostPhoto } from "@/lib/posts/pick-post-photo";
import { isPostCtaType } from "@/lib/posts/post-cta";
import { publishPost, deletePost } from "@/app/actions/posts";
import type {
  LocationPostDisplayItem,
  PostImageChoice,
  PendingSuggestionItem,
} from "@/app/data/posts";

interface PostsClientProps {
  locationId: string;
  businessName: string;
  websiteUrl: string | null;
  initialPosts: LocationPostDisplayItem[];
  imageChoices: PostImageChoice[];
  pendingSuggestions: PendingSuggestionItem[];
  initialSuggestionId?: string | null;
  /** Text to start the composer with (a post from a saved posting plan). */
  initialText?: string | null;
  aiWritesRemaining: number;
  aiWritesLimit: number;
  postsRemaining: number;
  postsLimit: number;
}

export function PostsClient({
  locationId,
  businessName,
  websiteUrl,
  initialPosts,
  imageChoices,
  pendingSuggestions,
  initialSuggestionId,
  initialText,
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
  const [summary, setSummary] = useState(initialText ?? "");
  // Photo first: start with one of the location's own photos (never uploads anything).
  const defaultPhoto = useMemo(
    () =>
      pickPostPhoto(
        imageChoices.map((c) => ({ category: c.category, url: c.googleUrl })),
      ),
    [imageChoices],
  );
  const [selectedImageUrl, setSelectedImageUrl] = useState<string | null>(
    defaultPhoto,
  );
  const [usedSuggestionIds, setUsedSuggestionIds] = useState<string[]>([]);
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
  const [aiLeft, setAiLeft] = useState(aiWritesRemaining);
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

  const openSuggestions = pendingSuggestions.filter(
    (s) => !usedSuggestionIds.includes(s.id),
  );
  const verdict = getPostsVerdict(
    postsList.flatMap((p) => (p.publishedAt ? [p.publishedAt] : [])),
  );

  const handleApplySuggestion = (match: PendingSuggestionItem): void => {
    setSummary(match.content);
    setSuggestionId(match.id);
    setSelectedImageUrl((prev) => prev ?? defaultPhoto);
    focusPostText();
  };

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
        topicType !== "OFFER" && isPostCtaType(ctaType)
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
      if (suggestionId) {
        setUsedSuggestionIds((prev) => [...prev, suggestionId]);
      }
      setSummary("");
      setSelectedImageUrl(defaultPhoto);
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
    <div className="space-y-8">
      <PostsHeader
        verdict={verdict}
        postsRemaining={postsRemaining}
        postsLimit={postsLimit}
        aiWritesRemaining={aiLeft}
        aiWritesLimit={aiWritesLimit}
      />
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_400px]">
        <div className="min-w-0 lg:col-start-1">
          <PostComposer
            locationId={locationId}
            businessName={businessName}
            websiteUrl={websiteUrl}
            aiWritesRemaining={aiWritesRemaining}
            aiWritesLimit={aiWritesLimit}
            onAiRemainingChange={setAiLeft}
            postsRemaining={postsRemaining}
            postsLimit={postsLimit}
            imageChoices={imageChoices}
            pendingSuggestions={openSuggestions}
            summary={summary}
            setSummary={setSummary}
            selectedImageUrl={selectedImageUrl}
            setSelectedImageUrl={setSelectedImageUrl}
            ctaType={ctaType}
            setCtaType={setCtaType}
            ctaUrl={ctaUrl}
            setCtaUrl={setCtaUrl}
            onApplySuggestion={handleApplySuggestion}
            topicType={topicType}
            setTopicType={setTopicType}
            eventData={eventData}
            setEventData={setEventData}
            offerData={offerData}
            setOfferData={setOfferData}
            isPublishing={isPublishing}
            onPublish={handlePublish}
          />
        </div>
        <PostsSideColumn
          posts={postsList}
          summary={summary}
          imageUrl={selectedImageUrl}
          topicType={topicType}
          eventTitle={eventData.title}
          ctaType={ctaType}
          businessName={businessName}
        />
        <div className="min-w-0 lg:col-start-1">
          <PostList
            posts={postsList}
            onDelete={handleDelete}
            deletingPostId={deletingPostId}
          />
        </div>
      </div>
    </div>
  );
}
