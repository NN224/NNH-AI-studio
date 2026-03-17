"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import Image from "next/image";
import { format, formatDistanceToNow } from "date-fns";
import { useRouter } from "next/navigation";
import {
  Newspaper,
  Eye,
  Link as LinkIcon,
  Clock,
  CheckCircle,
  AlertCircle,
  Calendar,
  FileText,
  ExternalLink,
  MoreHorizontal,
  Filter,
  Trash2,
  Edit,
  DollarSign,
  Loader2,
  Play,
} from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { CreatePostModal } from "@/components/posts";
import { cn, sanitizeUrl } from "@/lib/utils";
import { toast } from "sonner";
import { getPostsAction, deletePostAction } from "@/app/actions/posts";
import { getSubscriptionStatus } from "@/app/actions/subscription";
import type { LocationPostsResult } from "@/app/data/posts"; // Import from DAL
import { logError } from "@/lib/logger";

// ============================================================================
// Types
// ============================================================================

type PostType = "STANDARD" | "EVENT" | "OFFER" | "ALERT";
type PostState = "LIVE" | "SCHEDULED" | "EXPIRED" | "REJECTED" | "PROCESSING";

interface LocalPost {
  id: string;
  googlePostId: string | null;
  topicType: PostType;
  summary: string;
  callToAction?: {
    actionType: string;
    url?: string;
  } | null;
  event?: {
    title: string;
    schedule: {
      startDate: string;
      startTime?: string;
      endDate?: string;
      endTime?: string;
    };
  } | null;
  offer?: {
    couponCode?: string;
    redeemOnlineUrl?: string;
    termsConditions?: string;
  } | null;
  mediaItems?:
    | {
        googleUrl: string;
        mediaFormat: string;
      }[]
    | null;
  state: PostState;
  searchUrl?: string | null;
  createTime: string;
  updateTime: string;
  scheduledAt?: string | null;
  // Analytics (if available)
  viewCount?: number;
  clickCount?: number;
}

interface _PostsResponse {
  posts: LocalPost[];
  totalCount: number;
  filteredCount: number;
  page: number;
  pageSize: number;
  totalPages: number;
  hasMore: boolean;
  stats: {
    live: number;
    scheduled: number;
    totalViews: number;
  };
}

type FilterType = "all" | PostType | PostState;

interface PostsClientProps {
  location: {
    id: string;
    locationName: string;
    googleLocationId: string | null;
    googleAccountId: string | null;
    timezone: string | null;
  };
  initialData?: LocationPostsResult | null; // Initial data from Server Component (DAL)
}

// ============================================================================
// Post Type Config
// ============================================================================

const POST_TYPE_CONFIG: Record<
  PostType,
  {
    labelKey: string;
    color: string;
    bgColor: string;
    icon: React.ComponentType<{ className?: string }>;
  }
> = {
  STANDARD: {
    labelKey: "type_update",
    color: "text-blue-400",
    bgColor: "bg-blue-500/20",
    icon: FileText,
  },
  EVENT: {
    labelKey: "type_event",
    color: "text-purple-400",
    bgColor: "bg-purple-500/20",
    icon: Calendar,
  },
  OFFER: {
    labelKey: "type_offer",
    color: "text-amber-400",
    bgColor: "bg-amber-500/20",
    icon: DollarSign,
  },
  ALERT: {
    labelKey: "type_alert",
    color: "text-red-400",
    bgColor: "bg-red-500/20",
    icon: AlertCircle,
  },
};

const POST_STATE_CONFIG: Record<
  PostState,
  { labelKey: string; color: string; bgColor: string }
