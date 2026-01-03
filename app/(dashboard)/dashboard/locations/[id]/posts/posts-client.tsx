"use client";

import { useEffect, useState, useCallback } from "react";
import Image from "next/image";
import { format, formatDistanceToNow } from "date-fns";
import {
  Newspaper,
  Eye,
  Link as LinkIcon,
  Clock,
  CheckCircle,
  AlertCircle,
  Plus,
  Sparkles,
  Calendar,
  DollarSign,
  FileText,
  ExternalLink,
  MoreHorizontal,
  Loader2,
  Filter,
  Trash2,
  Edit,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Dropzone, DropzoneContent, DropzoneEmptyState } from "@/components/dropzone";
import { useSupabaseUpload } from "@/hooks/use-supabase-upload";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

// ============================================================================
// Types
// ============================================================================

type PostType = "STANDARD" | "EVENT" | "OFFER" | "ALERT";
type PostState = "LIVE" | "SCHEDULED" | "EXPIRED" | "REJECTED";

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
  mediaItems?: {
    googleUrl: string;
    mediaFormat: string;
  }[];
  state: PostState;
  searchUrl?: string | null;
  createTime: string;
  updateTime: string;
  scheduledAt?: string | null;
  // Analytics (if available)
  viewCount?: number;
  clickCount?: number;
}

interface PostsResponse {
  posts: LocalPost[];
  totalCount: number;
  page: number;
  pageSize: number;
  hasMore: boolean;
}

interface PostsClientProps {
  location: {
    id: string;
    locationName: string;
    googleLocationId: string | null;
    googleAccountId: string | null;
  };
}

// ============================================================================
// Post Type Config
// ============================================================================

const POST_TYPE_CONFIG: Record<
  PostType,
  { label: string; color: string; bgColor: string; icon: React.ComponentType<{ className?: string }> }
> = {
  STANDARD: {
    label: "Update",
    color: "text-blue-400",
    bgColor: "bg-blue-500/20",
    icon: FileText,
  },
  EVENT: {
    label: "Event",
    color: "text-purple-400",
    bgColor: "bg-purple-500/20",
    icon: Calendar,
  },
  OFFER: {
    label: "Offer",
    color: "text-amber-400",
    bgColor: "bg-amber-500/20",
    icon: DollarSign,
  },
  ALERT: {
    label: "Alert",
    color: "text-red-400",
    bgColor: "bg-red-500/20",
    icon: AlertCircle,
  },
};

const POST_STATE_CONFIG: Record<
  PostState,
  { label: string; color: string; bgColor: string }