> = {
  LIVE: {
    labelKey: "state_live",
    color: "text-emerald-400",
    bgColor: "bg-emerald-500/20",
  },
  SCHEDULED: {
    labelKey: "state_scheduled",
    color: "text-amber-400",
    bgColor: "bg-amber-500/20",
  },
  EXPIRED: {
    labelKey: "state_expired",
    color: "text-zinc-400",
    bgColor: "bg-zinc-500/20",
  },
  REJECTED: {
    labelKey: "state_rejected",
    color: "text-red-400",
    bgColor: "bg-red-500/20",
  },
  PROCESSING: {
    labelKey: "state_processing",
    color: "text-blue-400",
    bgColor: "bg-blue-500/20",
  },
};

// ============================================================================
// Stats Cards Component
// ============================================================================

function StatsCards({
  totalPosts,
  livePosts,
  scheduledPosts,
  totalViews,
  isLoading,
}: {
  totalPosts: number;
  livePosts: number;
  scheduledPosts: number;
  totalViews: number;
  isLoading: boolean;
}): React.JSX.Element {
  const t = useTranslations("posts");
  const stats = [
    {
      labelKey: "total_posts",
      value: totalPosts,
      icon: Newspaper,
      color: "text-zinc-400",
      bgColor: "bg-zinc-800",
    },
    {
      labelKey: "published",
      value: livePosts,
      icon: CheckCircle,
      color: "text-emerald-400",
      bgColor: "bg-emerald-500/20",
    },
    {
      labelKey: "scheduled",
      value: scheduledPosts,
      icon: Clock,
      color: "text-amber-400",
      bgColor: "bg-amber-500/20",
    },
    {
      labelKey: "total_views",
      value: totalViews,
      icon: Eye,
      color: "text-blue-400",
      bgColor: "bg-blue-500/20",
      format: (v: number): string =>
        v >= 1000 ? `${(v / 1000).toFixed(1)}K` : v.toString(),
    },
  ];

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
      {stats.map((stat) => (
        <div
          key={stat.labelKey}
          className="bg-zinc-900/50 border border-orange-500 rounded-xl p-4"
        >
          <div className="flex items-center gap-3">
            <div className={cn("p-2 rounded-lg", stat.bgColor)}>
              <stat.icon className={cn("w-5 h-5", stat.color)} />
            </div>
            <div>
              {isLoading ? (
                <Skeleton className="h-7 w-12 bg-zinc-800" />
              ) : (
                <p
                  className={cn(
                    "text-2xl font-bold",
                    stat.color === "text-zinc-400" ? "text-white" : stat.color,
                  )}
                >
                  {stat.format ? stat.format(stat.value) : stat.value}
                </p>
              )}
              <p className="text-xs text-zinc-500">{t(stat.labelKey)}</p>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

// ============================================================================
// Post Card Component
// ============================================================================

function PostCard({
  post,
  onDelete,
  priority = false,
}: {
  post: LocalPost;
  onDelete?: (id: string) => void;
  priority?: boolean;
}): React.JSX.Element {
  const t = useTranslations("posts");
  const typeConfig =
    POST_TYPE_CONFIG[post.topicType] ?? POST_TYPE_CONFIG.STANDARD;
  const stateConfig = POST_STATE_CONFIG[post.state] ?? POST_STATE_CONFIG.LIVE;
  const TypeIcon = typeConfig.icon;

  const isExpired = post.state === "EXPIRED";
  const hasMedia = Array.isArray(post.mediaItems) && post.mediaItems.length > 0;
  const mediaItem = hasMedia ? post.mediaItems![0] : null;
  const isVideo = mediaItem?.mediaFormat === "VIDEO";
  const eventTitle = post.event?.title ?? "";
  const hasEventTitle = eventTitle !== "";
  const couponCode = post.offer?.couponCode ?? "";
  const hasCouponCode = couponCode !== "";
  const scheduledAt = post.scheduledAt ?? "";
  const hasScheduledAt = scheduledAt !== "";
  const safeSearchUrl = sanitizeUrl(post.searchUrl);
  const safeMediaUrl = sanitizeUrl(mediaItem?.googleUrl);
  const hasSearchUrl = safeSearchUrl !== null;
  const [imageError, setImageError] = useState(false);

  return (
    <div
      className={cn(
        "bg-zinc-900/50 border border-orange-500 rounded-xl overflow-hidden group hover:border-primary/30 transition-colors",
        isExpired && "opacity-60",
      )}
    >
      {/* Media */}
      <div className="aspect-video bg-zinc-800 relative overflow-hidden">
        {hasMedia && !imageError && safeMediaUrl !== null ? (
          isVideo ? (
            // Video: Show play button overlay (Google's video URLs require viewing on Google)
            <a
              href={safeSearchUrl ?? safeMediaUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full h-full flex items-center justify-center bg-gradient-to-br from-zinc-800 to-zinc-900 hover:from-zinc-700 hover:to-zinc-800 transition-colors group/video"
            >
              <div className="flex flex-col items-center gap-3">
                <div className="w-16 h-16 rounded-full bg-primary/20 flex items-center justify-center group-hover/video:bg-primary/30 transition-colors">
                  <Play className="w-8 h-8 text-primary fill-primary" />
                </div>
                <span className="text-xs text-zinc-400 group-hover/video:text-zinc-300">
                  {t("view_on_google")}
                </span>
              </div>
            </a>
          ) : (
            <Image
              src={safeMediaUrl}
              alt={post.summary.slice(0, 50)}
              fill
              sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
              priority={priority}
              className={cn(
                "object-cover transition-transform duration-300",
                !isExpired && "group-hover:scale-105",
                isExpired && "grayscale",
              )}
              onError={() => {
                // Silently handle image errors (common for Google images)
                // Google may delete/expire images from posts
                setImageError(true);
              }}
              unoptimized
            />
          )
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <TypeIcon className="w-12 h-12 text-zinc-700" />
          </div>
        )}

        {/* Type Badge */}
        <div
          className={cn(
            "absolute top-2 left-2 px-2 py-1 rounded-md",
            typeConfig.bgColor,
          )}
        >
          <span
            className={cn(
              "text-[10px] font-semibold uppercase tracking-wider",
              typeConfig.color,
            )}
          >
            {t(typeConfig.labelKey)}
          </span>
        </div>

        {/* State Badge */}
        <div
          className={cn(
            "absolute top-2 right-2 px-2 py-1 rounded-md flex items-center gap-1",
            stateConfig.bgColor,
          )}
        >
          {post.state === "LIVE" && (
            <span className="w-1.5 h-1.5 bg-emerald-400 rounded-full animate-pulse" />
          )}
          {post.state === "SCHEDULED" && (
            <Clock className="w-3 h-3 text-amber-400" />
          )}
          <span className={cn("text-[10px] font-semibold", stateConfig.color)}>
            {t(stateConfig.labelKey)}
          </span>
        </div>
      </div>

      {/* Content */}
      <div className="p-4">
        {/* Event Title */}
        {hasEventTitle && (
          <p className="text-sm font-medium text-white mb-1">{eventTitle}</p>
        )}

        {/* Offer Badge */}
        {hasCouponCode && (
          <div className="flex items-center gap-2 mb-2">
            <span className="px-2 py-0.5 bg-amber-500/20 text-amber-400 text-xs font-medium rounded">
              {couponCode}
            </span>
          </div>
        )}

        {/* Summary */}
        <p className="text-sm text-zinc-300 line-clamp-2 mb-3">
          {post.summary}
        </p>

        {/* Footer */}
        <div className="flex items-center justify-between text-xs text-zinc-500">
          <span>
            {post.state === "SCHEDULED" && hasScheduledAt
              ? t("publishes_in", {
                  time: formatDistanceToNow(new Date(scheduledAt), {
                    addSuffix: true,
                  }),
                })
              : post.state === "EXPIRED"
                ? t("expired_on", {
                    date: format(new Date(post.updateTime), "MMM d"),
                  })
                : t("posted_ago", {
                    time: formatDistanceToNow(new Date(post.createTime), {
                      addSuffix: true,
                    }),
                  })}
          </span>

          <div className="flex items-center gap-3">
            {post.viewCount !== undefined && (
              <span className="flex items-center gap-1">
                <Eye className="w-3.5 h-3.5" />
                {post.viewCount}
              </span>
            )}
            {post.clickCount !== undefined && (
              <span className="flex items-center gap-1">
                <LinkIcon className="w-3.5 h-3.5" />
                {post.clickCount}
              </span>
            )}

            {/* Actions */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button className="p-1 hover:bg-white/5 rounded transition-colors">
                  <MoreHorizontal className="w-4 h-4" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent
                align="end"
                className="bg-zinc-900 border-white/10"
              >
                {hasSearchUrl && (
                  <DropdownMenuItem asChild>
                    <a
                      href={safeSearchUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      <ExternalLink className="w-4 h-4 mr-2" />
                      {t("view_on_google")}
                    </a>
                  </DropdownMenuItem>
                )}
                {post.state === "EXPIRED" && (
                  <DropdownMenuItem>
                    <Edit className="w-4 h-4 mr-2" />
                    {t("repost")}
                  </DropdownMenuItem>
                )}
                <DropdownMenuItem
                  className="text-red-400 focus:text-red-400"
                  onClick={() => onDelete?.(post.id)}
                >
                  <Trash2 className="w-4 h-4 mr-2" />
                  {t("delete")}
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// Empty State Component
// ============================================================================

function EmptyState(): React.JSX.Element {
  const t = useTranslations("posts");
  return (
    <div className="flex flex-col items-center justify-center py-16 text-center">
      <div className="mb-4 rounded-full bg-zinc-800 p-4">
        <Newspaper className="h-8 w-8 text-zinc-500" />
      </div>
      <h3 className="text-lg font-semibold text-white mb-2">
        {t("no_posts_yet")}
      </h3>
      <p className="text-sm text-zinc-400 max-w-md mb-6">
        {t("no_posts_hint")}
      </p>
    </div>
  );
}

// ============================================================================
// Main Component
// ============================================================================

export function PostsClient({
  location,
  initialData,
}: PostsClientProps): React.JSX.Element {
  const t = useTranslations("posts");
  const router = useRouter();
  const hasInitialData = initialData !== null && initialData !== undefined;
  const initialPosts = initialData?.posts ?? [];
  const [posts, setPosts] = useState<LocalPost[]>(initialPosts);
  const [isLoading, setIsLoading] = useState(!hasInitialData); // If initialData exists, we're not loading
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<FilterType>("all");

  // AI access based on subscription plan
  const [canUseAI, setCanUseAI] = useState(false);

  // Pagination state - initialize from initialData if available
  const [page, setPage] = useState(initialData?.page ?? 1);
  const [hasMore, setHasMore] = useState(initialData?.hasMore ?? true);
  const [totalCount, setTotalCount] = useState(initialData?.totalCount ?? 0);
  const [filteredCount, setFilteredCount] = useState(
    initialData?.filteredCount ?? 0,
  );

  // Stats from API - initialize from initialData if available
  const [stats, setStats] = useState(
    initialData?.stats ?? { live: 0, scheduled: 0, totalViews: 0 },
  );
  const prevLocationRef = useRef<string | null>(null);

  // Load subscription status to check AI access
  useEffect(() => {
    async function loadSubscriptionStatus(): Promise<void> {
      try {
        const result = await getSubscriptionStatus({});
        if (result.success && result.data) {
          setCanUseAI(result.data.canUseAI);
        }
      } catch (error) {
        logError("Failed to load subscription status:", error);
        setCanUseAI(false);
      }
    }
    void loadSubscriptionStatus();
  }, []);

  const fetchPosts = useCallback(
    async (
      pageNum = 1,
      reset = false,
      currentFilter: FilterType = filter,
    ): Promise<void> => {
      try {
        if (pageNum === 1) {
          setIsLoading(true);
        } else {
          setIsLoadingMore(true);
        }

        // Build action params
        const params: {
          locationId: string;
          page: number;
          limit: number;
          type?: "STANDARD" | "EVENT" | "OFFER" | "ALERT";
          state?: "LIVE" | "SCHEDULED" | "EXPIRED" | "REJECTED" | "PROCESSING";
        } = {
          locationId: location.id,
          page: pageNum,
          limit: 20,
        };

        if (currentFilter !== "all") {
          if (
            currentFilter === "STANDARD" ||
            currentFilter === "EVENT" ||
            currentFilter === "OFFER" ||
            currentFilter === "ALERT"
          ) {
            params.type = currentFilter;
          } else if (
            currentFilter === "LIVE" ||
            currentFilter === "SCHEDULED" ||
            currentFilter === "EXPIRED" ||
            currentFilter === "REJECTED"
          ) {
            params.state = currentFilter;
          }
        }

        const result = await getPostsAction(params);
        const hasResultData = result.data !== null && result.data !== undefined;

        if (!result.success || !hasResultData) {
          const errorMessage = result.error ?? "Failed to fetch posts";
          throw new Error(errorMessage);
        }

        const data = result.data;
        if (!data) {
          throw new Error("No data returned from server");
        }

        if (reset || pageNum === 1) {
          setPosts(data.posts);
        } else {
          setPosts((prev) => [...prev, ...data.posts]);
        }

        setHasMore(data.hasMore);
        setPage(pageNum);
        setTotalCount(data.totalCount);
        setFilteredCount(data.filteredCount);
        setStats(data.stats);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Unknown error");
      } finally {
        setIsLoading(false);
        setIsLoadingMore(false);
      }
    },
    [location.id, filter],
  );

  // Initial load - only fetch if initialData is not provided
  useEffect(() => {
    const locationChanged = prevLocationRef.current !== location.id;
    prevLocationRef.current = location.id;

    // If initialData was provided from Server Component, skip initial fetch
    if (hasInitialData || !locationChanged) {
      return;
    }
    // Otherwise, fetch initial data via Server Action (for client-side navigation, etc.)
    void fetchPosts(1, true, filter);
  }, [fetchPosts, filter, hasInitialData, location.id]);

  // Handle filter change - reset and fetch with new filter
  const handleFilterChange = (newFilter: FilterType): void => {
    if (newFilter === filter) return;
    setFilter(newFilter);
    setPosts([]); // Clear current posts
    void fetchPosts(1, true, newFilter);
  };

  // Load more function
  const loadMore = (): void => {
    if (!isLoadingMore && hasMore) {
      void fetchPosts(page + 1, false, filter);
    }
  };

  // Refresh posts (used after creating a new post)
  const refreshPosts = useCallback((): void => {
    void fetchPosts(1, true, filter);
  }, [fetchPosts, filter]);

  const handleDelete = (postId: string): void => {
    void (async (): Promise<void> => {
      try {
        const deletedPost = posts.find((post) => post.id === postId);
        const result = await deletePostAction({
          locationId: location.id,
          postId,
        });

        if (!result.success) {
          const errorMessage = result.error ?? "Failed to delete post";
          throw new Error(errorMessage);
        }

        toast.success(t("post_deleted"));
        setPosts((prev) => prev.filter((p) => p.id !== postId));
        setTotalCount((prev) => Math.max(0, prev - 1));
        setFilteredCount((prev) => Math.max(0, prev - 1));
        setStats((prev) => ({
          ...prev,
          live:
            deletedPost?.state === "LIVE"
              ? Math.max(0, prev.live - 1)
              : prev.live,
          scheduled:
            deletedPost?.state === "SCHEDULED"
              ? Math.max(0, prev.scheduled - 1)
              : prev.scheduled,
          totalViews: Math.max(
            0,
            prev.totalViews - (deletedPost?.viewCount ?? 0),
          ),
        }));
      } catch (err) {
        toast.error(
          err instanceof Error ? err.message : "Failed to delete post",
        );
      }
    })();
  };

  // No more client-side filtering needed - server handles it
  // Posts are already filtered by the API

  const errorMessage = error ?? "";
  const hasError = errorMessage !== "";

  if (hasError) {
    return (
      <Alert variant="destructive">
        <AlertCircle className="h-4 w-4" />
        <AlertTitle>{t("error")}</AlertTitle>
        <AlertDescription>{errorMessage}</AlertDescription>
      </Alert>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-lg bg-primary/10 text-primary">
            <Newspaper className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-lg font-semibold text-white">
              {t("google_posts")}
            </h2>
            <p className="text-sm text-zinc-500">{t("google_posts_desc")}</p>
          </div>
        </div>

        <CreatePostModal
          locationId={location.id}
          locationName={location.locationName}
          locationTimezone={location.timezone ?? "Asia/Dubai"}
          canUseAI={canUseAI}
          onUpgradeClick={() => router.push("/pricing")}
          onSuccess={refreshPosts}
        />
      </div>

      {/* Stats */}
      <StatsCards
        totalPosts={totalCount}
        livePosts={stats.live}
        scheduledPosts={stats.scheduled}
        totalViews={stats.totalViews}
        isLoading={isLoading}
      />

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-2">
        <Filter className="h-4 w-4 text-zinc-500" />
        {[
          { value: "all", labelKey: "filter_all", count: totalCount },
          { value: "STANDARD", labelKey: "filter_updates" },
          { value: "EVENT", labelKey: "filter_events" },
          { value: "OFFER", labelKey: "filter_offers" },
          { value: "ALERT", labelKey: "filter_alerts" },
          { value: "LIVE", labelKey: "filter_live", count: stats.live },
          {
            value: "SCHEDULED",
            labelKey: "filter_scheduled",
            count: stats.scheduled,
          },
          { value: "EXPIRED", labelKey: "filter_expired" },
          { value: "REJECTED", labelKey: "filter_rejected" },
        ].map((item) => (
          <Button
            key={item.value}
            variant={filter === item.value ? "default" : "outline"}
            size="sm"
            onClick={() => handleFilterChange(item.value as FilterType)}
            disabled={isLoading}
            className={cn(
              filter === item.value
                ? "bg-primary text-black"
                : "border-white/10 text-zinc-400 hover:text-white",
            )}
          >
            {t(item.labelKey)}
            {item.count !== undefined && (
              <span className="ml-1.5 text-xs opacity-70">({item.count})</span>
            )}
          </Button>
        ))}
      </div>

      {/* Posts Grid or Empty State */}
      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div
              key={i}
              className="bg-zinc-900/50 border border-orange-500 rounded-xl overflow-hidden"
            >
              <Skeleton className="aspect-video w-full bg-zinc-800" />
              <div className="p-4 space-y-3">
                <Skeleton className="h-4 w-full bg-zinc-800" />
                <Skeleton className="h-4 w-2/3 bg-zinc-800" />
                <Skeleton className="h-3 w-1/2 bg-zinc-800" />
              </div>
            </div>
          ))}
        </div>
      ) : posts.length > 0 ? (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {posts.map((post, index) => (
              <PostCard
                key={post.id}
                post={post}
                onDelete={handleDelete}
                priority={index < 4}
              />
            ))}
          </div>

          {/* Load More Button - Now works with all filters! */}
          {hasMore && (
            <div className="flex justify-center pt-6">
              <Button
                variant="outline"
                onClick={loadMore}
                disabled={isLoadingMore}
                className="min-w-[180px] border-white/10 hover:bg-white/5"
              >
                {isLoadingMore ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    {t("loading")}
                  </>
                ) : (
                  <>
                    {t("load_more_posts")}
                    <span className="ml-2 text-xs text-zinc-500">
                      ({posts.length} / {filteredCount})
                    </span>
                  </>
                )}
              </Button>
            </div>
          )}
        </>
      ) : (
        <EmptyState />
      )}
    </div>
  );
}