> = {
  LIVE: {
    label: "Live",
    color: "text-emerald-400",
    bgColor: "bg-emerald-500/20",
  },
  SCHEDULED: {
    label: "Scheduled",
    color: "text-amber-400",
    bgColor: "bg-amber-500/20",
  },
  EXPIRED: {
    label: "Expired",
    color: "text-zinc-400",
    bgColor: "bg-zinc-500/20",
  },
  REJECTED: {
    label: "Rejected",
    color: "text-red-400",
    bgColor: "bg-red-500/20",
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
}) {
  const stats = [
    {
      label: "Total Posts",
      value: totalPosts,
      icon: Newspaper,
      color: "text-zinc-400",
      bgColor: "bg-zinc-800",
    },
    {
      label: "Published",
      value: livePosts,
      icon: CheckCircle,
      color: "text-emerald-400",
      bgColor: "bg-emerald-500/20",
    },
    {
      label: "Scheduled",
      value: scheduledPosts,
      icon: Clock,
      color: "text-amber-400",
      bgColor: "bg-amber-500/20",
    },
    {
      label: "Total Views",
      value: totalViews,
      icon: Eye,
      color: "text-blue-400",
      bgColor: "bg-blue-500/20",
      format: (v: number) => (v >= 1000 ? `${(v / 1000).toFixed(1)}K` : v.toString()),
    },
  ];

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
      {stats.map((stat) => (
        <div
          key={stat.label}
          className="bg-zinc-900/50 border border-white/10 rounded-xl p-4"
        >
          <div className="flex items-center gap-3">
            <div className={cn("p-2 rounded-lg", stat.bgColor)}>
              <stat.icon className={cn("w-5 h-5", stat.color)} />
            </div>
            <div>
              {isLoading ? (
                <Skeleton className="h-7 w-12 bg-zinc-800" />
              ) : (
                <p className={cn("text-2xl font-bold", stat.color === "text-zinc-400" ? "text-white" : stat.color)}>
                  {stat.format ? stat.format(stat.value) : stat.value}
                </p>
              )}
              <p className="text-xs text-zinc-500">{stat.label}</p>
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

function PostCard({ post, onDelete }: { post: LocalPost; onDelete?: (id: string) => void }) {
  const typeConfig = POST_TYPE_CONFIG[post.topicType] || POST_TYPE_CONFIG.STANDARD;
  const stateConfig = POST_STATE_CONFIG[post.state] || POST_STATE_CONFIG.LIVE;
  const TypeIcon = typeConfig.icon;

  const isExpired = post.state === "EXPIRED";
  const hasMedia = post.mediaItems && post.mediaItems.length > 0;

  return (
    <div
      className={cn(
        "bg-zinc-900/50 border border-white/10 rounded-xl overflow-hidden group hover:border-primary/30 transition-colors",
        isExpired && "opacity-60"
      )}
    >
      {/* Media */}
      <div className="aspect-video bg-zinc-800 relative overflow-hidden">
        {hasMedia ? (
          <Image
            src={post.mediaItems![0].googleUrl}
            alt={post.summary.slice(0, 50)}
            fill
            className={cn(
              "object-cover transition-transform duration-300",
              !isExpired && "group-hover:scale-105",
              isExpired && "grayscale"
            )}
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <TypeIcon className="w-12 h-12 text-zinc-700" />
          </div>
        )}

        {/* Type Badge */}
        <div className={cn("absolute top-2 left-2 px-2 py-1 rounded-md", typeConfig.bgColor)}>
          <span className={cn("text-[10px] font-semibold uppercase tracking-wider", typeConfig.color)}>
            {typeConfig.label}
          </span>
        </div>

        {/* State Badge */}
        <div className={cn("absolute top-2 right-2 px-2 py-1 rounded-md flex items-center gap-1", stateConfig.bgColor)}>
          {post.state === "LIVE" && (
            <span className="w-1.5 h-1.5 bg-emerald-400 rounded-full animate-pulse" />
          )}
          {post.state === "SCHEDULED" && <Clock className="w-3 h-3 text-amber-400" />}
          <span className={cn("text-[10px] font-semibold", stateConfig.color)}>
            {stateConfig.label}
          </span>
        </div>
      </div>

      {/* Content */}
      <div className="p-4">
        {/* Event Title */}
        {post.event?.title && (
          <p className="text-sm font-medium text-white mb-1">{post.event.title}</p>
        )}

        {/* Offer Badge */}
        {post.offer?.couponCode && (
          <div className="flex items-center gap-2 mb-2">
            <span className="px-2 py-0.5 bg-amber-500/20 text-amber-400 text-xs font-medium rounded">
              {post.offer.couponCode}
            </span>
          </div>
        )}

        {/* Summary */}
        <p className="text-sm text-zinc-300 line-clamp-2 mb-3">{post.summary}</p>

        {/* Footer */}
        <div className="flex items-center justify-between text-xs text-zinc-500">
          <span>
            {post.state === "SCHEDULED" && post.scheduledAt
              ? `Publishes ${formatDistanceToNow(new Date(post.scheduledAt), { addSuffix: true })}`
              : post.state === "EXPIRED"
              ? `Expired ${format(new Date(post.updateTime), "MMM d")}`
              : `Posted ${formatDistanceToNow(new Date(post.createTime), { addSuffix: true })}`}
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
              <DropdownMenuContent align="end" className="bg-zinc-900 border-white/10">
                {post.searchUrl && (
                  <DropdownMenuItem asChild>
                    <a href={post.searchUrl} target="_blank" rel="noopener noreferrer">
                      <ExternalLink className="w-4 h-4 mr-2" />
                      View on Google
                    </a>
                  </DropdownMenuItem>
                )}
                {post.state === "EXPIRED" && (
                  <DropdownMenuItem>
                    <Edit className="w-4 h-4 mr-2" />
                    Repost
                  </DropdownMenuItem>
                )}
                <DropdownMenuItem
                  className="text-red-400 focus:text-red-400"
                  onClick={() => onDelete?.(post.id)}
                >
                  <Trash2 className="w-4 h-4 mr-2" />
                  Delete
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
// Create Post Modal Component
// ============================================================================

function CreatePostModal({
  locationId,
  onSuccess,
}: {
  locationId: string;
  onSuccess?: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [postType, setPostType] = useState<PostType>("STANDARD");
  const [summary, setSummary] = useState("");
  const [ctaType, setCtaType] = useState("");
  const [ctaUrl, setCtaUrl] = useState("");
  const [isScheduled, setIsScheduled] = useState(false);
  const [scheduledAt, setScheduledAt] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Dropzone for media upload
  const uploadProps = useSupabaseUpload({
    bucketName: "post-media",
    path: `locations/${locationId}/posts`,
    allowedMimeTypes: ["image/*"],
    maxFiles: 10,
    maxFileSize: 1000 * 1000 * 25, // 25MB
  });

  const handleSubmit = async () => {
    if (!summary.trim()) {
      toast.error("Please enter post content");
      return;
    }

    setIsSubmitting(true);

    try {
      // First upload media if any
      if (uploadProps.files.length > 0 && uploadProps.successes.length === 0) {
        await uploadProps.onUpload();
      }

      // Then create the post
      const response = await fetch(`/api/locations/${locationId}/posts`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          topicType: postType,
          summary,
          callToAction: ctaType ? { actionType: ctaType, url: ctaUrl } : undefined,
          scheduledAt: isScheduled && scheduledAt ? new Date(scheduledAt).toISOString() : undefined,
          mediaUrls: uploadProps.successes.map((name) => 
            `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/post-media/locations/${locationId}/posts/${name}`
          ),
        }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || "Failed to create post");
      }

      toast.success(isScheduled ? "Post scheduled successfully" : "Post published successfully");
      setOpen(false);
      resetForm();
      onSuccess?.();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to create post");
    } finally {
      setIsSubmitting(false);
    }
  };

  const resetForm = () => {
    setPostType("STANDARD");
    setSummary("");
    setCtaType("");
    setCtaUrl("");
    setIsScheduled(false);
    setScheduledAt("");
    uploadProps.setFiles([]);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button className="gap-2">
          <Plus className="h-4 w-4" />
          Create Post
        </Button>
      </DialogTrigger>
      <DialogContent className="bg-zinc-900 border-white/10 max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Create New Post</DialogTitle>
          <DialogDescription>
            Share an update with your customers on Google
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6 py-4">
          {/* Post Type Selection */}
          <div>
            <label className="block text-sm font-medium text-zinc-300 mb-3">Post Type</label>
            <div className="grid grid-cols-3 gap-3">
              {(["STANDARD", "OFFER", "EVENT"] as PostType[]).map((type) => {
                const config = POST_TYPE_CONFIG[type];
                const Icon = config.icon;
                return (
                  <button
                    key={type}
                    type="button"
                    onClick={() => setPostType(type)}
                    className={cn(
                      "flex flex-col items-center gap-2 p-4 rounded-xl border transition-all",
                      postType === type
                        ? "border-primary bg-primary/10"
                        : "border-white/10 bg-zinc-800/50 hover:border-white/20"
                    )}
                  >
                    <div className={cn("w-10 h-10 rounded-lg flex items-center justify-center", config.bgColor)}>
                      <Icon className={cn("w-5 h-5", config.color)} />
                    </div>
                    <span className="text-sm font-medium text-white">{config.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Media Upload */}
          <div>
            <label className="block text-sm font-medium text-zinc-300 mb-3">Photos</label>
            <Dropzone
              {...uploadProps}
              className="border-primary/30 bg-zinc-800/30 hover:border-primary/50"
            >
              <DropzoneEmptyState />
              <DropzoneContent />
            </Dropzone>
          </div>

          {/* Post Content */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <label className="text-sm font-medium text-zinc-300">Post Content</label>
              <Button variant="ghost" size="sm" className="gap-1.5 text-primary">
                <Sparkles className="w-3.5 h-3.5" />
                Generate with AI
              </Button>
            </div>
            <textarea
              rows={4}
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              placeholder="Write something engaging for your customers..."
              className="w-full px-4 py-3 bg-zinc-800/50 border border-white/10 rounded-xl text-white placeholder-zinc-500 outline-none focus:border-primary/50 resize-none text-sm"
            />
            <p className="text-xs text-zinc-500 mt-2">{summary.length} / 1,500 characters</p>
          </div>

          {/* Call to Action */}
          <div>
            <label className="block text-sm font-medium text-zinc-300 mb-3">
              Call to Action (Optional)
            </label>
            <div className="flex gap-3">
              <select
                value={ctaType}
                onChange={(e) => setCtaType(e.target.value)}
                className="flex-1 px-4 py-2.5 bg-zinc-800/50 border border-white/10 rounded-xl text-white outline-none focus:border-primary/50 text-sm"
              >
                <option value="">No button</option>
                <option value="BOOK">Book</option>
                <option value="ORDER">Order Online</option>
                <option value="SHOP">Shop</option>
                <option value="LEARN_MORE">Learn More</option>
                <option value="SIGN_UP">Sign Up</option>
                <option value="CALL">Call Now</option>
              </select>
              {ctaType && ctaType !== "CALL" && (
                <input
                  type="url"
                  value={ctaUrl}
                  onChange={(e) => setCtaUrl(e.target.value)}
                  placeholder="https://..."
                  className="flex-1 px-4 py-2.5 bg-zinc-800/50 border border-white/10 rounded-xl text-white placeholder-zinc-500 outline-none focus:border-primary/50 text-sm"
                />
              )}
            </div>
          </div>

          {/* Schedule */}
          <div className="flex items-center gap-4 p-4 bg-zinc-800/30 rounded-xl border border-white/5">
            <div className="flex items-center gap-3">
              <input
                type="checkbox"
                id="schedulePost"
                checked={isScheduled}
                onChange={(e) => setIsScheduled(e.target.checked)}
                className="w-4 h-4 rounded bg-zinc-700 border-white/20 text-primary focus:ring-primary/50"
              />
              <label htmlFor="schedulePost" className="text-sm text-zinc-300">
                Schedule for later
              </label>
            </div>
            <input
              type="datetime-local"
              value={scheduledAt}
              onChange={(e) => setScheduledAt(e.target.value)}
              disabled={!isScheduled}
              className="flex-1 px-4 py-2 bg-zinc-800/50 border border-white/10 rounded-lg text-white text-sm disabled:opacity-50"
            />
          </div>
        </div>

        <DialogFooter>
          <Button variant="ghost" onClick={() => setOpen(false)}>
            Cancel
          </Button>
          <Button variant="outline" disabled={isSubmitting}>
            Save Draft
          </Button>
          <Button onClick={handleSubmit} disabled={isSubmitting || !summary.trim()}>
            {isSubmitting ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                {isScheduled ? "Scheduling..." : "Publishing..."}
              </>
            ) : isScheduled ? (
              "Schedule"
            ) : (
              "Publish Now"
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ============================================================================
// Empty State Component
// ============================================================================

function EmptyState() {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-center">
      <div className="mb-4 rounded-full bg-zinc-800 p-4">
        <Newspaper className="h-8 w-8 text-zinc-500" />
      </div>
      <h3 className="text-lg font-semibold text-white mb-2">No Posts Yet</h3>
      <p className="text-sm text-zinc-400 max-w-md mb-6">
        Create your first Google post to share updates, offers, and events with your customers.
        Posts appear directly on your Google Business Profile.
      </p>
    </div>
  );
}

// ============================================================================
// Main Component
// ============================================================================

export function PostsClient({ location }: PostsClientProps) {
  const [posts, setPosts] = useState<LocalPost[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<"all" | PostType | PostState>("all");

  // Stats
  const totalPosts = posts.length;
  const livePosts = posts.filter((p) => p.state === "LIVE").length;
  const scheduledPosts = posts.filter((p) => p.state === "SCHEDULED").length;
  const totalViews = posts.reduce((acc, p) => acc + (p.viewCount || 0), 0);

  const fetchPosts = useCallback(async () => {
    try {
      setIsLoading(true);
      const response = await fetch(`/api/locations/${location.id}/posts`);
      
      if (!response.ok) {
        throw new Error("Failed to fetch posts");
      }

      const data: PostsResponse = await response.json();
      setPosts(data.posts);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unknown error");
    } finally {
      setIsLoading(false);
    }
  }, [location.id]);

  useEffect(() => {
    fetchPosts();
  }, [fetchPosts]);

  const handleDelete = async (postId: string) => {
    try {
      const response = await fetch(`/api/locations/${location.id}/posts/${postId}`, {
        method: "DELETE",
      });

      if (!response.ok) {
        throw new Error("Failed to delete post");
      }

      toast.success("Post deleted");
      setPosts((prev) => prev.filter((p) => p.id !== postId));
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to delete post");
    }
  };

  // Filter posts
  const filteredPosts = posts.filter((post) => {
    if (filter === "all") return true;
    if (filter in POST_TYPE_CONFIG) return post.topicType === filter;
    if (filter in POST_STATE_CONFIG) return post.state === filter;
    return true;
  });

  if (error) {
    return (
      <Alert variant="destructive">
        <AlertCircle className="h-4 w-4" />
        <AlertTitle>Error</AlertTitle>
        <AlertDescription>{error}</AlertDescription>
      </Alert>
    );
  }

  return (
    <div className="space-y-6">
      {/* Stats */}
      <StatsCards
        totalPosts={totalPosts}
        livePosts={livePosts}
        scheduledPosts={scheduledPosts}
        totalViews={totalViews}
        isLoading={isLoading}
      />

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-2">
        <Filter className="h-4 w-4 text-zinc-500" />
        {[
          { value: "all", label: "All" },
          { value: "STANDARD", label: "Updates" },
          { value: "OFFER", label: "Offers" },
          { value: "EVENT", label: "Events" },
          { value: "SCHEDULED", label: "Scheduled" },
        ].map((item) => (
          <Button
            key={item.value}
            variant={filter === item.value ? "default" : "outline"}
            size="sm"
            onClick={() => setFilter(item.value as typeof filter)}
            className={cn(
              filter === item.value
                ? "bg-primary text-black"
                : "border-white/10 text-zinc-400 hover:text-white"
            )}
          >
            {item.label}
          </Button>
        ))}
      </div>

      {/* Posts Grid or Empty State */}
      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="bg-zinc-900/50 border border-white/10 rounded-xl overflow-hidden">
              <Skeleton className="aspect-video w-full bg-zinc-800" />
              <div className="p-4 space-y-3">
                <Skeleton className="h-4 w-full bg-zinc-800" />
                <Skeleton className="h-4 w-2/3 bg-zinc-800" />
                <Skeleton className="h-3 w-1/2 bg-zinc-800" />
              </div>
            </div>
          ))}
        </div>
      ) : filteredPosts.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredPosts.map((post) => (
            <PostCard key={post.id} post={post} onDelete={handleDelete} />
          ))}
        </div>
      ) : (
        <EmptyState />
      )}
    </div>
  );
}
